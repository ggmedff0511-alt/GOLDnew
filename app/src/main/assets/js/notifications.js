import { injectIcons } from './icons.js';

/**
 * محرك شاشة التنبيهات - سهم الذهب
 */
export async function initNotifications() {
    console.log("Notifications: Initializing...");
    const notifList = document.getElementById('notif-list');
    const clearBtn = document.getElementById('clear-notifs');

    const renderNotifications = () => {
        if (!notifList) return;

        const logs = JSON.parse(localStorage.getItem('notif_logs') || '[]');

        if (logs.length === 0) {
            notifList.innerHTML = `
                <div style="padding: 100px 0; text-align: center; color: #444;">
                    <div data-icon="notifications" style="width: 48px; height: 48px; margin: 0 auto 10px; opacity: 0.2;"></div>
                    <p>لا توجد تنبيهات جديدة</p>
                </div>
            `;
            injectIcons(notifList);
            return;
        }

        notifList.innerHTML = logs.map(notif => `
            <div class="notif-card ${notif.isRead ? '' : 'unread'}" data-id="${notif.id}">
                <div class="notif-icon-box ${notif.type}">
                    <div data-icon="${notif.type === 'up' ? 'trendUp' : 'trendDown'}"></div>
                </div>
                <div class="notif-content">
                    <div class="notif-header">
                        <span class="notif-title">${notif.title}</span>
                        <span class="notif-time">${notif.time}</span>
                    </div>
                    <div class="notif-body">${notif.body}</div>
                    <div style="font-size: 10px; color: #444; margin-top: 5px;">${notif.date}</div>
                </div>
            </div>
        `).join('');

        injectIcons(notifList);

        // تمييز التنبيهات كمقروءة عند فتح الشاشة
        const updatedLogs = logs.map(l => ({ ...l, isRead: true }));
        localStorage.setItem('notif_logs', JSON.stringify(updatedLogs));

        // إبلاغ الهيدر بتحديث البادج
        window.dispatchEvent(new CustomEvent('update-notif-badge', { detail: 0 }));
    };

    if (clearBtn) {
        clearBtn.onclick = () => {
            if (confirm('هل تريد مسح جميع التنبيهات؟')) {
                localStorage.setItem('notif_logs', '[]');
                renderNotifications();
                window.dispatchEvent(new CustomEvent('update-notif-badge', { detail: 0 }));
            }
        };
    }

    renderNotifications();
}

// تسكين الدالة عالمياً
window.init_notifications = initNotifications;

initNotifications();
