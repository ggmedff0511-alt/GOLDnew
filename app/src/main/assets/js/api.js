/**
 * محرك البيانات المطور والذكي - سهم الذهب (نسخة الإصدار 10)
 */

let liveFirebaseData = {
    gold: null,
    silver: null,
    currencies: null
};

function processGoldData(gold) {
    if (!gold || !gold.ounce) return gold;
    const usdRate = parseFloat(gold.usd) || 50.63;
    const ounceRaw = String(gold.ounce);
    const numericOunce = parseFloat(ounceRaw.replace(/[^\d.]/g, ''));
    if (isNaN(numericOunce) || numericOunce <= 0) return gold;

    const isUSD = ounceRaw.includes('$') || numericOunce < 15000;
    const ouncePriceInEGP = isUSD ? (numericOunce * usdRate) : numericOunce;
    const price24 = ouncePriceInEGP / 31.1034768;
    const karats = [24, 22, 21, 18, 14, 12];

    karats.forEach(k => {
        const key = `${k}k`;
        if (!gold[key]) gold[key] = {};
        gold[key].sell = Math.round(price24 * (k / 24));
        if (gold.ounce_change) {
            gold[key].change = gold.ounce_change;
            gold[key].negative = gold.negative || false;
        }
    });

    const p21 = price24 * (21 / 24);
    gold.gold_pound = Math.round(p21 * 8);
    return gold;
}

function processSilverData(silver, usdRate = 50.63) {
    if (!silver || !silver.ounce) return silver;
    const ounceRaw = String(silver.ounce);
    const numericOunce = parseFloat(ounceRaw.replace(/[^\d.]/g, ''));
    if (isNaN(numericOunce) || numericOunce <= 0) return silver;

    const isUSD = ounceRaw.includes('$') || numericOunce < 500;
    const ouncePriceInEGP = isUSD ? (numericOunce * usdRate) : numericOunce;
    const price999 = ouncePriceInEGP / 31.1034768;

    if (!silver["999"]) silver["999"] = {};
    silver["999"].sell = parseFloat(price999.toFixed(2));
    if (!silver["925"]) silver["925"] = {};
    silver["925"].sell = parseFloat((price999 * 0.925).toFixed(2));
    if (!silver["800"]) silver["800"] = {};
    silver["800"].sell = parseFloat((price999 * 0.800).toFixed(2));
    return silver;
}

function handleNotifications(newGold) {
    if (!liveFirebaseData.gold || !liveFirebaseData.gold['21k'] || !newGold['21k']) return;
    const oldPrice = liveFirebaseData.gold['21k'].sell;
    const newPrice = newGold['21k'].sell;

    if (oldPrice !== newPrice) {
        const direction = newPrice > oldPrice ? 'ارتفاع' : 'انخفاض';
        const diff = Math.abs(newPrice - oldPrice);
        const title = `تحديث جديد: ${direction} الأسعار`;
        const body = `تحرك سعر عيار 21 بمقدار ${diff} جنيه، السعر الحالي: ${newPrice} ج.م`;

        if (window.AndroidBridge && window.AndroidBridge.triggerNotification) {
            window.AndroidBridge.triggerNotification(title, body);
        }
    }
}

function updateBadge() {
    const logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');
    const unread = logs.filter(l => !l.isRead).length;
    const mainLayoutBadge = document.getElementById('header-notif-badge');
    if (mainLayoutBadge) {
        if (unread > 0) {
            mainLayoutBadge.innerText = unread > 9 ? "+9" : unread;
            mainLayoutBadge.style.display = 'flex';
        } else {
            mainLayoutBadge.style.display = 'none';
        }
    }
}

// الوظيفة الموحدة لاستقبال البيانات من Firebase (عبر كود الأندرويد)
window.onFirebaseDataUpdate = function(data) {
    console.log("API: Live Update Received", data);
    if (data) {
        // حفظ البيانات خام في localStorage للاسترجاع السريع عند إعادة التشغيل
        localStorage.setItem('live_gold_data_raw', JSON.stringify(data));

        const root = data.live_data ? data.live_data : data;
        const globalUsdRate = (root.gold && root.gold.usd) ? parseFloat(root.gold.usd) : 50.63;

        if (root.gold) {
            const processedGold = processGoldData(root.gold);
            handleNotifications(processedGold);
            liveFirebaseData.gold = processedGold;
            localStorage.setItem('live_gold_processed', JSON.stringify(processedGold));
        }

        if (root.silver) {
            liveFirebaseData.silver = processSilverData(root.silver, globalUsdRate);
        }

        if (root.currencies) liveFirebaseData.currencies = root.currencies;

        // إخطار كافة الشاشات المفتوحة بالتحديث
        window.dispatchEvent(new CustomEvent('firebase-refresh', { detail: liveFirebaseData }));
        if (typeof window.onFirebaseRefresh === 'function') window.onFirebaseRefresh();
        updateBadge();
    }
};

const API = {
    getGoldPrices: async function() {
        if (liveFirebaseData.gold) return liveFirebaseData.gold;
        const saved = localStorage.getItem('live_gold_processed');
        if (saved) return JSON.parse(saved);
        return processGoldData({ "ounce": "4288", "usd": "50.63" });
    },
    getSilverPrices: async function() {
        if (liveFirebaseData.silver) return liveFirebaseData.silver;
        return processSilverData({ "ounce": "31.50" });
    },
    getCurrencyRates: async function() {
        if (liveFirebaseData.currencies) return liveFirebaseData.currencies;
        return { "USD": 1, "SAR": 0.074 };
    }
};

export default API;
