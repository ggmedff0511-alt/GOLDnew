import API from './api.js';

/**
 * محرك شاشة أسعار الذهب المطور - الإصدار 26.1.6
 * تحديث: إظهار الأرقام كقيم صحيحة فقط (بدون خانات عشرية وبدون فواصل) بناءً على طلب المستخدم
 */

const currencySymbols = { 'EGP': 'ج.م', 'SAR': 'ريال', 'AED': 'درهم', 'USD': '$', 'EUR': '€' };

/**
 * دالة تنسيق الأرقام: تحول الرقم إلى عدد صحيح فقط
 */
function safeFormat(val) {
    if (val === undefined || val === null || val === "" || val === "0") return "---";

    // تنظيف القيمة وتحويلها لرقم
    let num = typeof val === 'number' ? val : parseFloat(String(val).replace(/,/g, '').replace(/[^\d.-]/g, ''));

    if (isNaN(num)) return "---";

    // إرجاع الرقم كعدد صحيح فقط بدون فواصل أو نقاط عشرية
    return Math.round(num).toString();
}

function getPriceColor(changeVal, isNegative) {
    const val = parseFloat(String(changeVal).replace(/[^\d.-]/g, '')) || 0;
    if (isNegative || val < 0) return "#FF453A"; // أحمر
    if (val > 0) return "#34C759"; // أخضر
    return "#8E8E93"; // رمادي
}

export async function initGoldPrices() {
    const gridContainer = document.querySelector('.gold-prices-grid');
    if (!gridContainer) return;

    const refreshUI = async () => {
        try {
            const data = await API.getGoldPrices();
            const symbol = currencySymbols[API.getAppCurrency()] || API.getAppCurrency();
            if (data) renderAllPrices(gridContainer, data, symbol);
        } catch (error) { console.error("Gold Prices Refresh Error:", error); }
    };

    await refreshUI();
    window.addEventListener('firebase-refresh', refreshUI);
}

function renderAllPrices(container, data, symbol) {
    const carats = ['24k', '22k', '21k', '18k', '14k', '12k'];

    container.innerHTML = carats.map(k => {
        const d = data[k] || { sell: 0, buy: 0, change: '0', negative: false, change_val: 0 };

        const diffColor = getPriceColor(d.change_val || d.change, d.negative);
        const arrow = (d.negative || parseFloat(d.change) < 0) ? "▼" : (parseFloat(d.change) > 0 ? "▲" : "•");
        const displayChange = (d.change && d.change !== "0") ? d.change : "0";

        return `
        <div class="animate-fade-in" style="background:#0c0c0c; border:1px solid #1c1c1e; border-bottom: 2px solid ${diffColor}44; padding:18px 15px; border-radius:24px; display: flex; flex-direction: column; justify-content: center; min-height: 130px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                <div style="color:#8e8e93; font-size:11px; font-weight: bold;">عيار ${k.replace('k','')}</div>
                <div style="color:${diffColor}; font-size:12px; font-weight:bold; direction:ltr; background: rgba(255,255,255,0.03); padding: 2px 6px; border-radius: 6px;">
                    ${arrow} ${displayChange}
                </div>
            </div>
            <div style="margin-bottom:8px;">
                <div style="display:flex; justify-content:space-between; align-items: baseline; margin-bottom: 5px;">
                    <span style="color: #8E8E93; font-size: 11px;">بيع</span>
                    <span style="color:#fff; font-size:18px; font-weight:900;">${safeFormat(d.sell)} <small style="font-size:10px; font-weight:normal;">${symbol}</small></span>
                </div>
                <div style="display:flex; justify-content:space-between; align-items: baseline;">
                    <span style="color: #8E8E93; font-size: 11px;">شراء</span>
                    <span style="color:#F5D17B; font-size:18px; font-weight:900;">${safeFormat(d.buy)} <small style="font-size:10px; font-weight:normal;">${symbol}</small></span>
                </div>
            </div>
        </div>`;
    }).join('');
}

window.init_gold_prices = initGoldPrices;
initGoldPrices();
