import API from './api.js';

/**
 * محرك شاشة أسعار الفضة بالتفصيل (النسخة 2.2.0)
 * تعديل جراحي: تفعيل استقبال سعر الأونصة من الفايربيس وحساب الجرام (بيع وشراء) آلياً
 * تم إضافة عرض سعر الأونصة والدولار المستخدم في الحساب لشفافية البيانات
 */
export async function initSilver() {
    console.log("Silver Prices: Initializing...");

    const refreshUI = async () => {
        try {
            // جلب البيانات: المحرك يحسب الجرامات بناءً على أونصة الفضة من الفايربيس
            const silverData = await API.getSilverPrices();
            if (silverData) {
                renderSilverPrices(silverData);
                console.log("Silver Prices: Calculated from Ounce successfully");
            }
        } catch (error) {
            console.error("Silver Prices Refresh Error:", error);
        }
    };

    await refreshUI();

    window.removeEventListener('firebase-refresh', refreshUI);
    window.addEventListener('firebase-refresh', refreshUI);

    const refreshBtn = document.getElementById('refresh-silver-btn');
    if (refreshBtn) {
        refreshBtn.onclick = () => {
            refreshBtn.style.opacity = "0.5";
            refreshUI().finally(() => {
                setTimeout(() => refreshBtn.style.opacity = "1", 500);
            });
        };
    }
}

function renderSilverPrices(data) {
    if (!data) return;

    // تحديث قيم المحرك الأساسية (الأونصة والدولار) - فحص شاشة الفضة
    const ounceEl = document.getElementById('silver-ounce-val');
    const usdEl = document.getElementById('silver-usd-val');

    if (ounceEl) ounceEl.innerText = "$" + data.ounce.toLocaleString('en-US');
    if (usdEl) usdEl.innerText = data.usd_sell.toLocaleString('ar-EG') + " ج.م";

    // تحديث الكارت الرئيسي لعيار 925
    const heroCard = document.getElementById('silver-hero-card');
    if (heroCard) {
        updateCardData(heroCard, data['925']);
        flashUpdate(heroCard);
    }

    // تحديث شبكة الأسعار (الجرامات المحسوبة من الأونصة)
    const cards = document.querySelectorAll('#silver-prices-grid .gold-price-card');
    cards.forEach(card => {
        const karat = card.dataset.karat;
        if (karat === 'pound') {
            const sellEl = card.querySelector('.sell-val');
            if (sellEl) sellEl.innerText = Math.round(data.silver_pound).toLocaleString('ar-EG') + " ج.م";

            const changeEl = card.querySelector('.chg');
            if (changeEl) {
                changeEl.innerText = data.change || "استقرار";
                changeEl.className = "chg " + (data.negative ? "negative" : "positive");
            }
            flashUpdate(card);
        } else if (data[karat]) {
            updateCardData(card, data[karat]);
            flashUpdate(card);
        }
    });
}

function updateCardData(cardEl, karatData) {
    if (!karatData) return;

    const sellEl = cardEl.querySelector('.sell-val');
    const buyEl = cardEl.querySelector('.buy-val');
    const changeEl = cardEl.querySelector('.chg');

    // عرض سعر البيع والشراء المحسوبين جراحياً
    if (sellEl) sellEl.innerText = Math.round(karatData.sell).toLocaleString('ar-EG');
    if (buyEl) buyEl.innerText = Math.round(karatData.buy).toLocaleString('ar-EG');

    if (changeEl) {
        changeEl.innerText = karatData.change || "استقرار";
        changeEl.className = "chg " + (karatData.negative ? "negative" : "positive");
    }
}

function flashUpdate(element) {
    const originalBG = element.classList.contains('active') ? 'rgba(229, 229, 234, 0.02)' : '#0C0C0C';
    element.style.transition = 'background 0.4s ease';
    element.style.background = 'rgba(255, 184, 0, 0.1)';
    setTimeout(() => {
        element.style.background = originalBG;
    }, 400);
}

window.init_silver = initSilver;
