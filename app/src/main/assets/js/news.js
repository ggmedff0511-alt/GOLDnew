import API from './api.js';

/**
 * محرك شاشة الأخبار المطور - سهم الذهب (نسخة 30.0)
 * تحديث: دعم جلب البيانات الحقيقية من Firebase مع نظام التوسيع الذكي
 */
export const init = async function() {
    const newsContainer = document.getElementById('news-list');
    if (!newsContainer) return;

    // دالة التحديث
    const fetchAndRenderNews = async () => {
        try {
            console.log("News: Syncing with Firebase...");
            const newsData = await API.getNews();
            renderNews(newsContainer, newsData);
        } catch (e) {
            console.error("News Load Error:", e);
            newsContainer.innerHTML = `
                <div style="text-align:center; padding:50px; color:#8E8E93;">
                    <div data-icon="info" style="width:48px; height:48px; margin:0 auto 15px; opacity:0.3;"></div>
                    <p>فشل تحديث الأخبار. تأكد من اتصالك بالإنترنت.</p>
                </div>`;
            if (window.injectIcons) window.injectIcons(newsContainer);
        }
    };

    // الاستماع لتحديثات Firebase الحية
    window.addEventListener('firebase-refresh', fetchAndRenderNews);

    // التحميل الأول
    await fetchAndRenderNews();
};

function renderNews(container, data) {
    if (!container) return;
    container.innerHTML = '';

    if (!data || data.length === 0) {
        container.innerHTML = `
            <div style="padding:100px 20px; text-align:center; color:#8E8E93;">
                <div data-icon="news" style="width:60px; height:60px; margin:0 auto 20px; opacity:0.2;"></div>
                <p style="font-size:16px;">لا توجد أخبار اقتصادية متاحة حالياً</p>
                <p style="font-size:12px; margin-top:8px;">تابعنا لتصلك آخر المستجدات فور صدورها</p>
            </div>`;
        if (window.injectIcons) window.injectIcons(container);
        return;
    }

    data.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'news-item-card animate-fade-in';
        card.style.animationDelay = `${index * 0.1}s`;

        const title = item.title || "خبر عاجل 🔔";
        // دعم حقول content و body القادمة من Firebase
        const content = item.content || item.body || item.message || "تابع آخر مستجدات سوق الذهب والعملات عبر تطبيق سهم الذهب.";
        const imageUrl = item.image || item.img || 'img/logoo.png';
        const date = item.date || item.time || "الآن";
        const category = item.category || "أخبار الذهب";

        card.innerHTML = `
            <div class="news-image-wrapper">
                <img src="${imageUrl}" onerror="this.src='img/logoo.png'" class="news-image" loading="lazy">
                <div class="news-tag-box">
                    <span class="news-tag">${category}</span>
                </div>
            </div>
            <div class="news-content-box">
                <div class="news-date-row">
                    <span data-icon="clock" style="width:14px; height:14px;"></span>
                    <span>${date}</span>
                </div>
                <h4>${title}</h4>
                <div class="news-description-wrapper">
                    <p class="news-description truncated">${content}</p>
                </div>
                <div class="news-footer">
                    <span class="news-source">بواسطة سهم الذهب</span>
                    <button class="read-more-btn">اقرأ المزيد</button>
                </div>
            </div>
        `;

        // تفعيل وظيفة "اقرأ المزيد"
        const btn = card.querySelector('.read-more-btn');
        const p = card.querySelector('.news-description');

        btn.onclick = (e) => {
            e.preventDefault();
            if (p.classList.contains('truncated')) {
                p.classList.remove('truncated');
                btn.innerText = 'عرض أقل';
                card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
                p.classList.add('truncated');
                btn.innerText = 'اقرأ المزيد';
            }
        };

        container.appendChild(card);
    });

    // حقن الأيقونات بعد بناء العناصر
    if (window.injectIcons) window.injectIcons(container);
}

// جعل الدالة متاحة للمحرك الرئيسي
window.init_news = init;

// التشغيل الفوري إذا تم تحميل الملف بشكل مستقل
if (document.getElementById('news-list')) {
    init();
}
