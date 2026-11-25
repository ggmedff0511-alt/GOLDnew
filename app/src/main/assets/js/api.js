/**
 * محرك البيانات العالمي المتطور - سهم الذهب (النسخة 31.0.0)
 * تحديث: تحسين المزامنة مع الذاكرة المحلية لضمان سرعة العرض عند ضعف الإنترنت
 */

const CACHE_KEYS = {
    RAW: 'gold_arrow_raw_data_v31',
    CURRENCY: 'app_currency_v31'
};

let liveData = {};
try {
    const cached = localStorage.getItem(CACHE_KEYS.RAW);
    if (cached) liveData = JSON.parse(cached);
} catch (e) { liveData = {}; }

function smartMerge(target, source) {
    if (!source || typeof source !== 'object') return;
    for (let key in source) {
        if (source[key] instanceof Object && key in target && !Array.isArray(source[key])) {
            Object.assign(target[key], source[key]);
        } else {
            target[key] = source[key];
        }
    }
}

function decodeArabic(base64) {
    try {
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
        return new TextDecoder('utf-8').decode(bytes);
    } catch (e) {
        try { return decodeURIComponent(escape(atob(base64))); } catch(e2) { return null; }
    }
}

window.onFirebaseDataUpdate = function(data, isEncoded = false) {
    try {
        let jsonStr = isEncoded ? decodeArabic(data) : data;
        if (!jsonStr) return;
        const parsed = JSON.parse(jsonStr);
        const newData = parsed.live_data ? parsed.live_data : parsed;
        smartMerge(liveData, newData);
        localStorage.setItem(CACHE_KEYS.RAW, JSON.stringify(liveData));
        window.dispatchEvent(new CustomEvent('firebase-refresh'));
    } catch (e) { console.error("Sync Error:", e); }
};

// جلب البيانات الأولية من أندرويد فور التحميل
if (window.AndroidApp && window.AndroidApp.getLatestDataEncoded) {
    const startData = window.AndroidApp.getLatestDataEncoded();
    if (startData) window.onFirebaseDataUpdate(startData, true);
}

