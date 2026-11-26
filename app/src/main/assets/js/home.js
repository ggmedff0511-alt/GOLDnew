import API from './api.js';

/**
 * قيم احتياطية قياسية متطابقة تماماً مع محرك البيانات لضمان عدم ظهور أصفار أو قيم فارغة
 */
const fallbackGoldData = {
    "24k": { sell: 3942, change: "+30 (0.77%+)", negative: false },
    "22k": { sell: 3680, change: "+28 (0.77%+)", negative: false },
    "21k": { sell: 3450, change: "+25 (0.73%+)", negative: false },
    "18k": { sell: 2957, change: "-12 (0.40%-)", negative: true },
    "14k": { sell: 1971, change: "-8 (0.40%-)", negative: true },
    "12k": { sell: 1686, change: "-6 (0.35%-)", negative: true },
    "ounce": "$4,380",
    "ounce_change": "+15.20",
    "gold_pound": "27,600",
    "gold_pound_change": "+200",
    "usd": "50.63",
    "usd_change": "+0.18"
};

/**
 * تهيئة الشاشة الرئيسية بشكل آمن ودعم التحديث اللحظي من الفيربيس
 */
export async function initHome() {
    console.log("Home: Initializing screen layout...");
    const container = document.getElementById('home-dashboard-content');
    const refreshBtn = document.getElementById('refresh-data-btn');
    const updateTimeText = document.getElementById('last-update-text');

    if (!container) return;

    // دالة الرسم الأساسية لتسهيل استدعاؤها عند التحديث
    const refreshUI = async () => {
        // تأثير بصري بسيط عند بدء التحديث
        if (refreshBtn) refreshBtn.style.opacity = "0.5";

        try {
            const goldData = await API.getGoldPrices();
            const silverData = await API.getSilverPrices();

            // التأكد من أن الحاوية لا تزال موجودة في الصفحة قبل الرسم لضمان الاستقرار
            const currentContainer = document.getElementById('home-dashboard-content');
            if (!currentContainer) return;

            const activeTab = document.querySelector('.tab-item.active');
            if (activeTab && activeTab.dataset.tab === 'silver') {
                renderSilver(currentContainer, silverData);
            } else if (activeTab && activeTab.dataset.tab === 'stocks') {
                renderEmpty(currentContainer);
            } else {
                renderGold(currentContainer, goldData);
            }

            // تحديث نص وقت التحديث
            if (updateTimeText) {
                const now = new Date();
                updateTimeText.innerText = `آخر تحديث: ${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
            }
        } catch (e) {
            console.error("Home Refresh Error:", e);
        } finally {
            if (refreshBtn) refreshBtn.style.opacity = "1";
        }
    };

    // 1. التشغيل الفوري والعاجل عند فتح الصفحة لعرض آخر أسعار مستلمة
    await refreshUI();

    // 2. الربط المباشر والآمن للتحديث اللحظي لمنع تراكم المستمعين في الخلفية
    window.onFirebaseRefresh = () => {
        console.log("Home: Live Firebase update received, refreshing screen immediately...");
        refreshUI();
    };

    // 3. برمجة زر التحديث اليدوي
    if (refreshBtn) {
        refreshBtn.onclick = () => {
            console.log("Home: Manual refresh triggered by user");
            refreshUI();

            // إضافة أنيميشن بسيط للأيقونة عند الضغط
            const icon = refreshBtn.querySelector('[data-icon]');
            if (icon) {
                icon.style.transition = "transform 0.5s ease";
                icon.style.transform = "rotate(360deg)";
                setTimeout(() => { icon.style.transform = "rotate(0deg)"; }, 500);
            }
        };
    }

    // إعداد أزرار التبويبات (Tabs)
    const tabs = document.querySelectorAll('.tab-item');
    tabs.forEach(tab => {
        tab.onclick = () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            refreshUI();
        };
    });
}

function renderGold(container, data) {
    if (!container) return;

    // دمج البيانات القادمة من الفايربيس مع القيم الاحتياطية لضمان اكتمال الشاشة حتى لو لم يتم إرسال كل العيارات
    const g21 = data["21k"] || fallbackGoldData["21k"];
    const g22 = data["22k"] || fallbackGoldData["22k"];
    const g24 = data["24k"] || fallbackGoldData["24k"];
    const g18 = data["18k"] || fallbackGoldData["18k"];
    const g14 = data["14k"] || fallbackGoldData["14k"];
    const g12 = data["12k"] || fallbackGoldData["12k"];

    const usd = data.usd || fallbackGoldData.usd;
    const usd_change = data.usd_change || fallbackGoldData.usd_change;
    const gold_pound = data.gold_pound || fallbackGoldData.gold_pound;
    const gold_pound_change = data.gold_pound_change || fallbackGoldData.gold_pound_change;
    const ounce = data.ounce || fallbackGoldData.ounce;
    const ounce_change = data.ounce_change || fallbackGoldData.ounce_change;

    container.innerHTML = `
        <div class="animate-fade-in">
            <div class="hero-card">
                <div class="hero-header">
                    <div class="hero-label">عيار 21 (الرئيسي)</div>
                    <div class="hero-icon" data-icon="trendUp"></div>
                </div>
                <div class="hero-body">
                    <div class="hero-change ${g21.negative ? 'negative' : 'positive'}">
                         <span class="change-text">${g21.change}</span>
                         <span class="arrow-up">${g21.negative ? '▼' : '▲'}</span>
                    </div>
                    <div class="hero-price-section">
                        <div class="huge-price">${isNaN(Number(g21.sell)) ? g21.sell : Number(g21.sell).toLocaleString()}</div>
                        <div class="curr-label">جنيه</div>
                    </div>
                </div>
                <div class="hero-chart">
                    <svg viewBox="0 0 100 40" preserveAspectRatio="none" width="100%" height="100%" style="display: block; overflow: visible;">
                        <path d="M0,35 Q25,30 50,20 T100,5 L100,40 L0,40 Z" fill="url(#heroGradHome)" />
                        <path d="M0,35 Q25,30 50,20 T100,5" fill="none" stroke="#FFB800" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <defs>
                            <linearGradient id="heroGradHome" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stop-color="rgba(255, 184, 0, 0.35)" />
                                <stop offset="100%" stop-color="transparent" />
                            </linearGradient>
                        </defs>
                    </svg>
                </div>
            </div>

            <div class="indicators-row">
                <div class="ind-card">
                    <div class="ind-title"><span class="ind-symbol">$</span> الدولار</div>
                    <div class="ind-value">${usd}</div>
                    <div class="ind-chg positive">${usd_change}</div>
                </div>
                <div class="ind-card">
                    <div class="ind-title">💰 الجنيه الذهب</div>
                    <div class="ind-value">${typeof gold_pound === 'number' ? gold_pound.toLocaleString() : gold_pound}</div>
                    <div class="ind-chg positive">${gold_pound_change}</div>
                </div>
                <div class="ind-card">
                    <div class="ind-title">🌐 الأونصة</div>
                    <div class="ind-value">${ounce}</div>
                    <div class="ind-chg positive">${ounce_change}</div>
                </div>
            </div>

            <div class="section-header">
                <span class="gold-coins-icon">💰</span>
                <h3>أسعار الذهب بالتفصيل</h3>
            </div>

            <div class="prices-grid">
                ${renderPriceBox('عيار 21', g21.sell, g21.change, true, g21.negative)}
                ${renderPriceBox('عيار 22', g22.sell, g22.change, false, g22.negative)}
                ${renderPriceBox('عيار 24', g24.sell, g24.change, false, g24.negative)}
                ${renderPriceBox('عيار 18', g18.sell, g18.change, false, g18.negative)}
                ${renderPriceBox('عيار 14', g14.sell, g14.change, false, g14.negative)}
                ${renderPriceBox('عيار 12', g12.sell, g12.change, false, g12.negative)}
            </div>
        </div>
    `;
    if(window.injectIcons) window.injectIcons(container);
}

function renderPriceBox(karat, price, change, active, neg = false) {
    const formattedPrice = isNaN(Number(price)) ? price : Number(price).toLocaleString();
    return `
        <div class="price-box ${active ? 'active' : ''}">
            <div class="box-label">${karat}</div>
            <div class="box-price">${formattedPrice}</div>
            <div class="box-curr">جنيه</div>
            <div class="box-chg ${neg ? 'negative' : 'positive'}">${change}</div>
        </div>
    `;
}

function renderSilver(container, data) {
    if (!container) return;
    const s999 = data["999"] || { sell: 55.50 };
    const ounce = data.ounce || 41.27;

    container.innerHTML = `
        <div class="animate-fade-in">
            <div class="hero-card" style="background: #121212; border: 1px solid #222; border-radius: 28px; padding: 20px; margin-bottom: 25px; position: relative; overflow: hidden;">
                <div class="hero-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; position: relative; z-index: 2;">
                    <div class="hero-label" style="color: #888; font-size: 14px; font-weight: 600;">أونصة الفضة العالمية</div>
                    <img src="img/silver-icon.png" alt="silver icon" style="width: 32px; height: 32px; object-fit: contain; border-radius: 6px;">
                </div>
                <div class="hero-body" style="display: flex; justify-content: space-between; align-items: center; margin-top: 5px; position: relative; z-index: 2;">
                    <div class="hero-change positive" style="color: #4caf50; font-size: 14px; font-weight: 600;">
                         <span class="change-text">+1.15%</span>
                         <span class="arrow-up">▲</span>
                    </div>
                    <div class="hero-price-section" style="display: flex; align-items: baseline; gap: 8px;">
                        <div class="huge-price" style="font-size: 58px; font-weight: 900; color: #ffffff; line-height: 1;">${ounce}</div>
                        <div class="curr-label" style="color: #888; font-size: 14px; font-weight: 700;">دولار</div>
                    </div>
                </div>
                <div class="hero-chart" style="position: absolute; bottom: 0; left: 0; width: 100%; height: 100px; pointer-events: none; z-index: 1; opacity: 0.7;">
                    <svg viewBox="0 0 100 40" preserveAspectRatio="none" width="100%" height="100%" style="display: block; overflow: visible;">
                        <path d="M0,38 Q20,32 40,15 T100,8 L100,40 L0,40 Z" fill="url(#heroGradSilver)" />
                        <path d="M0,38 Q20,32 40,15 T100,8" fill="none" stroke="#E5E5E5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <defs>
                            <linearGradient id="heroGradSilver" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stop-color="rgba(229, 229, 229, 0.3)" />
                                <stop offset="100%" stop-color="transparent" />
                            </linearGradient>
                        </defs>
                    </svg>
                </div>
            </div>

            <div class="section-header" style="display: flex; align-items: center; gap: 8px; margin-bottom: 15px;">
                <img src="img/silver-icon.png" alt="silver icon" style="width: 24px; height: 24px; object-fit: contain; border-radius: 4px;">
                <h3 style="margin: 0;">أسعار الفضة بالتفصيل</h3>
            </div>

            <div class="prices-grid">
                <div class="price-box active" style="border-color: #E5E5E5; background: rgba(255,255,255,0.02);">
                    <div class="box-label">عيار 999</div>
                    <div class="box-price">${s999.sell}</div>
                    <div class="box-curr">جنيه</div>
                    <div class="box-chg positive">+0.50</div>
                </div>
                <div class="price-box">
                    <div class="box-label">عيار 925</div>
                    <div class="box-price">${Math.round(s999.sell * 0.925)}</div>
                    <div class="box-curr">جنيه</div>
                    <div class="box-chg positive">+0.45</div>
                </div>
                <div class="price-box">
                    <div class="box-label">عيار 800</div>
                    <div class="box-price">${Math.round(s999.sell * 0.800)}</div>
                    <div class="box-curr">جنيه</div>
                    <div class="box-chg positive">+0.38</div>
                </div>
            </div>
        </div>
    `;
    if(window.injectIcons) window.injectIcons(container);
}

function renderEmpty(container) {
    if (container) container.innerHTML = `<div style="text-align:center; padding:100px; color:#666;">قريباً</div>`;
}

// تسكين الدالة في النطاق العالمي ليعتمد عليها محرك التاريخ والتنقل المطور
window.init_home = initHome;

// تشغيل الشاشة تلقائياً
initHome();
