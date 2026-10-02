import API from './api.js';

/**
 * محرك الحاسبة الذكية - Smart Gold Calculator
 * تم إصلاحه ليعمل بشكل مستقر مع الواجهة
 */
export const init = async function() {
    const modeTabs = document.querySelectorAll('.mode-tab');
    const tradeOptions = document.querySelectorAll('.trade-option');
    const typeSelector = document.getElementById('type-selector');
    const weightInput = document.getElementById('main-weight-input');
    const shortcutBtns = document.querySelectorAll('#weight-shortcuts button');

    const chargesSection = document.getElementById('charges-section');
    const makingChargeInput = document.getElementById('making-charge-input');
    const taxPercentInput = document.getElementById('tax-percent-input');

    const resEgp = document.getElementById('res-egp');
    const resUnitPrice = document.getElementById('current-unit-price');
    const totalFeesDisplay = document.getElementById('total-fees-display');
    const resultLabel = document.getElementById('final-result-label');

    let currentMode = 'gold';
    let currentTrade = 'buy';
    let currentKarat = '21k';
    let currentSilverKarat = '999';

    let goldData = null;
    let silverData = null;

    const loadData = async () => {
        try {
            goldData = await API.getGoldPrices();
            silverData = await API.getSilverPrices();
            updateLiveInfo();
            calculate();
        } catch (e) {
            console.error("Error loading prices:", e);
        }
    };

    window.addEventListener('firebase-refresh', loadData);

    const updateTypeSelector = () => {
        if (!typeSelector) return;
        typeSelector.innerHTML = '';
        if (currentMode === 'gold') {
            const karats = [
                { id: '24k', label: 'عيار 24' },
                { id: '22k', label: 'عيار 22' },
                { id: '21k', label: 'عيار 21' },
                { id: '18k', label: 'عيار 18' }
            ];
            karats.forEach(k => {
                const div = document.createElement('div');
                div.className = `type-item ${currentKarat === k.id ? 'active' : ''}`;
                div.innerHTML = `<span>${k.label}</span><img src="img/logoo.png">`;
                div.onclick = () => {
                    currentKarat = k.id;
                    updateTypeSelector();
                    calculate();
                };
                typeSelector.appendChild(div);
            });
        } else if (currentMode === 'silver') {
            const types = [
                { id: '999', label: 'عيار 999' },
                { id: '925', label: 'عيار 925' },
                { id: '800', label: 'عيار 800' }
            ];
            types.forEach(t => {
                const div = document.createElement('div');
                div.className = `type-item ${currentSilverKarat === t.id ? 'active' : ''}`;
                div.innerHTML = `<span>${t.label}</span><img src="img/silver-icon.png">`;
                div.onclick = () => {
                    currentSilverKarat = t.id;
                    updateTypeSelector();
                    calculate();
                };
                typeSelector.appendChild(div);
            });
        }
    };

    const updateLiveInfo = () => {
        const icon = document.getElementById('live-icon');
        const label = document.getElementById('live-label');
        const price = document.getElementById('live-price');
        if (!price || !goldData) return;

        if (currentMode === 'gold' || currentMode === 'zakat') {
            if(icon) icon.src = 'img/logoo.png';
            if(label) label.innerText = 'سعر عيار 21 اللحظي';
            price.innerText = goldData["21k"] ? goldData["21k"].sell.toLocaleString() : "0";
        } else if (silverData) {
            if(icon) icon.src = 'img/silver-icon.png';
            if(label) label.innerText = 'سعر الفضة 999 (جرام)';
            price.innerText = silverData["999"] ? silverData["999"].sell.toLocaleString() : "0";
        }
    };

    const calculate = () => {
        if (!goldData || !resEgp) return;

        const weight = parseFloat(weightInput.value) || 0;
        const makingCharge = parseFloat(makingChargeInput.value) || 0;
        const taxPercent = parseFloat(taxPercentInput.value) || 0;

        let unitPrice = 0;
        let totalFees = 0;
        let finalEgp = 0;

        if (currentMode === 'gold' && goldData[currentKarat]) {
            unitPrice = goldData[currentKarat].sell;
            if (currentTrade === 'buy') {
                const baseValue = weight * unitPrice;
                const totalMaking = weight * makingCharge;
                totalFees = totalMaking + ((baseValue + totalMaking) * (taxPercent / 100));
                finalEgp = baseValue + totalFees;
                if(resultLabel) resultLabel.innerText = 'إجمالي تكلفة الشراء';
            } else {
                finalEgp = weight * unitPrice;
                totalFees = 0;
                if(resultLabel) resultLabel.innerText = 'القيمة عند البيع';
            }
        } else if (currentMode === 'silver' && silverData && silverData[currentSilverKarat]) {
            unitPrice = silverData[currentSilverKarat].sell;
            if (currentTrade === 'buy') {
                const baseValue = weight * unitPrice;
                const totalMaking = weight * makingCharge;
                totalFees = totalMaking + ((baseValue + totalMaking) * (taxPercent / 100));
                finalEgp = baseValue + totalFees;
            } else {
                finalEgp = weight * unitPrice;
                totalFees = 0;
            }
        } else if (currentMode === 'zakat' && goldData["24k"]) {
            unitPrice = goldData["24k"].sell;
            finalEgp = (weight * unitPrice) * 0.025;
            totalFees = 0;
            if(resultLabel) resultLabel.innerText = 'مقدار الزكاة الواجبة';
        }

        resEgp.innerText = finalEgp.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if(resUnitPrice) resUnitPrice.innerText = `${unitPrice.toLocaleString()} ج.م`;
        if(totalFeesDisplay) totalFeesDisplay.innerText = `${totalFees.toLocaleString(undefined, { maximumFractionDigits: 0 })} ج.م`;
    };

    modeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            modeTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentMode = tab.dataset.mode;

            const tradeSection = document.getElementById('trade-type-section');
            if (currentMode === 'zakat') {
                if(tradeSection) tradeSection.style.display = 'none';
                if(chargesSection) chargesSection.style.display = 'none';
            } else {
                if(tradeSection) tradeSection.style.display = 'block';
                if(chargesSection) chargesSection.style.display = currentTrade === 'buy' ? 'block' : 'none';
            }

            updateTypeSelector();
            updateLiveInfo();
            calculate();
        });
    });

    tradeOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            tradeOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            currentTrade = opt.dataset.trade;
            if(chargesSection) chargesSection.style.display = currentTrade === 'buy' ? 'block' : 'none';
            calculate();
        });
    });

    shortcutBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            shortcutBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            weightInput.value = btn.dataset.val;
            calculate();
        });
    });

    [weightInput, makingChargeInput, taxPercentInput].forEach(input => {
        if(input) input.addEventListener('input', calculate);
    });

    const btnCalc = document.getElementById('btn-calculate');
    if(btnCalc) btnCalc.onclick = calculate;

    const btnClear = document.getElementById('btn-clear');
    if(btnClear) btnClear.onclick = () => {
        weightInput.value = '1';
        makingChargeInput.value = '0';
        taxPercentInput.value = '0';
        calculate();
    };

    await loadData();
    updateTypeSelector();
};

init();
