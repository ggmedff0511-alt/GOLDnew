import API from './api.js';
import { currencyDb } from '../data/currencies.js';

/**
 * محرك شاشة العملات المطور - سهم الذهب (نسخة 25.0.0)
 * حل مشكلة اختفاء المحتوى عبر السماح بالعرض حتى في حالة تأخر البيانات
 */
export const init = async function() {
    const grid = document.getElementById('currencies-grid');
    const updateTimeText = document.getElementById('last-update-time');
    const tabs = document.querySelectorAll('.curr-tab');

    if (!grid) return;

    // تهيئة البيانات بكائن فارغ لضمان عدم توقف الواجهة
    let currentRates = {};
    let currentFilter = 'all';

    const render = () => {
        // إذا لم يتم العثور على الشبكة في الدوم، نتوقف
        const activeGrid = document.getElementById('currencies-grid');
        if (!activeGrid) return;

        activeGrid.innerHTML = '';

        const favs = JSON.parse(localStorage.getItem('fav_currencies') || '[]');

        const filteredList = currencyDb.filter(curr => {
            if (currentFilter === 'all') return true;
            if (currentFilter === 'fav') return favs.includes(curr.code);
            return curr.cat && curr.cat.includes(currentFilter);
        });

        if (filteredList.length === 0) {
            activeGrid.innerHTML = `
                <div style="text-align:center; padding:40px; color:#8E8E93; font-size:14px;">
                    لا توجد عملات في هذا القسم حالياً
                </div>`;
            return;
        }

        filteredList.forEach(curr => {
            let buyVal = 0;
            let sellVal = 0;

            const node = currentRates[curr.code];

            if (node && typeof node === 'object') {
                buyVal = API.parsePrice(node.buy);
                sellVal = API.parsePrice(node.sell);
            } else if (node) {
                buyVal = API.parsePrice(node);
                sellVal = buyVal * 1.002;
            }

            const buyPrice = buyVal > 0 ? buyVal.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '---';
            const sellPrice = sellVal > 0 ? sellVal.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '---';

            const isFav = favs.includes(curr.code);

            const card = document.createElement('div');
            card.className = 'currency-card animate-fade-in';
            card.innerHTML = `
                <div class="curr-info-section">
                    <div class="flag-circle">
                        <img src="${curr.flag}" alt="${curr.code}" onerror="this.src='img/placeholder-flag.png'">
                    </div>
                    <div class="meta-texts">
                        <span class="c-name">${curr.name}</span>
                        <span class="c-code">${curr.code}</span>
                    </div>
                </div>
                <div class="price-col">
                    <span class="price-main">${buyPrice}</span>
                    <span class="price-sub">شراء</span>
                </div>
                <div class="price-col">
                    <span class="price-main">${sellPrice}</span>
                    <span class="price-sub">بيع</span>
                </div>
                <div class="fav-icon ${isFav ? 'active' : ''}" onclick="window.toggleCurrencyFav('${curr.code}')">
                    <div data-icon="star" style="width:18px; height:18px;"></div>
                </div>
            `;
            activeGrid.appendChild(card);
        });

        if (window.injectIcons) window.injectIcons(activeGrid);
    };

    const fetchData = async () => {
        try {
            const rates = await API.getCurrencyRates();
            currentRates = rates || {};

            if (Object.keys(currentRates).length > 0) {
                const now = new Date();
                if(updateTimeText) {
                    updateTimeText.innerText = `تحديث مباشر: ${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
                }
            }
            render();
        } catch (e) {
            console.error("Fetch Error:", e);
            render(); // رندر حتى في حالة الخطأ لإظهار القوالب
        }
    };

    window.toggleCurrencyFav = (code) => {
        let favs = JSON.parse(localStorage.getItem('fav_currencies') || '[]');
        if (favs.includes(code)) favs = favs.filter(c => c !== code);
        else favs.push(code);
        localStorage.setItem('fav_currencies', JSON.stringify(favs));
        render();
    };

    tabs.forEach(tab => {
        tab.onclick = () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.cat;
            render();
        };
    });

    // التنفيذ الفوري للعرض الأولي
    render();

    // جلب البيانات وتحديث الواجهة
    await fetchData();

    // إزالة المستمع القديم لتجنب التكرار
    window.removeEventListener('firebase-refresh', fetchData);
    window.addEventListener('firebase-refresh', fetchData);
};

// منع التكرار إذا كان الملف قد تم تحميله بالفعل كموديول
if (!window.init_currencies) {
    window.init_currencies = init;
}
