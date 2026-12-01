// ==========================================================================
// 1. إعدادات الاتصال بـ Supabase
// ==========================================================================
const SUPABASE_URL = 'https://sdybcaiymndxbjorzqas.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_oM6Mp4M28K-X0JrF0Q77AQ_ptR3Oo34';

let supabaseClient = null;
try {
    if (typeof supabase !== 'undefined' && supabase.createClient) {
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
} catch (e) {
    console.warn('تعذر تهيئة Supabase:', e);
}

// بيانات افتراضية في حال انقطاع الاتصال أو بطء الشبكة
const DEFAULT_INFO = {
    bio_text: 'أهلاً بكم في محل أبو عدنان للأزياء النسائية',
    whatsapp: '967778325832',
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com'
};

const DEFAULT_BRANCHES = [
    { branch_name: 'الفرع الرئيسي', location_details: 'شارع الستين الغربي' },
    { branch_name: 'الفرع الثاني', location_details: 'مركز سما مول - الدور الثاني' },
    { branch_name: 'الفرع الثالث', location_details: 'حدة - سوق الحمراء - جوار الكميم - الياسمين' }
];

let currentStoreInfo = { ...DEFAULT_INFO };

// ==========================================================================
// 2. جلب وتحديث البيانات العامة
// ==========================================================================
function applySiteInfo(info) {
    currentStoreInfo = {
        bio_text: info.bio_text || DEFAULT_INFO.bio_text,
        whatsapp: info.whatsapp || DEFAULT_INFO.whatsapp,
        instagram: info.instagram || DEFAULT_INFO.instagram,
        facebook: info.facebook || DEFAULT_INFO.facebook
    };

    const bioElement = document.getElementById('bio-text');
    const phoneLink = document.getElementById('phone-link');
    const waLink = document.getElementById('whatsapp-link');
    const instaLink = document.getElementById('instagram-link');
    const fbLink = document.getElementById('facebook-link');

    if (bioElement) bioElement.innerText = currentStoreInfo.bio_text;

    const cleanDigits = currentStoreInfo.whatsapp.replace(/[^0-9]/g, '');
    const waHref = currentStoreInfo.whatsapp.startsWith('http')
        ? currentStoreInfo.whatsapp
        : `https://wa.me/${cleanDigits}`;

    if (waLink) waLink.href = waHref;
    if (phoneLink && cleanDigits) phoneLink.href = `tel:+${cleanDigits}`;
    if (instaLink) instaLink.href = currentStoreInfo.instagram;
    if (fbLink) fbLink.href = currentStoreInfo.facebook;
}

async function fetchSiteInfo() {
    try {
        if (!supabaseClient) throw new Error('عميل Supabase غير متاح');

        const { data, error } = await supabaseClient
            .from('site_info')
            .select('*')
            .single();

        if (error) throw error;

        if (data) {
            applySiteInfo(data);
            return;
        }
    } catch (err) {
        console.warn('استخدام البيانات الافتراضية:', err.message);
    }

    applySiteInfo(DEFAULT_INFO);
}

// ==========================================================================
// 3. جلب وتحديث الفروع
// ==========================================================================
async function fetchBranches() {
    const branchesList = document.getElementById('branches-list');
    if (!branchesList) return;

    try {
        if (!supabaseClient) throw new Error('عميل Supabase غير متاح');

        const { data, error } = await supabaseClient
            .from('branches')
            .select('*')
            .order('id', { ascending: true });

        if (error) throw error;

        if (data && data.length > 0) {
            renderBranches(data);
            return;
        }
    } catch (err) {
        console.warn('استخدام فروع احتياطية:', err.message);
    }

    renderBranches(DEFAULT_BRANCHES);
}

function renderBranches(branches) {
    const branchesList = document.getElementById('branches-list');
    if (!branchesList) return;
    branchesList.innerHTML = '';

    const countEl = document.getElementById('branches-count');
    if (countEl && branches && branches.length > 0) {
        countEl.innerText = `${branches.length} فروع`;
    }

    branches.forEach(branch => {
        const li = document.createElement('li');
        li.className = 'branch-row';
        li.innerHTML = `
            <span class="branch-name">${escapeHtml(branch.branch_name)}</span>
            <span class="branch-location">${escapeHtml(branch.location_details)}</span>
        `;
        branchesList.appendChild(li);
    });
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.innerText = text;
    return div.innerHTML;
}

// ==========================================================================
// 4. حفظ جهة الاتصال (إنشاء ملف vCard للهاتف)
// ==========================================================================
function saveStoreContact() {
    const digits = (currentStoreInfo.whatsapp || DEFAULT_INFO.whatsapp).replace(/[^0-9]/g, '');
    const phoneFormatted = digits ? `+${digits}` : '+967778325832';
    const pageUrl = window.location.href;

    const vcardLines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'FN:محل أبو عدنان للملابس النسائية',
        'ORG:محل أبو عدنان',
        `TEL;TYPE=CELL,VOICE:${phoneFormatted}`,
        `URL:${pageUrl}`,
        'NOTE:أرقى أزياء وموضة الملبوسات النسائية - توجد خدمة توصيل',
        'END:VCARD'
    ].join('\r\n');

    const blob = new Blob([vcardLines], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Abu-Adnan-Store.vcf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast('تم تحميل بطاقة جهة الاتصال بنجاح!');
}

// ==========================================================================
// 5. ميزة مشاركة رابط الموقع
// ==========================================================================
function handleShare() {
    const shareData = {
        title: 'محل أبو عدنان للملابس النسائية',
        text: 'تفضل بزيارة صفحة وطرق التواصل الخاصة بمحل أبو عدنان للملابس النسائية:',
        url: window.location.href
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        navigator.share(shareData).catch((err) => {
            if (err.name !== 'AbortError') copyCurrentUrl();
        });
    } else {
        copyCurrentUrl();
    }
}

function copyCurrentUrl() {
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(window.location.href)
            .then(() => showToast('تم نسخ رابط المحل بنجاح!'))
            .catch(() => fallbackCopy());
    } else {
        fallbackCopy();
    }
}

