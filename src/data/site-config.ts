// عدّل هذي القيم مباشرة عند الحاجة.
export const siteConfig = {
  // بدون شرطة مائلة بالنهاية. لازم يطابق ملف public/CNAME.
  siteUrl: 'https://mazunhkw.com',
  name: 'مزونة',
  nameEn: 'Mazona Curtains and Sofas',
  tagline: 'ستائر ويفي وكتان وتفصيل كنب — الكويت',
  about:
    'مزونة في الكويت: تفصيل ستائر ويفي وستائر كتان تركي، وتفصيل وتنجيد كنب وقنفات ومجالس ومساند. الاستفسار والطلب عبر واتساب.',
  // رقم واتساب بصيغة دولية بدون + أو مسافات، مثال: 96550000000
  whatsappNumber: '96565061072',
  // الرقم كما يظهر للزائر
  phoneDisplay: '65061072',
  address: 'الضجيج — مجمع علي عبدالوهاب، الكويت',
  hours: 'من 9 صباحًا حتى 11 مساءً',
  // إحداثيات المعرض (خط العرض والطول) — من رابط خرائط جوجل الخاص بالمعرض.
  geo: { lat: 29.262461, lng: 47.969698 } as { lat: number; lng: number } | null,
  // روابط حسابات التواصل الاجتماعي الخاصة بمزونة (إن وجدت) — تُستخدم في sameAs
  // بالـ Schema لتقوية الثقة المحلية وربط الهوية عبر المصادر. أضف فقط الحسابات
  // الفعلية والنشطة؛ لا تُضاف قائمة فارغة لبيانات Schema.
  socialLinks: ['https://www.instagram.com/mazunhkw', 'https://x.com/mazunhkw'] as string[],
  foundedYear: 2009,
  // فريق المنجرة (تأكيد المالك 2026-10-08): 4 نجارين و8 منجدين وخياطين — كل العمل داخل منجرتنا في الضجيج
  teamSize: 12,
  // عدد فواتير المنجرة المرقّمة منذ 2009 (تأكيد المالك 2026-10-08): أعمال بسيطة ومشاريع كبيرة
  projectsText: 'أكثر من 112 ألف عمل',
  // عناوين ووصف محركات البحث للصفحة الرئيسية
  // «نجار الكويت» ~1,900 بحث/شهر و«منجرة» ~1,000 (OpenSEO، أكتوبر 2026) — العبارة الدقيقة أولًا
  // (2026-11-23) التركيز: غرف نوم 880، كنب 480، طاولة/طاولات طعام 1,600 لكل منهما — والوجار يبقى في الوصف
  // (2026-12-09) طلب المالك: الموقع للستائر الويفي والكتان والكنب فقط
  seoTitle: 'ستائر ويفي وكتان وتفصيل كنب في الكويت',
  seoDescription:
    'مزونة في الكويت: تفصيل ستائر ويفي من 12 د.ك للمتر الطولي، وستائر كتان تركي، وتفصيل وتنجيد كنب وقنفات ومجالس. المندوب يزورك بالعينات. استفسر عبر واتساب.',
  projectsCount: '+112,000',
};

// الرسالة العامة (الزر العائم وكل رابط واتساب بلا قسم): تعرّف المالك أن المراسل جاء من موقع منجرة مزونة
export const whatsappGeneralMessage = 'مرحبا اريد الاستفسار من موقع مزونة للستائر والكنب';

export function whatsappGeneralLink() {
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(whatsappGeneralMessage)}`;
}

// رسالة واتساب موحّدة لصفحات الأقسام والمنتجات: «مرحبا اريد الاستفسار عن منتجات منجرة مزونة - القسم - الرابط»
// بلا قسم ولا رابط تُستخدم الرسالة العامة.
export function whatsappMessage(label?: string, url?: string) {
  if (!label && !url) return whatsappGeneralMessage;
  return ['مرحبا اريد الاستفسار من موقع مزونة للستائر والكنب', label, url].filter(Boolean).join(' - ');
}

export function whatsappLink(label?: string, path?: string) {
  const url = path ? siteConfig.siteUrl.replace(/\/$/, '') + path : undefined;
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(whatsappMessage(label, url))}`;
}

// توافق مع الاستخدامات القديمة
export function whatsappLinkForProduct(label: string, path?: string) {
  return whatsappLink(label, path);
}

// مدة التنفيذ والتوصيل (تأكيد المالك 2026-10-03): غرف النوم 15–25 يوماً، وبقية الأقسام 7–12.
// تُعرض في صفحة المنتج وتُرسل لجوجل في shippingDetails.deliveryTime (التجهيز + يوم توصيل = المجموع نفسه).
// القطع الجاهزة (تأكيد المالك 2026-11-27): التوصيل خلال يومين من الطلب (تجهيز يوم + توصيل يوم).
export const READY_DELIVERY_DAYS = 2;

export function deliveryDays(categorySlug: string) {
  if (categorySlug === 'bedrooms') return { min: 15, max: 25 };
  return { min: 7, max: 12 };
}
