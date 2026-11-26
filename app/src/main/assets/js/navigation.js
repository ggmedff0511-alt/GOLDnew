import { injectIcons } from './icons.js';

/**
 * محرك التنقل المطور - سهم الذهب
 * تم تحسينه لحل مشكلة "خطأ في تحميل الصفحة" عبر دعم المسارات المطلقة والنسبية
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
            console.log(`Navigation: Loading -> ${screenName}`);

            if (pushState && this.currentScreen !== screenName) {
                window.history.pushState({screen: screenName}, screenName, `#${screenName}`);
            }

            this.currentScreen = screenName;

            if (this.screenStyle) {
                this.screenStyle.href = `css/${screenName}.css`;
            }

            // محاولة التحميل باستخدام XMLHttpRequest (أكثر استقراراً للملفات المحلية)
            const html = await this.fetchPage(`screens/${screenName}.html`);

            this.viewport.innerHTML = html;
            injectIcons(this.viewport);

            await this.loadScreenScript(screenName);

            this.updateActiveNavItem(screenName);
            this.viewport.scrollTop = 0;

            return true;
        } catch (error) {
            console.error('Navigation Error:', error);
            this.viewport.innerHTML = `
                <div style="color:#FFB800; text-align:center; padding:50px; font-weight:bold;">
                    <div style="font-size: 40px; margin-bottom: 10px;">⚠️</div>
                    خطأ في تحميل الصفحة: ${screenName}
                    <br>
                    <button onclick="location.reload()" style="margin-top:20px; background:#FFB800; border:none; padding:10px 20px; border-radius:8px; font-weight:bold; color:black;">تحديث</button>
                </div>`;
            return false;
        }
    },

    fetchPage: function(url) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.onreadystatechange = function() {
                if (xhr.readyState === 4) {
                    // في الملفات المحلية، الحالة 0 تعني نجاح أيضاً
                    if (xhr.status === 200 || xhr.status === 0) {
                        if (xhr.responseText.length > 10) {
                            resolve(xhr.responseText);
                        } else {
                            reject(new Error("Empty response"));
                        }
                    } else {
                        reject(new Error("Failed to load page"));
                    }
                }
            };
            xhr.onerror = () => reject(new Error("Network Error"));
            xhr.send();
        });
    },

    loadScreenScript: function(screenName) {
        return new Promise((resolve) => {
            const funcName = `init_${screenName.replace(/-/g, '_')}`;
            if (typeof window[funcName] === 'function') {
                window[funcName]();
                resolve();
                return;
            }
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
