/**
 * منطق شاشة الأخبار - Economics News Logic
 */
export const init = async function() {
    const newsContainer = document.getElementById('news-list');

    // بيانات تجريبية للأخبار
    const newsData = [
        {
            title: 'توقعات باستمرار ارتفاع أسعار الذهب عالمياً خلال الربع القادم',
            date: 'منذ ساعتين',
            category: 'تحليل فني',
            image: 'https://images.unsplash.com/photo-1589750670744-dc963a611743?q=80&w=400&auto=format&fit=crop'
        },
        {
            title: 'البنك المركزي المصري يثبت أسعار الفائدة في اجتماعه الأخير',
            date: 'منذ 5 ساعات',
            category: 'اقتصاد محلي',
            image: 'https://images.unsplash.com/photo-1621981386829-9b458a2cddde?q=80&w=400&auto=format&fit=crop'
        },
        {
            title: 'تراجع طفيف في سعر صرف الدولار مقابل الجنيه المصري في البنوك',
            date: 'اليوم',
            category: 'عملات',
            image: 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?q=80&w=400&auto=format&fit=crop'
        }
    ];

    renderNews(newsContainer, newsData);
};

function renderNews(container, data) {
    if (!container) return;
    container.innerHTML = '';

    data.forEach(item => {
        const card = document.createElement('div');
        card.className = 'news-item-card';
        card.innerHTML = `
            <img src="${item.image}" class="news-image" alt="news">
            <div class="news-content">
                <span class="news-tag">${item.category}</span>
                <h4>${item.title}</h4>
                <div class="news-meta">
                    <span>${item.date}</span>
                    <span>المصدر: سهم الذهب</span>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

init();
