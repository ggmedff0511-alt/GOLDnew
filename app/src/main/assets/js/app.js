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
 */
function initRateSystem() {
    const rateModal = document.getElementById('rate-modal');
    if (!rateModal) return;

    const today = new Date().toISOString().split('T')[0];
    const lastRateDate = localStorage.getItem('last_rate_date');
    const isRated = localStorage.getItem('app_is_rated');

    if (isRated === 'true' || lastRateDate === today) return;

    setTimeout(() => {
        if (Navigation.currentScreen === 'home') {
            rateModal.style.display = 'flex';
        }
    }, 20000);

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
}

/**
 * دالة استقبال التنبيهات من أندرويد
 */
window.onPushNotificationReceived = function(data) {
    window.updateNotificationBadge(true);
    if (Navigation.currentScreen === 'notifications' && typeof window.init_notifications === 'function') {
        window.init_notifications();
    }
};

/**
 * تحديث شارة التنبيهات مع مزامنة كاملة مع نظام أندرويد
 */
window.updateNotificationBadge = function(shouldShake = false) {
    let unreadCount = 0;
    if (window.AndroidApp && window.AndroidApp.getNotificationHistory) {
        try {
            const history = JSON.parse(window.AndroidApp.getNotificationHistory());
            unreadCount = history.filter(n => !n.isRead).length;
        } catch (e) {
            console.error("Error parsing Android history", e);
        }
    } else {
        const logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');
        unreadCount = logs.filter(n => !n.isRead).length;
    }

    const badge = document.getElementById('header-notif-badge');
    const bellBtn = document.querySelector('.notif-btn');

    if (badge) {
        if (unreadCount > 0) {
            badge.innerText = unreadCount > 9 ? "+9" : unreadCount;
            badge.style.display = 'flex';
            if (shouldShake && bellBtn) {
                bellBtn.classList.add('shake-animation');
                setTimeout(() => { bellBtn.classList.remove('shake-animation'); }, 600);
            }
        } else {
            badge.style.display = 'none';
        }
    }
};

/**
 * تهيئة التطبيق v31.1
 * تم تحسين مزامنة البيانات لضمان ظهور الأسعار فوراً عند ضعف الإنترنت
 */
async function initializeApp() {
    Navigation.init();
    injectIcons();

    try {
        await Navigation.navigateTo('home');
    } catch (e) {
        console.error('App: Failed to load home', e);
    }

    // مزامنة أولية محسنة
    setTimeout(() => {
        window.updateNotificationBadge();

        // طلب البيانات المخزنة مسبقاً من أندرويد عند الفتح
        // تم تغيير المعامل إلى true لأن البيانات قادمة مشفرة Base64 من MainActivity
        if (window.AndroidApp && window.AndroidApp.getLatestDataEncoded) {
            const lastData = window.AndroidApp.getLatestDataEncoded();
            if (lastData && typeof window.onFirebaseDataUpdate === 'function') {
                window.onFirebaseDataUpdate(lastData, true);
            }
        }
    }, 300);

    initRateSystem();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}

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
