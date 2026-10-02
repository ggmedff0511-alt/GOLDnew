import API from './api.js';
import { currencyDb } from '../data/currencies.js';

/**
 * محرك شاشة العملات - سهم الذهب
 * يدعم التحديث اللحظي من الفيربيس
 */
export const init = async function() {
    const grid = document.getElementById('currencies-grid');
    const updateTimeText = document.getElementById('last-update-time');

    let rates = null;

    // دالة جلب البيانات وتحديث الواجهة
    const fetchData = async () => {
        rates = await API.getCurrencyRates();

        if (rates) {
            const now = new Date();
            if(updateTimeText) {
                updateTimeText.innerText = `آخر تحديث: (${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')})`;
            }
        }
        render();
    };

    // بناء واجهة المستخدم
    const render = () => {
        if(!grid) return;
        grid.innerHTML = '';

        currencyDb.forEach(curr => {
            const baseRate = rates ? (1 / rates[curr.code]) : 0;
            const buyPrice = baseRate ? (baseRate * 0.998).toFixed(2) : '---';
            const sellPrice = baseRate ? (baseRate * 1.002).toFixed(2) : '---';

            const isUp = Math.random() > 0.3;
            const changeVal = (Math.random() * 0.10).toFixed(2);
            const changePerc = (Math.random() * 0.40).toFixed(2);

            const card = document.createElement('div');
            card.className = 'currency-card';
            card.innerHTML = `
                <div class="curr-info-section">
                    <div class="meta-texts">
                        <span class="c-name">${curr.name}</span>
                        <span class="c-code">${curr.code}</span>
                    </div>
                    <div class="flag-circle">
                        <img src="${curr.flag}" alt="${curr.code}" onerror="this.src='img/placeholder-flag.png'">
                    </div>
                </div>
                <div class="price-col">
                    <span class="price-main">${buyPrice}</span>
                    <span class="price-sub">جنيه</span>
                    <div class="trend ${isUp ? 'up' : 'down'}">
                        <span>${isUp ? '+' : '-'}${changeVal}</span>
                    </div>
                </div>
                <div class="price-col">
                    <span class="price-main">${sellPrice}</span>
                    <span class="price-sub">جنيه</span>
                    <div class="trend ${isUp ? 'up' : 'down'}">
                        <span>${isUp ? '+' : '-'}${changeVal}</span>
                    </div>
                </div>
                <div class="fav-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                </div>
            `;
            grid.appendChild(card);
        });
    };

    // 1. التحميل الأول عند فتح الصفحة
    await fetchData();

    // 2. الاستماع لتحديثات الفيربيس (تحديث تلقائي)
    window.addEventListener('firebase-refresh', () => {
        console.log("Currencies: Live Update Received");
        fetchData();
    });
};

init();
