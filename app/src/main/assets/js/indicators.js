import API from './api.js';

/**
 * محرك شاشة المؤشرات والأسهم - نسخة التحديث التلقائي (كل 15 دقيقة)
 */
let refreshInterval = null;

export const init = async function() {
    const listContainer = document.getElementById('indicators-list');
    if (!listContainer) return;

    const safeFormat = (val, decimals = 2) => {
        if (!val) return null;
        const num = parseFloat(String(val).replace(/[^\d.-]/g, ''));
        return isNaN(num) ? null : num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    };

    const loadData = async () => {
        try {
            // إظهار حالة التحديث فقط إذا كانت القائمة فارغة
            if (listContainer.innerHTML === '' || listContainer.querySelector('.placeholder-card')) {
                listContainer.innerHTML = '<div style="text-align:center; padding:50px; color:#8E8E93;">جاري تحميل المؤشرات...</div>';
            }

            const goldData = await API.getGoldPrices();
            const silverData = await API.getSilverPrices();
            const globalData = await API.getGlobalIndicators();

            const goldChange = goldData["24k"] ? goldData["24k"].change : "0%";
            const silverChange = silverData["999"] ? silverData["999"].change : "0%";

            const getGlobalItem = (symbol, defaultPrice, defaultChg) => {
                const item = globalData ? globalData[symbol] : null;
                if (!item || item.status === 'error') {
                    return { price: defaultPrice, chg: defaultChg, positive: defaultChg.includes('+') };
                }
                const priceMatch = safeFormat(item.close || item.price);
                const changeP = parseFloat(item.percent_change || 0);
                return {
                    price: priceMatch || defaultPrice,
                    chg: (changeP >= 0 ? '+' : '') + changeP.toFixed(2) + '%',
                    positive: changeP >= 0
                };
            };

            const brent = getGlobalItem('Brent', '82.40', '-0.15%');
            const dow = getGlobalItem('DJI', '38,905', '+0.45%');
            const nasdaq = getGlobalItem('IXIC', '16,128', '+0.85%');
            const btc = getGlobalItem('BTC/USD', '95,430', '+2.45%');

            const indicatorsData = [
                { name: 'الذهب (عالمي)', code: 'XAU/USD', price: `$${safeFormat(goldData.ounce) || '---'}`, chg: goldChange, positive: !goldData.negative, icon: 'gold' },
                { name: 'الفضة (عالمي)', code: 'XAG/USD', price: `$${safeFormat(silverData.ounce) || '---'}`, chg: silverChange, positive: !silverData.negative, icon: 'silver' },
                { name: 'خام برنت', code: 'Oil Brent', price: brent.price, chg: brent.chg, positive: brent.positive, icon: 'globe' },
                { name: 'مؤشر EGX30', code: 'البورصة المصرية', price: '28,450', chg: '+1.20%', positive: true, icon: 'chart' },
                { name: 'داو جونز', code: 'Dow Jones', price: dow.price, chg: dow.chg, positive: dow.positive, icon: 'chart' },
                { name: 'ناسداك', code: 'Nasdaq', price: nasdaq.price, chg: nasdaq.chg, positive: nasdaq.positive, icon: 'chart' },
                { name: 'البيتكوين', code: 'BTC/USD', price: btc.price, chg: btc.chg, positive: btc.positive, icon: 'currency' }
            ];

            renderIndicators(listContainer, indicatorsData);
            console.log("Indicators updated successfully at:", new Date().toLocaleTimeString());
        } catch (e) {
            console.error("Indicators Error:", e);
        }
    };

    // التشغيل الأول
    await loadData();

    // إعداد التحديث التلقائي كل 15 دقيقة
    if (refreshInterval) clearInterval(refreshInterval);
    refreshInterval = setInterval(() => {
        console.log("Auto-refreshing global indicators...");
        loadData();
    }, 900000);

    window.onFirebaseRefresh = () => loadData();
};

function renderIndicators(container, data) {
    container.innerHTML = '';
    data.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'indicator-card-premium animate-item';
        card.style.animationDelay = `${index * 0.05}s`;

        card.innerHTML = `
            <div class="ind-stats">
                <span class="ind-price">${item.price}</span>
                <div class="ind-trend ${item.positive ? 'trend-up' : 'trend-down'}">
                    <span>${item.chg}</span>
                    <small>${item.positive ? '▲' : '▼'}</small>
                </div>
            </div>
            <div class="ind-info">
                <div class="ind-details">
                    <h4>${item.name}</h4>
                    <span>${item.code}</span>
                </div>
                <div class="ind-icon-box">
                    <div data-icon="${item.icon}"></div>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
    if (window.injectIcons) window.injectIcons(container);
}

window.init_indicators = init;
init();
