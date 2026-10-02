import Navigation from './navigation.js';
import { injectIcons } from './icons.js';

// جعل المحرك متاحاً عالمياً
window.Navigation = Navigation;

/**
 * ملاحظة هامة للإصدار 10.0.0:
 * تم نقل دالة استقبال تحديثات Firebase (onFirebaseDataUpdate) إلى ملف api.js
 * لتوحيد معالجة البيانات ومنع التعارض البرمجي الذي قد يسبب إغلاق التطبيق.
 */

/**
 * دالة استقبال الإشعارات من أندرويد - يجب أن تبقى عالمية
 */
window.onPushNotificationReceived = function(title, message) {
    console.log("Push Received:", title, message);

    const logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');
    const newNotif = {
        id: Date.now(),
        title: title,
        body: message,
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString('ar-EG'),
        type: (message.includes('هبوط') || message.includes('انخفاض')) ? 'down' : 'up',
        isRead: false
    };
    logs.unshift(newNotif);
    localStorage.setItem('notif_logs', JSON.stringify(logs.slice(0, 50)));

    window.updateNotificationBadge();

    if (Navigation.currentScreen === 'notifications' && window.init_notifications) {
        window.init_notifications();
    }
};

/**
 * تحديث عداد التنبيهات (الجرس)
 */
window.updateNotificationBadge = function() {
    const logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');
    const unreadCount = logs.filter(n => !n.isRead).length;
    const badge = document.getElementById('header-notif-badge');
    if (badge) {
        if (unreadCount > 0) {
            badge.innerText = unreadCount > 9 ? "+9" : unreadCount;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }
};

async function initializeApp() {
    console.log('App: Initializing Version 10.0.0 (API 36 Ready)...');
    Navigation.init();
    window.injectIcons = injectIcons;
    injectIcons();

    try {
        await Navigation.navigateTo('home');
    } catch (e) {
        console.error('App: Failed to load home', e);
    }

    window.updateNotificationBadge();

    // إبلاغ أندرويد بجاهزية الواجهة لاستقبال الإشعارات المنتظرة
    if (window.AndroidBridge && window.AndroidBridge.onJsReady) {
        window.AndroidBridge.onJsReady();
    }

    // إعداد زر البداية في الشاشة الترحيبية
    const startBtn = document.getElementById('start-btn');
    const splash = document.getElementById('splash-screen');
    if (startBtn && splash) {
        startBtn.onclick = () => {
            splash.classList.add('splash-hidden');
            document.body.classList.remove('splash-active');
            setTimeout(() => { splash.style.display = 'none'; }, 800);
        };
    }
}

// تشغيل التهيئة
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}

window.addEventListener('update-notif-badge', () => window.updateNotificationBadge());

/**
 * القائمة الجانبية
 */
window.toggleMenu = function(isOpen) {
    const menu = document.getElementById('side-menu');
    const overlay = document.getElementById('overlay');
    if (menu && overlay) {
        if (isOpen) {
            menu.classList.add('open');
            overlay.classList.add('active');
        } else {
            menu.classList.remove('open');
            overlay.classList.remove('active');
        }
    }
};

document.addEventListener('click', (e) => {
    if (e.target.closest('#menu-btn')) window.toggleMenu(true);
    if (e.target.closest('#close-menu') || e.target.id === 'overlay') window.toggleMenu(false);

    const navItem = e.target.closest('.nav-item, .menu-item');
    if (navItem && navItem.dataset.screen) {
        Navigation.navigateTo(navItem.dataset.screen);
        window.toggleMenu(false);
    }
});