function fallbackCopy() {
    try {
        const tempInput = document.createElement('input');
        tempInput.value = window.location.href;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
        showToast('تم نسخ رابط المحل بنجاح!');
    } catch (e) {
        alert('يمكنك نسخ هذا الرابط: ' + window.location.href);
    }
}

let toastTimer = null;
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-message');
    if (!toast) return;

    if (toastMsg && message) toastMsg.innerText = message;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2800);
}

// ==========================================================================
// 6. فحص وتحديث حالة المتجر التفاعلية (مفتوح حالياً / مغلق حالياً)
// ==========================================================================
function checkStoreStatus() {
    try {
        const now = new Date();
        const formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Aden',
            hour12: false,
            weekday: 'short',
            hour: 'numeric',
            minute: 'numeric'
        });

        const parts = formatter.formatToParts(now);
        let weekday = '';
        let hour = 0;
        let minute = 0;

        for (const part of parts) {
            if (part.type === 'weekday') weekday = part.value;
            if (part.type === 'hour') hour = parseInt(part.value, 10);
            if (part.type === 'minute') minute = parseInt(part.value, 10);
        }

        const totalMinutes = hour * 60 + minute;
        const isFriday = (weekday === 'Fri');

        // السبت – الخميس: 10:00 صباحاً حتى 10:00 ليلاً (22:00)
        // يوم الجمعة: 4:00 عصراً (16:00) حتى 10:00 ليلاً (22:00)
        const isOpen = isFriday
            ? (totalMinutes >= 16 * 60 && totalMinutes < 22 * 60)
            : (totalMinutes >= 10 * 60 && totalMinutes < 22 * 60);

        return { isOpen, isFriday };
    } catch (e) {
        const localNow = new Date();
        const isFriday = (localNow.getDay() === 5);
        const hour = localNow.getHours();
        const isOpen = isFriday ? (hour >= 16 && hour < 22) : (hour >= 10 && hour < 22);
        return { isOpen, isFriday };
    }
}

function updateStoreStatusUI() {
    const { isOpen, isFriday } = checkStoreStatus();

    const statusBadges = document.querySelectorAll('.store-status-indicator');
    statusBadges.forEach(badge => {
        const textSpan = badge.querySelector('.status-text');
        if (isOpen) {
            badge.classList.remove('status-closed');
            badge.classList.add('status-open');
            if (textSpan) textSpan.innerText = 'مفتوح حالياً';
        } else {
            badge.classList.remove('status-open');
            badge.classList.add('status-closed');
            if (textSpan) textSpan.innerText = 'مغلق حالياً';
        }
    });

    const noteEl = document.getElementById('hours-live-note');
    if (noteEl) {
        if (isOpen) {
            noteEl.innerText = 'نستقبلكم الآن في الفروع';
            noteEl.style.color = '#15803d';
        } else {
            noteEl.innerText = 'خارج أوقات الدوام';
            noteEl.style.color = '#b91c1c';
        }
    }

    const friRow = document.getElementById('friday-row');
    const satThuRow = document.getElementById('saturday-thursday-row');
    if (isFriday) {
        if (friRow) friRow.classList.add('active-today');
        if (satThuRow) satThuRow.classList.remove('active-today');
    } else {
        if (satThuRow) satThuRow.classList.add('active-today');
        if (friRow) friRow.classList.remove('active-today');
    }
}

// ==========================================================================
// 7. التشغيل عند التحميل
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    fetchSiteInfo();
    fetchBranches();
    updateStoreStatusUI();

    setInterval(updateStoreStatusUI, 30000);

    const saveContactBtn = document.getElementById('save-contact-btn');
    if (saveContactBtn) saveContactBtn.addEventListener('click', saveStoreContact);

    const shareBtn = document.getElementById('share-btn');
    if (shareBtn) shareBtn.addEventListener('click', handleShare);

    const topShareBtn = document.getElementById('top-share-btn');
    if (topShareBtn) topShareBtn.addEventListener('click', handleShare);
});
