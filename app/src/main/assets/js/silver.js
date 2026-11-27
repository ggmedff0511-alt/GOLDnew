import API from './api.js';

/**
 * محرك شاشة أسعار الفضة بالتفصيل
 * تعديل جراحي: عرض أسعار الفضة مع الكارت الرئيسي لعيار 925 المميز
 */
export async function initSilver() {
    console.log("Silver Prices: Initializing...");

    const refreshUI = async () => {
        try {
            const silverData = await API.getSilverPrices();
            if (silverData) {
                renderSilverPrices(silverData);
            }
        } catch (error) {
            console.error("Silver Prices Refresh Error:", error);
        }
    };

    await refreshUI();

    window.onFirebaseRefresh = refreshUI;
    window.addEventListener('firebase-refresh', refreshUI);

    // تفعيل زر التحديث في شاشة الفضة (تعديل جراحي)
    const refreshBtn = document.getElementById('refresh-silver-btn');
    if (refreshBtn) {
        refreshBtn.onclick = () => {
            console.log("Silver Prices: Manual Refresh Triggered");
            refreshUI();
        };
    }
}

function renderSilverPrices(data) {
    // تحديث الكارت الرئيسي (Hero Card) لعيار 925
    const heroCard = document.getElementById('silver-hero-card');
    if (heroCard) {
        updateCardData(heroCard, data['925']);
    }

    // تحديث شبكة الأسعار
    const cards = document.querySelectorAll('#silver-prices-grid .gold-price-card');
    cards.forEach(card => {
        const karat = card.dataset.karat;
        if (karat === 'pound') {
            const sellEl = card.querySelector('.sell-val');
            if (sellEl) sellEl.innerText = Math.round(data.silver_pound).toLocaleString('ar-EG') + " ج.م";

            // تحديث حالة التغير للجنيه الفضة (تعديل جراحي)
            const changeEl = card.querySelector('.chg');
            if (changeEl) {
                changeEl.innerText = data.change || "استقرار";
                changeEl.className = "chg " + (data.negative ? "negative" : "positive");
            }
        } else {
            updateCardData(card, data[karat]);
        }
    });
}

/**
 * دالة مساعدة لتحديث بيانات الكارت (جراحي)
 */
function updateCardData(cardEl, karatData) {
    if (!karatData) return;

    const sellEl = cardEl.querySelector('.sell-val');
    const buyEl = cardEl.querySelector('.buy-val');
    const changeEl = cardEl.querySelector('.chg');

    if (sellEl) sellEl.innerText = Math.round(karatData.sell).toLocaleString('ar-EG');
    if (buyEl) buyEl.innerText = Math.round(karatData.buy).toLocaleString('ar-EG');

    if (changeEl) {
        // تحديث حالة التغير جراحياً بناءً على البيانات القادمة من الفايربيس (لوحة التحكم)
        changeEl.innerText = karatData.change || "استقرار";
        changeEl.className = "chg " + (karatData.negative ? "negative" : "positive");
    }
}

window.init_silver = initSilver;
