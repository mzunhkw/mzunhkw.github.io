// تحويلات دائمة للصفحات المُزالة نهائيًا (src/data/retired-redirects.json).
// الموقع ثابت على GitHub Pages (لا يدعم 301 من الخادم)، فنكتب لكل رابط قديم صفحة تحويل فوري:
// meta refresh بزمن 0 (يعامله جوجل كتحويل دائم 301) + canonical للصفحة الجديدة + تحويل JS احتياطي.
// النتيجة: الروابط القديمة في جوجل والروابط الخارجية تنقل قوتها لأقرب صفحة قائمة بدل 404.
// يفشل البناء لو: الوجهة غير موجودة، أو الرابط القديم ما زال صفحة حقيقية، أو الرابط غير لاتيني.
// + (2026-12-09) تحويلات الأقسام المخفية (src/data/hidden-routes.json): صفحات القسم ومنتجاته ومقالاته
// والصفحات الثابتة المرتبطة به تتحول لأقرب صفحة ظاهرة ما دام القسم مخفيًا، وتعود صفحات حقيقية عند إظهاره.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://mazunhkw.com';
const OUT = 'out';
const retired = JSON.parse(readFileSync('src/data/retired-redirects.json', 'utf8'));
const hidden = JSON.parse(readFileSync('src/data/hidden-routes.json', 'utf8'));
const categories = JSON.parse(readFileSync('src/data/categories.json', 'utf8'));
const products = JSON.parse(readFileSync('src/data/products.json', 'utf8'));
const PATH_RE = /^\/([a-z0-9\-/]+\/)?$/;

const hiddenCats = new Set(categories.filter((c) => c.hidden === true).map((c) => c.slug));
const catTarget = (slug) => hidden.categoryTargets[slug] || '/';
// صفحات تُحذف من out/ قبل كتابة التحويل (صفحات ثابتة تُبنى دائمًا)
const removeFirst = new Set();
const generated = [];
for (const slug of hiddenCats) {
  generated.push({ from: `/category/${slug}/`, to: catTarget(slug) });
  for (const p of products) if (p.categorySlug === slug) generated.push({ from: `/products/${p.slug}/`, to: catTarget(slug) });
}
for (const [slug, cat] of Object.entries(hidden.articleTopics)) {
  if (hiddenCats.has(cat)) generated.push({ from: `/articles/${slug}/`, to: '/articles/' });
}
for (const r of hidden.routes) {
  if (r.whileHidden && !hiddenCats.has(r.whileHidden)) continue;
  generated.push({ from: r.path, to: r.to });
  removeFirst.add(r.path);
}
// صفحة بديلة تبنيها Next عند خلو القائمة (generateStaticParams يرجع none)
for (const dir of ['ready/none', 'category/none', 'products/none']) rmSync(join(OUT, dir), { recursive: true, force: true });

// وجهة التحويل نفسها قد تكون مخفية (مثل تحويل قديم إلى /category/bedrooms/): نتبع السلسلة لأول صفحة ظاهرة
const generatedMap = new Map(generated.map((r) => [r.from, r.to]));
const resolve = (to) => {
  const seen = new Set();
  while (generatedMap.has(to) && !seen.has(to)) { seen.add(to); to = generatedMap.get(to); }
  return to;
};
const rows = [
  ...retired.map((r) => ({ ...r, to: resolve(r.to) })),
  ...generated.map((r) => ({ ...r, to: resolve(r.to) })),
];
const fromSeen = new Set();
const errors = [];
const page = (p) => join(OUT, p, 'index.html');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

for (const { from, to } of rows) {
  if (fromSeen.has(from)) continue;
  fromSeen.add(from);
  if (!PATH_RE.test(from) || !PATH_RE.test(to) || from === '/') { errors.push(`مسار غير صالح: ${from} → ${to}`); continue; }
  if (removeFirst.has(from)) rmSync(join(OUT, from), { recursive: true, force: true });
  if (!existsSync(page(to))) { errors.push(`الوجهة غير موجودة بالموقع: ${to} (من ${from})`); continue; }
  if (existsSync(page(from))) { errors.push(`الرابط القديم ما زال صفحة حقيقية: ${from}`); continue; }
  const url = esc(SITE + to);
  mkdirSync(join(OUT, from), { recursive: true });
  writeFileSync(
    page(from),
    `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تم نقل الصفحة — مزونة</title>` +
      `<link rel="canonical" href="${url}"><meta http-equiv="refresh" content="0; url=${url}">` +
      `<script>location.replace(${JSON.stringify(SITE + to)})</script></head>` +
      `<body><p>تم نقل هذه الصفحة إلى <a href="${url}">${url}</a></p></body></html>`
  );
}

if (errors.length) {
  console.error('✖ تحويلات الصفحات المُزالة:\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`✓ تحويلات دائمة: ${retired.length} صفحة مُزالة + ${generated.length} صفحة مخفية`);
