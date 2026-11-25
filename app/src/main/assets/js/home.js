import API from './api.js';

/**
 * واجهة المستخدم الرئيسية - سهم الذهب (نسخة 31.1.0)
 * تحديث: إظهار السعر العالمي المحسوب من الأونصة والدولار لكل العيارات (ذهب وفضة) للمقارنة
 */

export async function initHome() {
    const container = document.getElementById('home-dashboard-content');
    if (!container) return;

    const refreshUI = async () => {
        try {
            // 1. جلب البيانات المتاحة محلياً فوراً (لا تعتمد على الإنترنت)
            const goldData = await API.getGoldPrices();
            const silverData = await API.getSilverPrices();

            const symbol = (API.getAppCurrency() === 'EGP') ? 'ج.م' : API.getAppCurrency();
            const activeTab = document.querySelector('.tab-item.active');
            const tabName = activeTab ? activeTab.dataset.tab : 'gold';

            // 2. رندر فوري للذهب أو الفضة لتجنب انتظار الشبكة
            if (tabName === 'gold') {
                renderGold(container, goldData, symbol);
            } else if (tabName === 'silver') {
                renderSilver(container, silverData, symbol);
            }

            // 3. التعامل مع المؤشرات العالمية (التي تتطلب إنترنت)
            if (tabName === 'stocks') {
                const globalData = await API.getGlobalIndicators();
                renderStocks(container, goldData, silverData, globalData);
            } else {
                API.getGlobalIndicators();
            }

            // تحديث وقت التحديث
            const timeText = document.getElementById('last-update-text');
            if (timeText) {
                const now = new Date();
                timeText.innerText = `آخر تحديث: ${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
            }
        } catch (e) {
            console.error("Critical Home Refresh Error:", e);
        }
    };

    window.addEventListener('firebase-refresh', refreshUI);

    document.querySelectorAll('.tab-item').forEach(tab => {
        tab.onclick = () => {
            document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            refreshUI();
        };
    });

    const refreshBtn = document.getElementById('refresh-data-btn');
    if (refreshBtn) refreshBtn.onclick = () => refreshUI();

    await refreshUI();
}

function safeFormat(val) {
    if (val === undefined || val === null || val === "" || val === 0 || val === "0") return "---";
    let num = typeof val === 'number' ? val : parseFloat(String(val).replace(/,/g, '').replace(/[^\d.-]/g, ''));
    if (isNaN(num) || num === 0) return "---";
    return Math.round(num).toString();
}

function safeFormatGlobal(val, decimals = 0) {
    if (!val || val === 0) return "---";
    let num = typeof val === 'number' ? val : parseFloat(String(val).replace(/,/g, '').replace(/[^\d.-]/g, ''));
    if (isNaN(num)) return "---";
    return Math.round(num).toLocaleString('en-US');
}

function getPriceColor(changeVal, isNegative) {
    const val = parseFloat(String(changeVal).replace(/[^\d.-]/g, '')) || 0;
    if (isNegative || val < 0) return "#FF453A";
    if (val > 0) return "#34C759";
    return "#8E8E93";
}

function renderGold(container, data, symbol) {
    const g21 = data["21k"] || { sell: 0, buy: 0, change: "0", negative: false, change_val: 0, fair_price: 0 };
    const clr21 = getPriceColor(g21.change_val || g21.change, g21.negative);
    const arrow21 = (g21.negative || parseFloat(g21.change) < 0) ? '▼' : (parseFloat(g21.change) > 0 ? '▲' : '');
    const displayChange21 = (g21.change && g21.change !== "0") ? g21.change : "0";

    container.innerHTML = `
        <div class="animate-fade-in">
            <div class="hero-card" style="border-right: 4px solid ${clr21}; background: #111; padding: 22px; border-radius: 30px; margin-bottom: 20px; position: relative; overflow: hidden;">
                <div style="display:flex; justify-content:space-between; position: relative; z-index: 5;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-weight:900; color:#fff; font-size: 17px;">عيار 21 المباشر (${symbol})</span>
                        <div style="width:10px; height:10px; background:${clr21}; border-radius:50%; animation: pulse 1.5s infinite;"></div>
                    </div>
                    <div style="color:${clr21}; font-weight: 900; font-size: 15px; background: rgba(255,255,255,0.05); padding: 4px 10px; border-radius: 10px; direction: ltr;">
                        ${arrow21} ${displayChange21}
                    </div>
                </div>
                <div style="margin-top:25px; display:flex; justify-content:space-between; align-items:center; position:relative; z-index:5;">
                    <div>
                        <div style="font-size:11px; color:#8E8E93; margin-bottom: 8px;">بيع السوق</div>
                        <div style="font-size:36px; font-weight:900; color:#fff;">${safeFormat(g21.sell)}</div>
                        <div style="font-size:10px; color:#636366; margin-top:4px; font-weight: bold;">عالمي: ${safeFormat(g21.fair_price)}</div>
                    </div>
                    <div style="text-align:left;">
                        <div style="font-size:11px; color:#8E8E93; margin-bottom: 8px;">شراء السوق</div>
                        <div style="font-size:36px; font-weight:900; color:#F5D17B;">${safeFormat(g21.buy)}</div>
                    </div>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; margin-bottom:20px;">
                <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:12px 8px; border-radius:20px; text-align:center;">
                    <div style="color:#8e8e93; font-size:9px; font-weight:bold; margin-bottom:6px;">أونصة عالمي</div>
                    <div style="color:#fff; font-weight:900; font-size:15px;">$${safeFormatGlobal(data.ounce)}</div>
                </div>
                <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:12px 8px; border-radius:20px; text-align:center;">
                    <div style="color:#8e8e93; font-size:9px; font-weight:bold; margin-bottom:6px;">جنيه ذهب</div>
                    <div style="color:#F5D17B; font-weight:900; font-size:15px;">${safeFormat(data.gold_pound)}</div>
                </div>
                <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:12px 8px; border-radius:20px; text-align:center;">
                    <div style="color:#8e8e93; font-size:9px; font-weight:bold; margin-bottom:6px;">دولار صاغة</div>
                    <div style="color:#fff; font-weight:900; font-size:15px;">${safeFormat(data.usd_sell)}</div>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; padding-bottom: 25px;">
                ${['24k', '22k', '21k', '18k', '14k', '12k'].map(k => {
                    const d = data[k] || { sell: 0, buy: 0, change: '0', change_val: 0, negative: false, fair_price: 0 };
                    const diffColor = getPriceColor(d.change_val || d.change, d.negative);
                    const itemArrow = (d.negative || parseFloat(d.change) < 0) ? "▼" : (parseFloat(d.change) > 0 ? "▲" : "");
                    const itemChange = (d.change && d.change !== "0") ? d.change : "0";
                    return `
                    <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:18px; border-radius:24px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                            <div style="color:#8e8e93; font-size:12px; font-weight:bold;">عيار ${k.replace('k','')}</div>
                            <div style="color:${diffColor}; font-size:10px; font-weight: 900; direction: ltr; background: rgba(255,255,255,0.05); padding: 2px 6px; border-radius: 6px;">
                                ${itemArrow} ${itemChange}
                            </div>
                        </div>
                        <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                            <span style="font-size:10px; color:#8e8e93;">بيع</span>
                            <div style="text-align:left;">
                                <span style="font-size:16px; font-weight:bold; color:#fff;">${safeFormat(d.sell)}</span>
                                <div style="font-size:9px; color:#636366; text-align:left; margin-top:2px; font-weight:bold;">عالمي: ${safeFormat(d.fair_price)}</div>
                            </div>
                        </div>
                        <div style="display:flex; justify-content:space-between;">
                            <span style="font-size:10px; color:#8e8e93;">شراء</span>
                            <span style="font-size:16px; font-weight:bold; color:#F5D17B;">${safeFormat(d.buy)}</span>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        </div>
    `;
    if(window.injectIcons) window.injectIcons(container);
}

function renderSilver(container, data, symbol) {
    if (!data) return;
    const s999 = data["999"] || { sell: 0, buy: 0, change: "0", negative: false, change_val: 0, fair_price: 0 };
    const clr = getPriceColor(s999.change_val || s999.change, s999.negative);
    const arrow = (s999.negative || parseFloat(s999.change) < 0) ? '▼' : (parseFloat(s999.change) > 0 ? '▲' : '');
    const displayChange = (s999.change && s999.change !== "0") ? s999.change : "0";

    container.innerHTML = `
        <div class="animate-fade-in">
            <div class="hero-card" style="border-right: 4px solid ${clr}; background: #111; padding: 22px; border-radius: 30px; margin-bottom: 20px; position: relative; overflow: hidden;">
                <div style="display:flex; justify-content:space-between; position: relative; z-index: 5;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-weight:900; color:#fff; font-size: 17px;">فضة 999 المباشر (${symbol})</span>
                        <div style="width:10px; height:10px; background:${clr}; border-radius:50%; animation: pulse 1.5s infinite;"></div>
                    </div>
                    <div style="color:${clr}; font-weight: 900; font-size: 15px; background: rgba(255,255,255,0.05); padding: 4px 10px; border-radius: 10px; direction: ltr;">
                        ${arrow} ${displayChange}
                    </div>
                </div>
                <div style="margin-top:25px; display:flex; justify-content:space-between; align-items:center; position:relative; z-index:5;">
                    <div>
                        <div style="font-size:11px; color:#8E8E93; margin-bottom: 8px;">بيع</div>
                        <div style="font-size:36px; font-weight:900; color:#fff;">${safeFormat(s999.sell)}</div>
                        <div style="font-size:10px; color:#636366; margin-top:4px; font-weight: bold;">عالمي: ${safeFormat(s999.fair_price)}</div>
                    </div>
                    <div style="text-align:left;"><div style="font-size:11px; color:#8E8E93; margin-bottom: 8px;">شراء</div><div style="font-size:36px; font-weight:900; color:#F5D17B;">${safeFormat(s999.buy)}</div></div>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; margin-bottom:20px;">
                <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:12px 8px; border-radius:20px; text-align:center;">
                    <div style="color:#8e8e93; font-size:9px; font-weight:bold; margin-bottom:6px;">أونصة عالمي</div>
                    <div style="color:#fff; font-weight:900; font-size:15px;">$${safeFormatGlobal(data.ounce)}</div>
                </div>
                <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:12px 8px; border-radius:20px; text-align:center;">
                    <div style="color:#8e8e93; font-size:9px; font-weight:bold; margin-bottom:6px;">جنيه فضة</div>
                    <div style="color:#F5D17B; font-weight:900; font-size:15px;">${safeFormat(data.silver_pound)}</div>
                </div>
                <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:12px 8px; border-radius:20px; text-align:center;">
                    <div style="color:#8e8e93; font-size:9px; font-weight:bold; margin-bottom:6px;">دولار صاغة</div>
                    <div style="color:#fff; font-weight:900; font-size:15px;">${safeFormat(data.usd_sell)}</div>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; padding-bottom: 25px;">
                ${['999', '925', '800'].map(k => {
                    const d = data[k] || { sell: 0, buy: 0, change: '0', change_val: 0, negative: false, fair_price: 0 };
                    const diffColor = getPriceColor(d.change_val || d.change, d.negative);
                    const itemArrow = (d.negative || parseFloat(d.change) < 0) ? "▼" : (parseFloat(d.change) > 0 ? "▲" : "");
                    const itemChange = (d.change && d.change !== "0") ? d.change : "0";
                    return `
                    <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:18px; border-radius:24px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                            <div style="color:#8e8e93; font-size:12px; font-weight:bold;">عيار ${k}</div>
                            <div style="color:${diffColor}; font-size: 10px; font-weight: 900; direction: ltr; background: rgba(255,255,255,0.05); padding: 2px 6px; border-radius: 6px;">
                                ${itemArrow} ${itemChange}
                            </div>
                        </div>
                        <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                            <span style="font-size:10px; color:#8e8e93;">بيع</span>
                            <div style="text-align:left;">
                                <span style="font-size:16px; font-weight:bold; color:#fff;">${safeFormat(d.sell)}</span>
                                <div style="font-size:8px; color:#636366; text-align:left; margin-top:2px; font-weight:bold;">عالمي: ${safeFormat(d.fair_price)}</div>
                            </div>
                        </div>
                        <div style="display:flex; justify-content:space-between;">
                            <span style="font-size:10px; color:#8e8e93;">شراء</span>
                            <span style="font-size:16px; font-weight:bold; color:#F5D17B;">${safeFormat(d.buy)}</span>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        </div>
    `;
    if(window.injectIcons) window.injectIcons(container);
}

function renderStocks(container, goldData, silverData, globalData) {
    const getGlobalItem = (symbol, defaultPrice, defaultChg) => {
        const item = globalData ? globalData[symbol] : null;
        if (!item || item.status === 'error') {
            return { price: defaultPrice, chg: defaultChg, neg: defaultChg.includes('-') };
        }
        const changeP = parseFloat(item.percent_change || 0);
        return {
            price: safeFormatGlobal(item.close || item.price, 0) || defaultPrice,
            chg: (changeP >= 0 ? '+' : '') + changeP.toFixed(2) + '%',
            neg: changeP < 0
        };
    };

    const brent = getGlobalItem('Brent', '82', '-0.15%');
    const dow = getGlobalItem('DJI', '38905', '+0.45%');
    const nasdaq = getGlobalItem('IXIC', '16128', '+0.85%');
    const btc = getGlobalItem('BTC/USD', '95430', '+2.45%');

    const indicators = [
        { name: 'الذهب (عالمي)', code: 'XAU/USD', price: `$${safeFormatGlobal(goldData.ounce)}`, chg: goldData["24k"]?.change || "0", neg: goldData["24k"]?.negative, icon: 'gold' },
        { name: 'الفضة (عالمي)', code: 'XAG/USD', price: `$${safeFormatGlobal(silverData.ounce)}`, chg: silverData["999"]?.change || "0", neg: silverData["999"]?.negative, icon: 'silver' },
        { name: 'خام برنت', code: 'Oil Brent', price: brent.price, chg: brent.chg, neg: brent.neg, icon: 'globe' },
        { name: 'داو جونز', code: 'Dow Jones', price: dow.price, chg: dow.chg, neg: dow.neg, icon: 'chart' },
        { name: 'ناسداك', code: 'Nasdaq', price: nasdaq.price, chg: nasdaq.chg, neg: nasdaq.neg, icon: 'chart' },
        { name: 'البيتكوين', code: 'BTC/USD', price: btc.price, chg: btc.chg, neg: btc.neg, icon: 'currency' }
    ];

    container.innerHTML = `
        <div class="animate-fade-in" style="display:flex; flex-direction:column; gap:12px; padding-bottom: 25px;">
            ${indicators.map(item => `
                <div style="background:#0c0c0c; border:1px solid #1c1c1e; padding:18px; border-radius:24px; display:flex; justify-content:space-between; align-items:center;">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <div style="background:#1c1c1e; padding:10px; border-radius:14px; color:#FFB800;"><div data-icon="${item.icon}"></div></div>
                        <div><div style="color:#fff; font-weight:bold; font-size:15px;">${item.name}</div><div style="color:#8e8e93; font-size:11px;">${item.code}</div></div>
                    </div>
                    <div style="text-align:left;">
                        <div style="color:#fff; font-weight:900; font-size:18px;">${item.price}</div>
                        <div style="color:${item.neg ? '#FF453A' : '#34C759'}; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:flex-end; gap:3px;">
                            ${item.chg} <span>${item.neg ? '▼' : '▲'}</span>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    if(window.injectIcons) window.injectIcons(container);
}

window.init_home = initHome;
initHome();
