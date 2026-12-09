import productsData from './products.json';
import categoriesData from './categories.json';
import retiredRedirects from './retired-redirects.json';
import hiddenRoutes from './hidden-routes.json';

// إخفاء مؤقت لأقسام كاملة من الموقع ومن جوجل.
// المصدر: الحقل hidden في categories.json — يُغيَّر من لوحة الإدارة (تبويب التصنيفات ← «إخفاء من الموقع» / «إظهار بالموقع»).
// القسم المخفي: لا تُبنى صفحته ولا صفحات منتجاته، ويخرج من القوائم والرئيسية والتذييل والروابط الداخلية
// وخريطة الموقع والعروض — فتختفي صفحاته من نتائج البحث مع الوقت. المنتجات نفسها تبقى محفوظة كما هي.
// (طلب المالك 2026-10-12: أخفى طاولات الطعام وأسرّة الأطفال والكونسول وطاولات القهوة لأنها تجلب زبائن غير جديين.)
export const HIDDEN_CATEGORY_SLUGS: string[] = (categoriesData as { slug: string; hidden?: boolean }[])
  .filter((c) => c.hidden === true)
  .map((c) => c.slug);

export const isHiddenCategory = (slug: string) => HIDDEN_CATEGORY_SLUGS.includes(slug);

// مقالات موضوعها بالكامل عن قسم معيّن: تُخفى معه وتعود معه تلقائيًا
// (مقالات أسرّة الأطفال وطاولات القهوة حُذفت نهائيًا 2026-11-04 — انظر retired-redirects.json)
// المصدر: articleTopics في hidden-routes.json (طلب المالك 2026-12-09: الموقع للستائر والكنب فقط)
const ARTICLE_TOPIC_CATEGORY: Record<string, string> = hiddenRoutes.articleTopics;
export const HIDDEN_ARTICLE_SLUGS: string[] = Object.entries(ARTICLE_TOPIC_CATEGORY)
  .filter(([, cat]) => isHiddenCategory(cat))
  .map(([slug]) => slug);

const hiddenProductSlugs = new Set(
  (productsData as { slug: string; categorySlug: string }[]).filter((p) => isHiddenCategory(p.categorySlug)).map((p) => p.slug)
);

export const isHiddenProductSlug = (slug?: string) => !!slug && hiddenProductSlugs.has(slug);

// صفحات أُزيلت نهائيًا (طلب المالك 2026-11-04: أسرّة الأطفال، طاولات القهوة والجانبية، الكراسي المنفردة).
// المصدر: retired-redirects.json — كل رابط قديم يُحوَّل تحويلًا دائمًا لأقرب صفحة قائمة
// (scripts/write-redirects.mjs بعد البناء) حتى لا تضيع قوته في جوجل ولا تظهر صفحات 404.
// أي رابط داخلي لصفحة مُزالة يُحذف تلقائيًا من القوائم والمقالات.
const RETIRED_PATHS = new Set((retiredRedirects as { from: string; to: string }[]).map((r) => r.from));

// صفحات ثابتة مخفية (طلب المالك 2026-12-09): صفحات المناطق «نجار …» وصفحات غرف النوم والقطع الجاهزة.
// المصدر: routes في hidden-routes.json — الصفحة المرتبطة بقسم (whileHidden) تعود تلقائيًا عند إظهار القسم.
// تُحذف من out/ بعد البناء ويُكتب مكانها تحويل لأقرب صفحة ظاهرة (scripts/write-redirects.mjs).
export const HIDDEN_ROUTE_PATHS = new Set(
  (hiddenRoutes.routes as { path: string; whileHidden?: string }[])
    .filter((r) => !r.whileHidden || isHiddenCategory(r.whileHidden))
    .map((r) => r.path)
);

// هل يشير الرابط الداخلي إلى صفحة مخفية أو مُزالة؟ (قسم أو منتج أو مقال)
export function isHiddenHref(href: string): boolean {
  const path = href.split(/[?#]/)[0];
  const withSlash = path.endsWith('/') ? path : path + '/';
  if (RETIRED_PATHS.has(withSlash) || HIDDEN_ROUTE_PATHS.has(withSlash)) return true;
  const m = href.match(/^\/(category|products|articles)\/([^/?#]+)\/?/);
  if (!m) return false;
  if (m[1] === 'category') return isHiddenCategory(m[2]);
  if (m[1] === 'products') return isHiddenProductSlug(m[2]);
  return HIDDEN_ARTICLE_SLUGS.includes(m[2]);
}
