import API from './api.js';
import { injectIcons } from './icons.js';
import Navigation from './navigation.js';

/**
 * محرك الشاشة الرئيسية - سهم الذهب
 * تعديل جراحي: تفعيل التبويبات وكروت الأسعار والمؤشرات لفتح الشاشات التفصيلية (مثل الفضة)
 * تم توحيد محتوى شبكة الأسعار ليتطابق مع شاشة أسعار الذهب التفصيلية
 */
export async function initHome() {
    console.log("Home: Initializing...");

    const dashboard = document.getElementById('home-dashboard-content');
    if (!dashboard) {
        const viewport = document.getElementById('app-viewport');
        if (viewport) initHomeLogic(viewport);
    } else {
        initHomeLogic(dashboard);
    }

    // تفعيل التبويبات وكروت الأسعار (تعديل جراحي)
    setupNavigationTriggers();
}

/**
 * ربط جميع العناصر التفاعلية (تبويبات، كروت، مؤشرات) بنظام التنقل
 */
function setupNavigationTriggers() {
    // 1. ربط التبويبات العلوية
    const tabs = document.querySelectorAll('.tab-item');
    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.stopPropagation();
            const screen = tab.dataset.tab;
            if (screen === 'gold') Navigation.navigateTo('gold-prices');
            else if (screen === 'silver') Navigation.navigateTo('silver');
            else if (screen === 'stocks') Navigation.navigateTo('indicators');
        });
    });

    // 2. ربط كروت الأسعار (تجعلها تعمل مثل الفضة وتفتح شاشة التفاصيل)
    const priceGrid = document.getElementById('home-dashboard-content');
    if (priceGrid) {
        priceGrid.addEventListener('click', (e) => {
            const card = e.target.closest('.gold-price-card, .hero-card');
            const indCard = e.target.closest('.ind-card');

            if (card) {
                Navigation.navigateTo('gold-prices');
            } else if (indCard) {
                Navigation.navigateTo('indicators');
            }
        });
    }
}

