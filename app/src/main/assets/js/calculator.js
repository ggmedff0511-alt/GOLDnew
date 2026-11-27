import API from './api.js';

/**
 * محرك الحاسبة الذكية - سهم الذهب (نسخة 15.5.0)
 * تحديث جراحي: توحيد عرض النتائج بدون كسور عشرية بناءً على طلب المستخدم
 */

const parseSafe = (val) => {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    let s = String(val).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
    const clean = s.replace(/[^\d.-]/g, '');
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
};

export const init_calculator = async function() {
    const container = document.querySelector('.calculator-container');
    if (!container) return;

    const modeTabs = container.querySelectorAll('.mode-tab');
    const tradeOptions = container.querySelectorAll('.trade-option');
    const typeSelector = container.querySelector('#type-selector');
    const weightInput = container.querySelector('#main-weight-input');
    const shortcutBtns = container.querySelectorAll('#weight-shortcuts button');
    const chargesSection = container.querySelector('#charges-section');
    const makingChargeInput = container.querySelector('#making-charge-input');
    const taxPercentInput = container.querySelector('#tax-percent-input');

    const resEgp = container.querySelector('#res-egp');
    const resUnitPrice = container.querySelector('#current-unit-price');
    const totalFeesDisplay = container.querySelector('#total-fees-display');
    const resultLabel = container.querySelector('#final-result-label');

    let currentMode = 'gold', currentTrade = 'buy', currentKarat = '21k', currentSilverKarat = '999';
    let goldData = null, silverData = null;

    const calculate = () => {
        if (!goldData || !resEgp || !weightInput) return;
        const weight = parseSafe(weightInput.value);
        const makingCharge = parseSafe(makingChargeInput?.value);
        const taxPercent = parseSafe(taxPercentInput?.value);
        let unitPrice = 0, totalFees = 0, finalValue = 0;

        const data = currentMode === 'gold' ? goldData[currentKarat] : (currentMode === 'silver' ? silverData[currentSilverKarat] : goldData["24k"]);
        if (data || currentMode === 'zakat') {
            unitPrice = currentTrade === 'buy' ? parseSafe(data?.sell) : parseSafe(data?.buy);
            if (currentMode === 'zakat') unitPrice = parseSafe(goldData["24k"]?.sell);

            if (currentTrade === 'buy' && currentMode !== 'zakat') {
                const base = weight * unitPrice, totalMaking = weight * makingCharge;
                totalFees = totalMaking + ((base + totalMaking) * (taxPercent / 100));
                finalValue = base + totalFees;
                if(resultLabel) resultLabel.innerText = 'إجمالي تكلفة الشراء';
            } else if (currentMode === 'zakat') {
                finalValue = (weight * unitPrice) * 0.025;
                if(resultLabel) resultLabel.innerText = 'مقدار الزكاة الواجبة (2.5%)';
            } else {
                finalValue = weight * unitPrice;
                if(resultLabel) resultLabel.innerText = 'المبلغ الصافي لك';
            }
        }

        // تعديل جراحي: تقريب النتيجة النهائية وإزالة الكسور العشرية
        resEgp.innerText = Math.round(finalValue).toLocaleString('ar-EG');
        if(resUnitPrice) resUnitPrice.innerText = `${Math.round(unitPrice).toLocaleString('ar-EG')} ج.م`;

        if (currentMode === 'zakat' && totalFeesDisplay) {
            totalFeesDisplay.innerText = weight >= 85 ? "بلغت النصاب الشرعي" : (weight > 0 ? "لم تبلغ النصاب (85ج)" : "0 ج.م");
            totalFeesDisplay.style.color = weight >= 85 ? "#32d74b" : (weight > 0 ? "#ff453a" : "");
        } else if (totalFeesDisplay) {
            totalFeesDisplay.innerText = `${Math.round(totalFees).toLocaleString('ar-EG')} ج.م`;
            totalFeesDisplay.style.color = "";
        }
    };

    const updateLiveInfo = () => {
        const icon = container.querySelector('#live-icon'), priceEl = container.querySelector('#live-price');
        const label = container.querySelector('#live-label');
        if (!priceEl) return;

        let displayPrice = 0;
        const karatName = currentMode === 'gold' ? currentKarat.replace('k', '') : (currentMode === 'zakat' ? '24' : currentSilverKarat);
        const typeName = currentMode === 'silver' ? 'فضة' : 'عيار';
        const tradeName = currentTrade === 'buy' ? 'شراء من المحل' : 'بيع للمحل';

        const data = currentMode === 'gold' || currentMode === 'zakat' ? goldData[currentMode === 'zakat' ? '24k' : currentKarat] : silverData[currentSilverKarat];

        if (data) {
            displayPrice = currentTrade === 'buy' ? parseSafe(data.sell) : parseSafe(data.buy);
            if (currentMode === 'zakat') displayPrice = parseSafe(data.sell);
            if(label) label.innerText = `${typeName} ${karatName} (${currentMode === 'zakat' ? 'حساب الزكاة' : tradeName})`;
            if(icon) icon.src = currentMode === 'silver' ? 'img/silver-icon.png' : 'img/logoo.png';
        }
        // تقريب السعر اللحظي في الحاسبة
        priceEl.innerText = Math.round(displayPrice).toLocaleString('ar-EG');
    };

    const updateTypeSelector = () => {
        if (!typeSelector) return;
        typeSelector.innerHTML = '';
        if (currentMode === 'zakat') {
            typeSelector.innerHTML = '<div style="padding:15px; color:#8E8E93; font-size:12px; text-align:center; width:100%; border:1px dashed #1c1c1e; border-radius:15px;">نصاب الزكاة يعادل قيمة 85 جرام من الذهب عيار 24</div>';
            return;
        }

        const items = currentMode === 'gold' ?
            [
                {id:'24k',label:'24',img:'img/logoo.png'},
                {id:'22k',label:'22',img:'img/logoo.png'},
                {id:'21k',label:'21',img:'img/logoo.png'},
                {id:'18k',label:'18',img:'img/logoo.png'},
                {id:'14k',label:'14',img:'img/logoo.png'},
                {id:'12k',label:'12',img:'img/logoo.png'}
            ] :
            [
                {id:'999',label:'999',img:'img/silver-icon.png'},
                {id:'925',label:'925',img:'img/silver-icon.png'},
                {id:'800',label:'800',img:'img/silver-icon.png'}
            ];

        items.forEach(item => {
            const activeId = currentMode === 'gold' ? currentKarat : currentSilverKarat;
            const div = document.createElement('div');
            div.className = `type-item ${activeId === item.id ? 'active' : ''}`;
            div.innerHTML = `<span>عيار ${item.label}</span><img src="${item.flag || item.img}">`;
            div.onclick = (e) => {
                e.stopPropagation();
                if (currentMode === 'gold') currentKarat = item.id; else currentSilverKarat = item.id;
                updateTypeSelector(); updateLiveInfo(); calculate();
            };
            typeSelector.appendChild(div);
        });
    };

    const loadData = async () => {
        try {
            goldData = await API.getGoldPrices();
            silverData = await API.getSilverPrices();
            updateLiveInfo(); updateTypeSelector(); calculate();
        } catch (e) { console.error("Calc Load Error:", e); }
    };

    modeTabs.forEach(tab => {
        tab.onclick = () => {
            modeTabs.forEach(t => t.classList.remove('active')); tab.classList.add('active');
            currentMode = tab.dataset.mode;
            const tradeSection = container.querySelector('#trade-type-section'), step1Label = container.querySelector('#step-1-label');
            if (currentMode === 'zakat') {
                if(tradeSection) tradeSection.style.display = 'none'; if(chargesSection) chargesSection.style.display = 'none';
                if(step1Label) step1Label.innerText = 'حساب الزكاة على عيار 24';
            } else {
                if(tradeSection) tradeSection.style.display = 'flex'; if(chargesSection) chargesSection.style.display = currentTrade === 'buy' ? 'block' : 'none';
                if(step1Label) step1Label.innerText = '1. اختر العيار أو النوع';
            }
            updateTypeSelector(); updateLiveInfo(); calculate();
        };
    });

    tradeOptions.forEach(opt => {
        opt.onclick = () => {
            tradeOptions.forEach(o => o.classList.remove('active')); opt.classList.add('active');
            currentTrade = opt.dataset.trade;
            if(chargesSection) chargesSection.style.display = currentTrade === 'buy' ? 'block' : 'none';
            updateLiveInfo(); calculate();
        };
    });

    shortcutBtns.forEach(btn => {
        btn.onclick = () => {
            shortcutBtns.forEach(b => b.classList.remove('active')); btn.classList.add('active');
            if(weightInput) { weightInput.value = btn.dataset.val; calculate(); }
        };
    });

    if(weightInput) weightInput.oninput = calculate;
    if(makingChargeInput) makingChargeInput.oninput = calculate;
    if(taxPercentInput) taxPercentInput.oninput = calculate;

    const btnClear = container.querySelector('#btn-clear');
    if (btnClear) {
        btnClear.onclick = () => {
            if(weightInput) weightInput.value = '1'; if(makingChargeInput) makingChargeInput.value = '0'; if(taxPercentInput) taxPercentInput.value = '0';
            shortcutBtns.forEach(b => b.classList.remove('active')); if(shortcutBtns[0]) shortcutBtns[0].classList.add('active');
            calculate();
        };
    }

    await loadData();
    window.addEventListener('firebase-refresh', loadData);
    if(window.injectIcons) window.injectIcons(container);
};

window.init_calculator = init_calculator;
init_calculator();
