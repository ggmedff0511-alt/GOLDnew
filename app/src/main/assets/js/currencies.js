import API from './api.js';
import { currencyDb } from '../data/currencies.js';

/**
 * محرك شاشة العملات المطور - سهم الذهب (نسخة 25.0.0)
 * تحديث جراحي: إزالة الكسور العشرية من عرض العملات بناءً على طلب المستخدم
 */
export const init = async function() {
    const grid = document.getElementById('currencies-grid');
    const updateTimeText = document.getElementById('last-update-time');
    const tabs = document.querySelectorAll('.curr-tab');

    if (!grid) return;

    let currentRates = {};
    let currentFilter = 'all';

    const render = () => {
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
            activeGrid.innerHTML = `<div style="text-align:center; padding:40px; color:#8E8E93; font-size:14px;">لا توجد عملات حالياً</div>`;
            return;
        }

        filteredList.forEach(curr => {
            let buyVal = 0, sellVal = 0;
            const node = currentRates[curr.code];

            if (node && typeof node === 'object') {
                buyVal = API.parsePrice(node.buy);
                sellVal = API.parsePrice(node.sell);
            } else if (node) {
                buyVal = API.parsePrice(node);
                sellVal = buyVal * 1.002;
            }

            // تعديل جراحي: إزالة minimumFractionDigits و maximumFractionDigits لعرض أرقام صحيحة فقط
            const buyPrice = buyVal > 0 ? Math.round(buyVal).toLocaleString('ar-EG') : '---';
            const sellPrice = sellVal > 0 ? Math.round(sellVal).toLocaleString('ar-EG') : '---';

            const isFav = favs.includes(curr.code);
            const card = document.createElement('div');
            card.className = 'currency-card animate-fade-in';
            card.innerHTML = `
                <div class="curr-info-section">
                    <div class="flag-circle"><img src="${curr.flag}" onerror="this.src='img/placeholder-flag.png'"></div>
                    <div class="meta-texts"><span class="c-name">${curr.name}</span><span class="c-code">${curr.code}</span></div>
                </div>
                <div class="price-col"><span class="price-main">${buyPrice}</span><span class="price-sub">شراء</span></div>
                <div class="price-col"><span class="price-main">${sellPrice}</span><span class="price-sub">بيع</span></div>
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
            currentRates = await API.getCurrencyRates() || {};
            if (Object.keys(currentRates).length > 0 && updateTimeText) {
                const now = new Date();
                updateTimeText.innerText = `تحديث مباشر: ${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
            }
            render();
        } catch (e) { render(); }
    };

    window.toggleCurrencyFav = (code) => {
        let favs = JSON.parse(localStorage.getItem('fav_currencies') || '[]');
        if (favs.includes(code)) favs = favs.filter(c => c !== code); else favs.push(code);
        localStorage.setItem('fav_currencies', JSON.stringify(favs));
        render();
    };

    tabs.forEach(tab => { tab.onclick = () => {
        tabs.forEach(t => t.classList.remove('active')); tab.classList.add('active');
        currentFilter = tab.dataset.cat; render();
    };});

    render();
    await fetchData();
    window.addEventListener('firebase-refresh', fetchData);
};

if (!window.init_currencies) window.init_currencies = init;
