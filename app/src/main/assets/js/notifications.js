import { injectIcons } from './icons.js';

/**
 * محرك شاشة التنبيهات المطور - سهم الذهب v30.0
 * ربط كامل مع نظام أندرويد لضمان مزامنة التنبيهات اللحظية والتاريخية
 */
export const init = async function() {
    const notifList = document.getElementById('notif-list');
    const clearBtn = document.getElementById('clear-notifs');

    if (!notifList) return;

    const renderNotifications = () => {
        // 1. جلب التنبيهات من نظام أندرويد (المخزنة في الشيرد بريفرنس)
        let logs = [];

        try {
            if (window.AndroidApp && window.AndroidApp.getNotificationHistory) {
                const androidData = window.AndroidApp.getNotificationHistory();
                logs = JSON.parse(androidData || '[]');
            } else {
                // FALLBACK: استخدام التخزين المحلي للمتصفح في حالة الاختبار
                logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');
            }
        } catch (e) {
            console.error("Error fetching notifications:", e);
            logs = [];
        }

        // 2. التحقق من وجود بيانات
        if (!logs || logs.length === 0) {
            notifList.innerHTML = `
                <div class="empty-state">
                    <div data-icon="notifications" class="empty-state-icon"></div>
                    <p style="font-size: 16px; color: #8E8E93;">لا توجد تنبيهات حالياً</p>
                    <p style="font-size: 12px; color: #444; margin-top: 5px;">ستظهر هنا آخر تحديثات الأسعار والأخبار</p>
                </div>
            `;
            if (window.injectIcons) window.injectIcons(notifList);
            return;
        }

        // 3. بناء القائمة
        notifList.innerHTML = logs.map((notif, index) => {
            const text = (notif.message || notif.body || "").toLowerCase();
            const titleText = (notif.title || "").toLowerCase();

            // تحديد الأيقونة واللون بناءً على المحتوى
            let typeClass = 'info';
            let icon = 'notifications';

            if (text.includes('انخفاض') || text.includes('📉') || titleText.includes('انخفاض')) {
                typeClass = 'down';
                icon = 'trendDown';
            } else if (text.includes('ارتفاع') || text.includes('📈') || titleText.includes('ارتفاع')) {
                typeClass = 'up';
                icon = 'trendUp';
            } else if (text.includes('خبر') || text.includes('عاجل')) {
                typeClass = 'info';
                icon = 'news';
            }

            return `
            <div class="notif-card ${notif.isRead ? '' : 'unread'} animate-slide-in" style="animation-delay: ${index * 0.05}s">
                <div class="notif-icon-box ${typeClass}">
                    <div data-icon="${icon}"></div>
                </div>
                <div class="notif-content">
                    <div class="notif-header">
                        <span class="notif-title">${notif.title || 'سهم الذهب'}</span>
                        <span class="notif-time">${notif.time || ''}</span>
                    </div>
                    <div class="notif-body">${notif.message || notif.body || ''}</div>
                    <span class="notif-date">${notif.date || ''}</span>
                </div>
            </div>
            `;
        }).join('');

        if (window.injectIcons) window.injectIcons(notifList);

        // 4. وضع علامة "مقروء" على التنبيهات
        if (window.AndroidApp && window.AndroidApp.markNotificationsAsRead) {
            window.AndroidApp.markNotificationsAsRead();
            // تحديث عداد التنبيهات في الهيدر
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('update-notif-badge'));
            }, 500);
        }
    };

    // تفعيل زر المسح
    if (clearBtn) {
        clearBtn.onclick = () => {
            if (confirm('هل أنت متأكد من مسح سجل التنبيهات بالكامل؟')) {
                if (window.AndroidApp && window.AndroidApp.clearNotificationHistory) {
                    window.AndroidApp.clearNotificationHistory();
                    localStorage.setItem('notif_logs', '[]');
                    renderNotifications();
                    window.dispatchEvent(new CustomEvent('update-notif-badge'));
                }
            }
        };
    }

    // استماع لأي تنبيه جديد يصل والتطبيق مفتوح لتحديث الشاشة فوراً
    window.onPushNotificationReceived = function(data) {
        renderNotifications();
    };

    renderNotifications();
};

window.init_notifications = init;
init();