async function initHomeLogic(container) {
    const renderHome = async () => {
        try {
            const data = await API.getGoldPrices();
            if (!data) return;

            const fallbackGoldData = {
                "24k": { sell: 0, buy: 0, global: 0, change: "0", negative: false },
                "22k": { sell: 0, buy: 0, global: 0, change: "0", negative: false },
                "21k": { sell: 0, buy: 0, global: 0, change: "0", negative: false },
                "18k": { sell: 0, buy: 0, global: 0, change: "0", negative: false },
                "14k": { sell: 0, buy: 0, global: 0, change: "0", negative: false },
                "12k": { sell: 0, buy: 0, global: 0, change: "0", negative: false },
                usd_sell: 0, gold_pound: 0, gold_pound_change: "0", ounce: 0, bank_label: "عالمي"
            };

            const carats = ["24k", "22k", "21k", "18k", "14k", "12k"];
            const gold = {};
            carats.forEach(c => { gold[c] = data[c] || fallbackGoldData[c]; });

            const usd = Math.round(data.usd_sell || fallbackGoldData.usd_sell);
            const gold_pound = Math.round(data.gold_pound || fallbackGoldData.gold_pound);
            const gold_pound_change = data.gold_pound_change || fallbackGoldData.gold_pound_change;
            const ounce = Math.round(data.ounce || fallbackGoldData.ounce);
            const bankLabel = data.bank_label || fallbackGoldData.bank_label;

            container.innerHTML = `
                <div class="animate-fade-in">
                    <!-- الكارت الرئيسي لعيار 21 -->
                    <div class="hero-card" style="cursor: pointer;">
                        <div class="hero-header">
                            <div class="hero-label">عيار 21 المباشر (ج.م)</div>
                            <div class="hero-change ${gold["21k"].negative ? 'negative' : 'positive'}">
                                 <span class="change-text">${gold["21k"].change}</span>
                                 <span class="arrow-up">${gold["21k"].negative ? '▼' : '▲'}</span>
                            </div>
                        </div>
                        <div class="hero-body" style="flex-direction: column; align-items: flex-start;">
                            <div style="width: 100%; display: flex; justify-content: space-between; align-items: center;">
                                <div class="price-side">
                                    <div style="color: #888; font-size: 9px;">بيع السوق</div>
                                    <div class="huge-price">${Math.round(gold["21k"].sell).toLocaleString('ar-EG')}</div>
                                </div>
                                <div class="price-side" style="text-align: left;">
                                    <div style="color: #888; font-size: 9px;">شراء السوق</div>
                                    <div class="huge-price" style="color: var(--primary-gold);">${Math.round(gold["21k"].buy).toLocaleString('ar-EG')}</div>
                                </div>
                            </div>
                            <div style="margin-top: -2px; color: #666; font-size: 9px; font-weight: bold;">
                                ${bankLabel}: ${Math.round(gold["21k"].global).toLocaleString('ar-EG')} ج.م
                            </div>
                        </div>
                        <div class="hero-chart">
                            <svg viewBox="0 0 100 40" preserveAspectRatio="none" width="100%" height="100%">
                                <path d="M0,35 Q25,30 50,20 T100,5 L100,40 L0,40 Z" fill="url(#heroGradHome)" />
                                <defs>
                                    <linearGradient id="heroGradHome" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stop-color="rgba(255, 184, 0, 0.2)" />
                                        <stop offset="100%" stop-color="transparent" />
                                    </linearGradient>
                                </defs>
                            </svg>
                        </div>
                    </div>

                    <div class="indicators-row">
                        <div class="ind-card" style="cursor: pointer;">
                            <div class="ind-title">دولار الصاغة</div>
                            <div class="ind-value">${usd.toLocaleString('ar-EG')}</div>
                            <div class="ind-chg positive">استقرار</div>
                        </div>
                        <div class="ind-card" style="cursor: pointer;">
                            <div class="ind-title">جنيه الذهب</div>
                            <div class="ind-value">${gold_pound.toLocaleString('ar-EG')}</div>
                            <div class="ind-chg ${gold_pound_change.startsWith('-') ? 'negative' : 'positive'}">${gold_pound_change}</div>
                        </div>
                        <div class="ind-card" style="cursor: pointer;">
                            <div class="ind-title">الأونصة عالمياً</div>
                            <div class="ind-value">${ounce.toLocaleString('ar-EG')}</div>
                            <div class="ind-chg positive">$</div>
                        </div>
                    </div>

                    <!-- شبكة الأسعار الموحدة بنفس محتوى شاشة أسعار الذهب -->
                    <div class="prices-grid">
                        ${carats.map(karat => {
                            const item = gold[karat];
                            const label = karat.replace('k', ' عيار');
                            const isActive = karat === "21k" ? "active" : "";
                            return `
                                <div class="gold-price-card ${isActive}" style="cursor: pointer;">
                                    <span class="carat-txt">${label}</span>
                                    <div class="price-details-box" style="width: 100%; margin: 8px 0;">
                                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                                            <span style="color: #8E8E93; font-size: 12px;">بيع:</span>
                                            <span class="sell-val" style="color: #fff; font-weight: bold;">${Math.round(item.sell).toLocaleString('ar-EG')}</span>
                                        </div>
                                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                                            <span style="color: #8E8E93; font-size: 12px;">شراء:</span>
                                            <span class="buy-val" style="color: var(--primary-gold); font-weight: bold;">${Math.round(item.buy).toLocaleString('ar-EG')}</span>
                                        </div>
                                        <div style="display: flex; justify-content: space-between; border-top: 1px solid #1c1c1e; padding-top: 4px;">
                                            <span class="global-val" style="color: #666; font-size: 10px; width: 100%; text-align: center;">${bankLabel}: ${Math.round(item.global).toLocaleString('ar-EG')}</span>
                                        </div>
                                    </div>
                                    <span class="chg ${item.negative ? 'negative' : 'positive'}">
                                        ${item.change} ${item.negative ? '▼' : '▲'}
                                    </span>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
            injectIcons(container);
        } catch (e) { console.error("Home Render Error:", e); }
    };

    await renderHome();

    window.onFirebaseRefresh = renderHome;
    window.addEventListener('firebase-refresh', renderHome);

    const refreshBtn = document.getElementById('refresh-data-btn');
    if (refreshBtn) refreshBtn.onclick = renderHome;
}

window.init_home = initHome;
