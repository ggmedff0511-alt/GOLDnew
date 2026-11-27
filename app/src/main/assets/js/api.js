/**
 * محرك البيانات العالمي المتطور - سهم الذهب (النسخة 28.0.0)
 * تحديث: توحيد معادلات حساب الذهب وتوزيع التغير السعري بنسب متساوية
 */

const CACHE_KEYS = {
    RAW: 'gold_arrow_raw_data_v30',
    CURRENCY: 'app_currency_v30'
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
        const saghaUsd = this.parsePrice(g.usd_sell || g.usd || 0);
        const bankUsd = this.parsePrice(g.usd_bank || (liveData.currencies && liveData.currencies.USD ? liveData.currencies.USD.sell : saghaUsd));
        const troyOunceGram = 31.1034768;

        const gram24_sell = (ounce > 0 && saghaUsd > 0) ? (ounce / troyOunceGram) * saghaUsd : 0;
        const gram24_global = (ounce > 0 && bankUsd > 0) ? (ounce / troyOunceGram) * bankUsd : 0;

        const res = {
            ounce: Math.round(ounce),
            usd_sell: Math.round(saghaUsd),
            usd_bank: Math.round(bankUsd),
            bank_label: (bankUsd === saghaUsd) ? "عالمي (سوق)" : "عالمي (بنك)"
        };

        const ratios = { "24k": 1.0, "22k": 22/24, "21k": 21/24, "18k": 18/24, "14k": 14/24, "12k": 12/24 };
        let changeSource = g["24k"] || g["24"] || {};
        let change24Val = parseFloat(String(changeSource.change || "0").replace(/[^\d.-]/g, '')) || 0;
        let isNeg = !!changeSource.negative;

        Object.keys(ratios).forEach(k => {
            const ratio = ratios[k];
            let sell = gram24_sell * ratio;
            let buy = Math.max(0, sell - 50);
            let global = gram24_global * ratio;
            let caratChange = change24Val * ratio;

            // توحيد إشارة التغير (تعديل جراحي)
            let changeText = (caratChange > 0 ? "+" : "") + caratChange.toFixed(1);
            if (caratChange === 0 && change24Val === 0) changeText = "0";

            res[k] = {
                sell: Math.round(sell),
                buy: Math.round(buy),
                global: Math.round(global),
                change: changeText,
                negative: caratChange < 0 || (caratChange === 0 && isNeg)
            };
        });

        // جنيه الذهب - توحيد إشارة التغير (تعديل جراحي)
        let gpChangeVal = change24Val * (21/24) * 8;
        res.gold_pound = Math.round(res["21k"].sell * 8);
        res.gold_pound_buy = Math.round(res["21k"].buy * 8);
        res.gold_pound_change = (gpChangeVal > 0 ? "+" : "") + gpChangeVal.toFixed(1);

        return res;
    },

    getNews: async function() {
        let newsData = liveData.news;
        if (!newsData && liveData.live_data) newsData = liveData.live_data.news;
        if (!newsData) return [];
        let articles = Array.isArray(newsData) ? [...newsData] : Object.keys(newsData).map(key => ({ id: key, ...newsData[key] }));
        articles.sort((a, b) => b.id.localeCompare(a.id));
        return articles;
    },

    getSilverPrices: async function() {
        // تعديل جراحي: ضمان استقبال بيانات الفضة من الفايربيس (لوحة التحكم) بشكل لحظي
        const s = liveData.silver || {};
        const gold = await this.getGoldPrices();

        // دعم قراءة الأونصة كقيمة مباشرة أو داخل كائن لمرونة التحكم من الفايربيس
        const ounce = this.parsePrice(s.ounce || (typeof s !== 'object' ? s : 0));
        const usd = gold.usd_sell || 0;
        const gram999_calc = (ounce * usd) / 31.1034768;

        // استلام حالة التغير (صعود/هبوط/استقرار) من الفايربيس
        const changeText = s.change || "استقرار";
        const isNeg = !!s.negative;

        const res = {
            ounce: Math.round(ounce),
            silver_pound: Math.round(gram999_calc * 8),
            usd_sell: Math.round(usd),
            change: changeText,
            negative: isNeg
        };

        const ratios = { "999": 1.0, "925": 0.925, "800": 0.8 };
        Object.keys(ratios).forEach(k => {
            // الأفضلية للقيم المباشرة من الفايربيس لكل عيار، وإلا يتم الحساب آلياً
            let sell = this.parsePrice(s[k]?.sell || s[k]) || (gram999_calc * ratios[k]);
            res[k] = {
                sell: Math.round(sell),
                buy: Math.round(sell - 2),
                change: changeText,
                negative: isNeg
            };
        });
        return res;
    },

    getCurrencyRates: async function() {
        const rates = liveData.currencies || {};
        Object.keys(rates).forEach(code => {
            if (rates[code] && typeof rates[code] === 'object') {
                rates[code].buy = Math.round(this.parsePrice(rates[code].buy));
                rates[code].sell = Math.round(this.parsePrice(rates[code].sell));
            }
        });
        return rates;
    },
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
