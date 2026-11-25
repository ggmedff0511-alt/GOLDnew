import Navigation from './navigation.js';
import { injectIcons } from './icons.js';

// جعل المحرك متاحاً عالمياً
window.Navigation = Navigation;

/**
 * نظام الإعلانات الترويجية المخصصة (Custom Promotion System)
 */
window.addEventListener('show-promo', (e) => {
    const promo = e.detail;
    const modal = document.getElementById('promo-modal');
    const img = document.getElementById('promo-img');
    const title = document.getElementById('promo-title');
    const link = document.getElementById('promo-link');

    if (!modal || !promo || !promo.show || !promo.image) return;

    const lastPromoId = localStorage.getItem('last_promo_id');
    if (lastPromoId === promo.image) return;

    img.src = promo.image;
    if (title) title.innerText = promo.title || 'عرض خاص من سهم الذهب';
    if (link) link.href = promo.link || '#';

    modal.style.display = 'flex';

    const closeBtn = document.getElementById('close-promo');
    const handleClose = () => {
        modal.style.display = 'none';
        localStorage.setItem('last_promo_id', promo.image);
    };

    if (closeBtn) closeBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); handleClose(); };
    modal.onclick = (event) => { if (event.target === modal) handleClose(); };
});

/**
 * نظام تقييم التطبيق (Rate App System)
 * يظهر بعد 15 ثانية من فتح التطبيق، مرة واحدة يومياً
 */
function initRateSystem() {
    const rateModal = document.getElementById('rate-modal');
    if (!rateModal) return;

    const today = new Date().toISOString().split('T')[0];
    const lastRateDate = localStorage.getItem('last_rate_date');
    const isRated = localStorage.getItem('app_is_rated');

    // إذا تم التقييم مسبقاً أو ظهر اليوم، لا يظهر مجدداً
    if (isRated === 'true' || lastRateDate === today) return;

    setTimeout(() => {
        rateModal.style.display = 'flex';
    }, 15000); // 15 ثانية

    const btnRateNow = document.getElementById('btn-rate-now');
    const btnRateLater = document.getElementById('btn-rate-later');

    if (btnRateNow) {
        btnRateNow.onclick = () => {
            const appId = "com.bahnabwi.goldarrow";
            window.open(`market://details?id=${appId}`, '_blank');
            localStorage.setItem('app_is_rated', 'true');
            rateModal.style.display = 'none';
        };
    }

    if (btnRateLater) {
        btnRateLater.onclick = () => {
            localStorage.setItem('last_rate_date', today);
            rateModal.style.display = 'none';
        };
    }

    rateModal.onclick = (e) => {
        if (e.target === rateModal) {
            localStorage.setItem('last_rate_date', today);
            rateModal.style.display = 'none';
        }
    };
}

/**
 * دالة استقبال التنبيهات من أندرويد
 */
window.onPushNotificationReceived = function(data) {
    const title = (typeof data === 'object' && data !== null) ? data.title : (arguments[0] || "سهم الذهب");
    const message = (typeof data === 'object' && data !== null) ? data.message : (arguments[1] || "");

    const logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');
    let type = (message.includes('انخفاض') || message.includes('📉')) ? 'down' : 'up';

    const newNotif = {
        id: Date.now(),
        title: title,
        body: message,
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString('ar-EG'),
        type: type,
        isRead: false
    };

    logs.unshift(newNotif);
    localStorage.setItem('notif_logs', JSON.stringify(logs.slice(0, 50)));
    window.updateNotificationBadge(true);

    if (Navigation.currentScreen === 'notifications' && typeof window.init_notifications === 'function') {
        window.init_notifications();
    }
};

window.updateNotificationBadge = function(shouldShake = false) {
    let unreadCount = 0;
    if (window.AndroidApp && window.AndroidApp.getNotificationHistory) {
        try {
            const androidLogs = JSON.parse(window.AndroidApp.getNotificationHistory());
            unreadCount = androidLogs.filter(n => !n.isRead).length;
        } catch (e) {
            const logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');
            unreadCount = logs.filter(n => !n.isRead).length;
        }
    } else {
        const logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');
        unreadCount = logs.filter(n => !n.isRead).length;
    }

    const badge = document.getElementById('header-notif-badge');
    const bellBtn = badge?.parentElement;

    if (badge) {
        if (unreadCount > 0) {
            badge.innerText = unreadCount > 9 ? "+9" : unreadCount;
            badge.style.display = 'flex';
            if (shouldShake && bellBtn) {
                bellBtn.style.animation = 'shake 0.5s ease-in-out';
                setTimeout(() => { bellBtn.style.animation = ''; }, 600);
            }
        } else {
            badge.style.display = 'none';
        }
    }
};

async function initializeApp() {
    Navigation.init();
    window.injectIcons = injectIcons;
    injectIcons();

    try {
        await Navigation.navigateTo('home');
    } catch (e) {
        console.error('App: Failed to load home', e);
    }

    setTimeout(() => window.updateNotificationBadge(), 500);
    // تهيئة نظام التقييم
    initRateSystem();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}

window.addEventListener('update-notif-badge', () => window.updateNotificationBadge());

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
