import Navigation from './navigation.js';
import API from './api.js';

/**
 * محرك شاشة الإعدادات المطور - الإصدار 17.6
 * يدعم تغيير العملة، واختبار الجرس الحقيقي
 */
export const init = function() {
    loadSavedSettings();
    bindEvents();
    if (window.injectIcons) window.injectIcons(document.querySelector('.settings-container'));
};

function bindEvents() {
    const priceToggle = document.getElementById('price-notif-toggle');
    const testBtn = document.getElementById('test-notif-btn');

    // تفعيل/تعطيل الإشعارات
    if (priceToggle) {
        priceToggle.onchange = (e) => {
            const isEnabled = e.target.checked;
            localStorage.setItem('price_notifications', isEnabled);
            if (window.AndroidApp && window.AndroidApp.updateSetting) {
                window.AndroidApp.updateSetting('price_notifications', isEnabled);
            }
            showToast(isEnabled ? "تم تفعيل الإشعارات" : "تم إيقاف الإشعارات");
        };
    }

    // زر اختبار الجرس الحقيقي
    if (testBtn) {
        testBtn.onclick = () => {
            if (window.AndroidApp && window.AndroidApp.sendTestNotification) {
                window.AndroidApp.sendTestNotification();
            } else {
                // محاكاة للواجهة في حال عدم وجود الجسر (للتطوير)
                if (window.onPushNotificationReceived) {
                    window.onPushNotificationReceived({
                        title: "تنبيه تجريبي 🔔",
                        message: "هذا تنبيه لاختبار فاعلية الجرس"
                    });
                }
            }
        };
    }

    document.getElementById('currency-setting')?.addEventListener('click', () => {
        showCurrencySelector();
    });

    document.getElementById('about-app')?.addEventListener('click', () => {
        Navigation.navigateTo('about');
    });
}

function loadSavedSettings() {
    const priceNotif = localStorage.getItem('price_notifications');
    const appCurrency = API.getAppCurrency();
    const currencyText = document.getElementById('current-currency');

    if (document.getElementById('price-notif-toggle') && priceNotif !== null) {
        document.getElementById('price-notif-toggle').checked = (priceNotif === 'true');
    }

    if (currencyText) {
        const names = { 'EGP': 'الجنيه المصري', 'SAR': 'الريال السعودي', 'AED': 'الدرهم الإماراتي', 'USD': 'الدولار الأمريكي' };
        currencyText.innerText = `${names[appCurrency] || appCurrency} (${appCurrency})`;
    }
}

function showCurrencySelector() {
    const currencies = [
        { code: 'EGP', name: 'مصر - جنيه' },
        { code: 'SAR', name: 'السعودية - ريال' },
        { code: 'AED', name: 'الإمارات - درهم' },
        { code: 'USD', name: 'أمريكا - دولار' }
    ];

    const modal = document.createElement('div');
    modal.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); z-index:99999; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(8px);";

    const content = document.createElement('div');
    content.style.cssText = "background:#0C0C0C; width:90%; max-width:350px; border-radius:30px; border:1px solid #1C1C1E; overflow:hidden; animation: modalUp 0.3s ease-out;";

    content.innerHTML = `
        <div style="padding:20px; text-align:center; border-bottom:1px solid #1c1c1e;"><h4 style="color:#FFB800; margin:0;">اختر العملة</h4></div>
        <div style="padding:10px;">
            ${currencies.map(c => `
                <div class="cur-opt" data-code="${c.code}" style="padding:15px 20px; margin-bottom:8px; border-radius:15px; display:flex; justify-content:space-between; background:#161618; cursor:pointer;">
                    <span style="color:#FFF;">${c.name}</span><span style="color:#FFB800; font-weight:bold;">${c.code}</span>
                </div>
            `).join('')}
        </div>
        <div id="close-cur-modal" style="padding:15px; text-align:center; color:#8E8E93; cursor:pointer;">إلغاء</div>
    `;

    modal.appendChild(content);
    document.body.appendChild(modal);

    content.querySelectorAll('.cur-opt').forEach(opt => {
        opt.onclick = () => {
            API.setAppCurrency(opt.dataset.code);
            document.body.removeChild(modal);
            loadSavedSettings();
            showToast(`تم التغيير إلى ${opt.dataset.code}`);
        };
    });
    document.getElementById('close-cur-modal').onclick = () => document.body.removeChild(modal);
}

function showToast(msg) {
    let toast = document.getElementById('settings-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'settings-toast';
        toast.style.cssText = "position:fixed; bottom:100px; left:50%; transform:translateX(-50%); background:#FFB800; color:#000; padding:10px 25px; border-radius:25px; font-size:14px; font-weight:bold; z-index:100000; transition:opacity 0.3s; box-shadow:0 10px 30px rgba(0,0,0,0.5); opacity:0;";
        document.body.appendChild(toast);
    }
    toast.innerText = msg;
    toast.style.opacity = '1';
    setTimeout(() => { toast.style.opacity = '0'; }, 2000);
}

window.init_settings = init;
init();
