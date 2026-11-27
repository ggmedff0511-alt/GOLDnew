import API from './api.js';

/**
 * محرك شاشة أسعار الذهب بالتفصيل - يدعم التحديث اللحظي الذكي والحسابات الموحدة
 * تحديث جراحي: التأكد من عرض الأسعار كأرقام صحيحة بدون كسور عشرية
 */
export async function initGoldPrices() {
    console.log("Gold Prices: Initializing...");

    const refreshUI = async () => {
        try {
            const goldData = await API.getGoldPrices();
            if (goldData) {
                renderAllPrices(goldData);
            }
        } catch (error) {
            console.error("Gold Prices Refresh Error:", error);
        }
    };

    // 1. التحميل الأول فور فتح الشاشة
    await refreshUI();

    // 2. الربط مع المستمع العالمي الموحد لضمان التحديث اللحظي
    window.onFirebaseRefresh = () => {
        console.log("Gold Prices: Firebase update detected");
        refreshUI();
    };

    window.addEventListener('firebase-refresh', refreshUI);
}

function renderAllPrices(data) {
    const priceCards = document.querySelectorAll('.gold-price-card');
    if (priceCards.length === 0) return;

    priceCards.forEach(card => {
        const label = card.querySelector('.carat-txt')?.innerText || "";
        const sellEl = card.querySelector('.sell-val');
        const buyEl = card.querySelector('.buy-val');
        const globalEl = card.querySelector('.global-val');
        const changeEl = card.querySelector('.chg');

        let targetData = null;
        if (label.includes('24')) targetData = data["24k"];
        else if (label.includes('22')) targetData = data["22k"];
        else if (label.includes('21')) targetData = data["21k"];
        else if (label.includes('18')) targetData = data["18k"];
        else if (label.includes('14')) targetData = data["14k"];
        else if (label.includes('12')) targetData = data["12k"];

        if (targetData) {
            // تحديث سعر البيع (تقريب للرقم الصحيح - تعديل جراحي)
            if (sellEl) sellEl.innerText = Math.round(Number(targetData.sell)).toLocaleString('ar-EG');

            // تحديث سعر الشراء (تقريب للرقم الصحيح - تعديل جراحي)
            if (buyEl) buyEl.innerText = Math.round(Number(targetData.buy)).toLocaleString('ar-EG');

            // تحديث السعر العالمي (تقريب للرقم الصحيح - تعديل جراحي)
            if (globalEl) {
                const globalVal = Math.round(Number(targetData.global)).toLocaleString('ar-EG');
                globalEl.innerText = `${data.bank_label || 'عالمي'}: ${globalVal}`;
            }

            // تحديث التغير
            if (changeEl && targetData.change) {
                changeEl.innerText = (targetData.change.startsWith('+') ? '' : '') + targetData.change;
                changeEl.className = `chg ${targetData.negative ? 'negative' : 'positive'}`;
            }
        }
    });
}

// تسكين الدالة عالمياً لمحرك التنقل
window.init_gold_prices = initGoldPrices;

// التشغيل التلقائي
initGoldPrices();
