import Navigation from './navigation.js';

/**
 * منطق شاشة الإعدادات
 */
const Settings = {
    init: function() {
        this.bindEvents();
        this.loadSavedSettings();
    },

    bindEvents: function() {
        // التعامل مع التبديل (Toggles)
        const priceToggle = document.getElementById('price-notif-toggle');
        const newsToggle = document.getElementById('news-notif-toggle');

        if (priceToggle) {
            priceToggle.addEventListener('change', (e) => {
                localStorage.setItem('price_notifications', e.target.checked);
                console.log('Price notifications:', e.target.checked);
            });
        }

        if (newsToggle) {
            newsToggle.addEventListener('change', (e) => {
                localStorage.setItem('news_notifications', e.target.checked);
                console.log('News notifications:', e.target.checked);
            });
        }

        // النقر على خيارات اللغة والعملة (للعرض فقط حالياً)
        document.getElementById('language-setting')?.addEventListener('click', () => {
            alert('سيتم إضافة تغيير اللغة في التحديث القادم');
        });

        document.getElementById('currency-setting')?.addEventListener('click', () => {
            alert('سيتم إضافة تغيير العملة في التحديث القادم');
        });

        // الانتقال لصفحة "عن التطبيق"
        document.getElementById('about-app')?.addEventListener('click', () => {
            Navigation.navigateTo('about');
        });
    },

    loadSavedSettings: function() {
        // تحميل الحالة المحفوظة من localStorage
        const priceNotif = localStorage.getItem('price_notifications');
        const newsNotif = localStorage.getItem('news_notifications');

        if (priceNotif !== null) {
            document.getElementById('price-notif-toggle').checked = (priceNotif === 'true');
        }

        if (newsNotif !== null) {
            document.getElementById('news-notif-toggle').checked = (newsNotif === 'true');
        }
    }
};

// تشغيل التهيئة عند تحميل الموديول
Settings.init();