const API = {
    TWELVE_DATA_KEY: '22594018259e4181a85a30305da7f19b',

    parsePrice: function(v) {
        if (v === undefined || v === null || v === "") return 0;
        if (typeof v === 'number') return v;
        let s = String(v).replace(/,/g, '');
        s = s.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
        const num = parseFloat(s.replace(/[^\d.-]/g, ''));
        return isNaN(num) ? 0 : num;
    },

    getGoldPrices: async function() {
        const g = liveData.gold || {};
        const ounce = this.parsePrice(g.ounce || 0);
        const usd = this.parsePrice(g.usd_sell || g.usd || 0);

        // الحساب الدقيق لجرام 24: (سعر الأونصة × سعر الدولار) / 31.10347
        // تم استخدام معامل التحويل الدولي للأونصة التروي لضمان دقة النتائج
        const gram24_fair = (ounce > 0 && usd > 0) ? (ounce * usd) / 31.10347 : 0;
        const res = { ounce, usd_sell: usd };
        const ratios = { "24k": 1.0, "22k": 22/24, "21k": 21/24, "18k": 18/24, "14k": 14/24, "12k": 12/24 };

        const getSourceSell = (obj) => (typeof obj === 'object' && obj !== null) ? obj.sell || obj.price || 0 : obj || 0;
        const raw21 = this.parsePrice(getSourceSell(g["21k"] || g["21"]));
        const fair21 = gram24_fair * (21/24);

        // التحقق مما إذا كان السعر المحلي متقارباً مع السعر العالمي (هامش 25%) لاستخدامه كمرجع للنسب
        const useLocalReference = raw21 > 0 && Math.abs(raw21 - fair21) / fair21 < 0.25;

        Object.keys(ratios).forEach(k => {
            const shortK = k.replace('k', '');
            let source = g[k] || g[shortK] || liveData[k] || liveData[shortK];
            let sourceObj = (typeof source === 'object' && source !== null) ? source : {};

            // السعر العادل المحسوب رياضياً من الأونصة والدولار
            let fair = gram24_fair * ratios[k];

            let sell = this.parsePrice(sourceObj.sell || sourceObj.price || (typeof source !== 'object' ? source : 0));

            // تحديد المرجعية: الأولوية للتحديث التلقائي بناءً على الأونصة عند تغيرها
            let referenceSell = useLocalReference ? (raw21 * (ratios[k] / (21/24))) : fair;

            // تصحيح السعر تلقائياً إذا كان مفقوداً أو غير منطقي (انحراف > 15%) مقارنة بحسابات الأونصة والدولار
            if (sell === 0 || (Math.abs(sell - referenceSell) / referenceSell > 0.15)) {
                sell = referenceSell;
            }

            let buy = this.parsePrice(sourceObj.buy);
            // ضمان وجود فرق سعر (Spread) منطقي بين البيع والشراء
            if (!buy || buy >= (sell - 2) || buy < (sell * 0.85)) {
                let spread = (k === "24k" || k === "21k" || k === "22k") ? 50 : 40;
                buy = sell - spread;
            }

            res[k] = {
                sell: parseFloat(sell.toFixed(2)),
                buy: parseFloat(buy.toFixed(2)),
                change: String(sourceObj.change || "0"),
                negative: !!sourceObj.negative,
                fair_price: parseFloat(fair.toFixed(2)) // تمرير السعر العادل لعرضه في واجهة المستخدم
            };
        });

        res.gold_pound = this.parsePrice(g.gold_pound || g.pound) || (res["21k"].sell * 8);
        return res;
    },

    getNews: async function() {
        let newsData = liveData.news;
        if (!newsData && liveData.live_data) newsData = liveData.live_data.news;
        if (!newsData) return [];
        let articles = [];
        if (Array.isArray(newsData)) {
            articles = [...newsData];
        } else {
            articles = Object.keys(newsData).map(key => ({
                id: key,
                ...newsData[key]
            }));
            articles.sort((a, b) => b.id.localeCompare(a.id));
        }
        return articles;
    },

    getSilverPrices: async function() {
        const s = liveData.silver || {};
        const gold = await this.getGoldPrices();
        const ounce = this.parsePrice(s.ounce || 0);
        const usd = gold.usd_sell || 0;

        // الحساب الدقيق لجرام الفضة 999: (سعر الأونصة × سعر الدولار) / 31.10347
        const gram999_calc = (ounce > 0 && usd > 0) ? (ounce * usd) / 31.10347 : 0;

        const res = { ounce, silver_pound: gram999_calc * 8, usd_sell: usd };
        const ratios = { "999": 1.0, "925": 0.925, "800": 0.8 };
        Object.keys(ratios).forEach(k => {
            let source = s[k] || {};
            let fair = gram999_calc * ratios[k];
            let sell = this.parsePrice(source.sell || source) || fair;
            let buy = this.parsePrice(source.buy) || (sell * 0.97);
            res[k] = {
                sell: parseFloat(sell.toFixed(2)),
                buy: parseFloat(buy.toFixed(2)),
                fair_price: parseFloat(fair.toFixed(2)) // تمرير السعر العادل للفضة للمقارنة
            };
        });
        return res;
    },

    getCurrencyRates: async function() { return liveData.currencies || {}; },
    getAppCurrency: function() { return localStorage.getItem(CACHE_KEYS.CURRENCY) || 'EGP'; },
    getGlobalIndicators: async function() {
        try {
            const url = `https://api.twelvedata.com/quote?symbol=Brent,DJI,IXIC,BTC/USD&apikey=${this.TWELVE_DATA_KEY}`;
            const res = await fetch(url);
            return await res.json();
        } catch (e) { return null; }
    }
};

export default API;
