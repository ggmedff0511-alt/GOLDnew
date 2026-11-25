import { injectIcons } from './icons.js';

/**
 * محرك التنقل المطور - سهم الذهب
 * تم تحسينه لدعم الإعلانات البينية (Interstitials) ومنع التخزين المؤقت
 */
const Navigation = {
    viewport: null,
    screenStyle: null,
    currentScreen: null,

    init: function() {
        this.viewport = document.getElementById('app-viewport');
        this.screenStyle = document.getElementById('screen-css');

        window.onpopstate = (event) => {
            const targetScreen = (event.state && event.state.screen) ? event.state.screen : 'home';
            this.navigateTo(targetScreen, false);
        };
    },

    navigateTo: async function(screenName, pushState = true) {
        if (!this.viewport) this.init();
        if (this.currentScreen === screenName && screenName !== 'home') return;

        try {
            // التعديل الجراحي: فحص وإظهار الإعلان الترويجي عند التنقل
            this.checkAndShowPromo();

            console.log(`Navigation: Loading -> ${screenName}`);

            if (pushState && this.currentScreen !== screenName) {
                window.history.pushState({screen: screenName}, screenName, `#${screenName}`);
            }

            this.currentScreen = screenName;

            if (this.screenStyle) {
                this.screenStyle.href = `css/${screenName}.css`;
            }

            const html = await this.fetchPage(`screens/${screenName}.html`);
            this.viewport.innerHTML = html;
            injectIcons(this.viewport);

            await this.loadScreenScript(screenName);
            this.updateActiveNavItem(screenName);
            this.viewport.scrollTop = 0;

            return true;
        } catch (error) {
            console.error('Navigation Error:', error);
            return false;
        }
    },

    checkAndShowPromo: function() {
        try {
            // تحديث المفتاح ليتوافق مع النسخة 31
            const cached = localStorage.getItem('gold_arrow_raw_data_v31');
            if (cached) {
                const data = JSON.parse(cached);
                const promo = data.promotion || (data.live_data ? data.live_data.promotion : null);
                if (promo && promo.show) {
                    window.dispatchEvent(new CustomEvent('show-promo', { detail: promo }));
                }
            }
        } catch (e) { console.error("Promo Check Error:", e); }
    },

    fetchPage: function(url) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.onreadystatechange = function() {
                if (xhr.readyState === 4) {
                    if (xhr.status === 200 || xhr.status === 0) resolve(xhr.responseText);
                    else reject(new Error("Failed to load page"));
                }
            };
            xhr.send();
        });
    },

    loadScreenScript: function(screenName) {
        return new Promise((resolve) => {
            const funcName = `init_${screenName.replace(/-/g, '_')}`;
            const script = document.createElement('script');
            script.src = `js/${screenName}.js`;
            script.type = 'module';
            script.onload = () => {
                if (typeof window[funcName] === 'function') window[funcName]();
                resolve();
            };
            script.onerror = () => resolve();
            document.body.appendChild(script);
        });
    },

    updateActiveNavItem: function(screenName) {
        document.querySelectorAll('.nav-item, .menu-item').forEach(item => {
            item.classList.toggle('active', item.dataset.screen === screenName);
        });
    }
};

export default Navigation;
