/**
 * قاعدة بيانات العملات الديناميكية - سهم الذهب
 * التصنيفات: major, arabic, foreign, asia, europe, africa, crypto
 */
export const currencyDb = [
    // عملات رئيسية وأجنبية
    { code: 'USD', name: 'دولار أمريكي', nameEn: 'US Dollar', symbol: '$', country: 'الولايات المتحدة', flag: 'https://flagcdn.com/w80/us.png', cat: ['major', 'foreign'] },
    { code: 'EUR', name: 'يورو', nameEn: 'Euro', symbol: '€', country: 'الاتحاد الأوروبي', flag: 'https://flagcdn.com/w80/eu.png', cat: ['major', 'europe'] },
    { code: 'GBP', name: 'جنيه إسترليني', nameEn: 'British Pound', symbol: '£', country: 'المملكة المتحدة', flag: 'https://flagcdn.com/w80/gb.png', cat: ['major', 'europe'] },

    // عملات عربية
    { code: 'SAR', name: 'ريال سعودي', nameEn: 'Saudi Riyal', symbol: 'ر.س', country: 'السعودية', flag: 'https://flagcdn.com/w80/sa.png', cat: ['arabic', 'major'] },
    { code: 'AED', name: 'درهم إماراتي', nameEn: 'UAE Dirham', symbol: 'د.إ', country: 'الإمارات', flag: 'https://flagcdn.com/w80/ae.png', cat: ['arabic', 'major'] },
    { code: 'KWD', name: 'دينار كويتي', nameEn: 'Kuwaiti Dinar', symbol: 'د.ك', country: 'الكويت', flag: 'https://flagcdn.com/w80/kw.png', cat: ['arabic', 'major'] },
    { code: 'QAR', name: 'ريال قطري', nameEn: 'Qatari Riyal', symbol: 'ر.ق', country: 'قطر', flag: 'https://flagcdn.com/w80/qa.png', cat: ['arabic'] },
    { code: 'JOD', name: 'دينار أردني', nameEn: 'Jordanian Dinar', symbol: 'د.أ', country: 'الأردن', flag: 'https://flagcdn.com/w80/jo.png', cat: ['arabic'] },
    { code: 'BHD', name: 'دينار بحريني', nameEn: 'Bahraini Dinar', symbol: 'د.ب', country: 'البحرين', flag: 'https://flagcdn.com/w80/bh.png', cat: ['arabic'] },
    { code: 'OMR', name: 'ريال عماني', nameEn: 'Omani Rial', symbol: 'ر.ع', country: 'عمان', flag: 'https://flagcdn.com/w80/om.png', cat: ['arabic'] },

    // عملات آسيوية وأجنبية أخرى
    { code: 'JPY', name: 'ين ياباني', nameEn: 'Japanese Yen', symbol: '¥', country: 'اليابان', flag: 'https://flagcdn.com/w80/jp.png', cat: ['foreign', 'asia'] },
    { code: 'CNY', name: 'يوان صيني', nameEn: 'Chinese Yuan', symbol: '¥', country: 'الصين', flag: 'https://flagcdn.com/w80/cn.png', cat: ['foreign', 'asia'] },
    { code: 'TRY', name: 'ليرة تركية', nameEn: 'Turkish Lira', symbol: '₺', country: 'تركيا', flag: 'https://flagcdn.com/w80/tr.png', cat: ['foreign', 'asia'] },
    { code: 'INR', name: 'روبية هندية', nameEn: 'Indian Rupee', symbol: '₹', country: 'الهند', flag: 'https://flagcdn.com/w80/in.png', cat: ['foreign', 'asia'] },

    // عملات أفريقية
    { code: 'ZAR', name: 'راند جنوب أفريقيا', nameEn: 'South African Rand', symbol: 'R', country: 'جنوب أفريقيا', flag: 'https://flagcdn.com/w80/za.png', cat: ['africa'] },
    { code: 'NGN', name: 'نايرا نيجيرية', nameEn: 'Nigerian Naira', symbol: '₦', country: 'نيجيريا', flag: 'https://flagcdn.com/w80/ng.png', cat: ['africa'] },

    // عملات رقمية
    { code: 'BTC', name: 'بيتكوين', nameEn: 'Bitcoin', symbol: '₿', country: 'عملة رقمية', flag: 'https://cdn-icons-png.flaticon.com/512/5968/5968260.png', cat: ['crypto'] },
    { code: 'ETH', name: 'إيثيريوم', nameEn: 'Ethereum', symbol: 'Ξ', country: 'عملة رقمية', flag: 'https://cdn-icons-png.flaticon.com/512/7016/7016523.png', cat: ['crypto'] },
    { code: 'USDT', name: 'تيذر', nameEn: 'Tether', symbol: '₮', country: 'عملة رقمية', flag: 'https://cdn-icons-png.flaticon.com/512/825/825508.png', cat: ['crypto'] }
];
