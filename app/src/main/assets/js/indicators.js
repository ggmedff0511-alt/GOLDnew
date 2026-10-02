/**
 * منطق شاشة المؤشرات والأسهم - Indicators & Stocks Logic
 */
export const init = async function() {
    const listContainer = document.getElementById('indicators-list');

    // بيانات تجريبية للمؤشرات
    const indicatorsData = [
        { name: 'مؤشر EGX30', code: 'القاهرة', price: '28,450.20', chg: '+1.20%', positive: true },
        { name: 'مؤشر Dow Jones', code: 'نيويورك', price: '38,905.50', chg: '-0.45%', positive: false },
        { name: 'مؤشر Nasdaq', code: 'الأسهم التكنولوجية', price: '16,128.30', chg: '+0.85%', positive: true },
        { name: 'خام برنت', code: 'النفط العالمي', price: '82.40', chg: '-0.15%', positive: false }
    ];

    renderIndicators(listContainer, indicatorsData);
};

function renderIndicators(container, data) {
    if (!container) return;
    container.innerHTML = '';

    data.forEach(item => {
        const card = document.createElement('div');
        card.className = 'indicator-full-card';
        card.innerHTML = `
            <div class="ind-value-side">
                <span class="ind-price">${item.price}</span>
                <span class="ind-chg ${item.positive ? 'positive' : 'negative'}">${item.chg}</span>
            </div>
            <div class="ind-name-side">
                <h4>${item.name}</h4>
                <span>${item.code}</span>
            </div>
        `;
        container.appendChild(card);
    });
}

init();
