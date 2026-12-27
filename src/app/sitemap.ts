import type { MetadataRoute } from 'next';
import { execSync } from 'node:child_process';
import { visibleProducts } from '@/data/products';
import { categories } from '@/data/categories';
import { services } from '@/data/services';
import { areaPages } from '@/data/area-pages';
import { articles } from '@/data/articles';
import { siteConfig } from '@/data/site-config';
import { readyGroupsWithItems, readyGroupHref } from '@/data/ready-groups';
import { isHiddenHref } from '@/data/hidden-sections';

// مطلوب مع output: 'export' (تصدير ساكن)
export const dynamic = 'force-static';

// تاريخ وقت البناء — يُستخدم فقط كـ fallback أخير لو ما فيه تاريخ حقيقي
// (مثلاً منتج قديم ما انحفظ بعد من لوحة الإدارة الجديدة، أو بيئة بدون Git).
const buildDate = new Date();

/**
 * تاريخ آخر Commit فعلي عدّل على ملف معيّن (نسبةً لجذر المستودع).
 * يُستخدم لصفحات المحتوى الثابت (الرئيسية، /products/، /about/، صفحات
 * الخدمات) لأنها ما فيها حقل updatedAt بالبيانات — مصدر الحقيقة الوحيد
 * لتاريخ تعديلها هو تاريخ آخر تعديل على ملف الكود نفسه بـ Git.
 * يتطلب سجل Git كامل (fetch-depth: 0 بخطوة actions/checkout)، وإلا يرجع
 * buildDate كـ fallback بدل ما يفشل البناء.
 */
function gitLastModified(relativePath: string): Date {
  try {
    const iso = execSync(`git log -1 --format=%cI -- "${relativePath}"`, {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    return iso ? new Date(iso) : buildDate;
  } catch {
    return buildDate;
  }
}

// أحدث تاريخ من عدة مصادر — الصفحة تتغير فعليًا عند تعديل أي ملف أو منتج يظهر فيها
const latest = (...dates: (Date | undefined)[]) =>
  new Date(Math.max(...dates.filter((d): d is Date => !!d && !isNaN(+d)).map((d) => +d)));
const newestProduct = (list: typeof visibleProducts) =>
  list.reduce<Date | undefined>((acc, p) => {
    const d = p.updatedAt ? new Date(p.updatedAt) : undefined;
    return d && (!acc || d > acc) ? d : acc;
  }, undefined);

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.siteUrl.replace(/\/$/, '');
  const allNewest = newestProduct(visibleProducts);

  const staticUrls: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: latest(gitLastModified('src/app/page.tsx'), gitLastModified('src/data/site-config.ts'), gitLastModified('src/data/offers.json'), allNewest), changeFrequency: 'weekly', priority: 1 },
    {
      url: `${base}/products/`,
      lastModified: latest(gitLastModified('src/app/products/page.tsx'), allNewest),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${base}/about/`,
      lastModified: gitLastModified('src/app/about/page.tsx'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  staticUrls.push({
    url: `${base}/prices/`,
    lastModified: latest(gitLastModified('src/app/prices/page.tsx'), gitLastModified('src/data/prices.ts'), gitLastModified('src/data/services.ts')),
    changeFrequency: 'monthly',
    priority: 0.9,
  });
  staticUrls.push({
    url: `${base}/warranty/`,
    lastModified: gitLastModified('src/app/warranty/page.tsx'),
    changeFrequency: 'yearly',
    priority: 0.4,
  });

  // الأقسام الفارغة (بلا منتجات ظاهرة) غير مفهرسة — انظر category/[slug]/page.tsx
  const categoryUrls: MetadataRoute.Sitemap = categories
    .filter((c) => visibleProducts.some((p) => p.categorySlug === c.slug))
    .map((c) => ({
    url: `${base}/category/${c.slug}/`,
    // تاريخ حقيقي من لوحة الإدارة إذا موجود (تصنيفات معدَّلة بعد هذا التحديث)،
    // وإلا آخر تعديل فعلي على ملف بيانات التصنيفات كامل عبر Git.
    lastModified: latest(
      c.updatedAt ? new Date(c.updatedAt) : gitLastModified('src/data/categories.json'),
      gitLastModified('src/data/category-seo.ts'),
      gitLastModified('src/data/articles.ts'),
      newestProduct(visibleProducts.filter((p) => p.categorySlug === c.slug))
    ),
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  // صفحات أنواع القطع الجاهزة /ready/<slug>/
  const readyTypeUrls: MetadataRoute.Sitemap = readyGroupsWithItems.map((g) => ({
    url: `${base}${readyGroupHref(g.slug)}`,
    lastModified: latest(gitLastModified('src/data/ready-groups.ts'), newestProduct(g.items)),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const productUrls: MetadataRoute.Sitemap = visibleProducts.map((p) => ({
    url: `${base}/products/${p.slug}/`,
    // تاريخ حقيقي لكل منتج على حدة (يُختم تلقائيًا من admin.js عند كل
    // حفظ/نشر/إخفاء). المنتجات القديمة اللي ما انحفظت بعد التحديث تاخذ
    // fallback مؤقت لحد أول تعديل عليها من اللوحة.
    // النشر المجدول: المنتج يُجهَّز قبل موعده، فتاريخه في الخريطة = الأحدث بين آخر حفظ ويوم ظهوره
    lastModified:
      p.publishDate && (!p.updatedAt || `${p.publishDate}T06:00:00+03:00` > p.updatedAt)
        ? new Date(`${p.publishDate.slice(0, 10)}T06:00:00+03:00`)
        : p.updatedAt
          ? new Date(p.updatedAt)
          : gitLastModified('src/data/products.json'),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  const serviceUrls: MetadataRoute.Sitemap = services.map((s) => ({
    url: `${base}${s.path}`,
    // صفحات الخدمات مكتوبة يدويًا بالكود (src/data/services.ts) — تاريخ
    // تعديل الملف كامل عبر Git هو أدق مصدر متاح حاليًا لكل الخدمات مجتمعة.
    lastModified: latest(gitLastModified('src/data/services.ts'), gitLastModified('src/components/ServiceLandingPage.tsx'), gitLastModified('src/data/articles.ts')),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const areaUrls: MetadataRoute.Sitemap = areaPages.map((a) => ({
    url: `${base}${a.path}`,
    lastModified: latest(
      gitLastModified('src/data/area-pages.ts'),
      gitLastModified('src/components/AreaLandingPage.tsx'),
      newestProduct(visibleProducts.filter((p) => [...a.districts, ...(a.regionAliases || [])].some((d) => (p.region || '').includes(d))))
    ),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  // صفحة تفصيل الكبتات — تعرض كبتات قسم غرف النوم، فتتغير مع الملف أو مع أي كبت يُعدَّل
  const wardrobeUrls: MetadataRoute.Sitemap = [
    {
      url: `${base}/tafseel-kabatat-kuwait/`,
      lastModified: latest(
        gitLastModified('src/app/tafseel-kabatat-kuwait/page.tsx'),
        newestProduct(visibleProducts.filter((p) => p.categorySlug === 'bedrooms' && /كبت|غرفة ملابس/.test(p.title)))
      ),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // صفحة الكنب الأمريكي — تعرض أعمال قسم الكنب
    {
      url: `${base}/kanab-amriki-kuwait/`,
      lastModified: latest(
        gitLastModified('src/app/kanab-amriki-kuwait/page.tsx'),
        newestProduct(visibleProducts.filter((p) => p.categorySlug === 'sofas'))
      ),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // صفحة أثاث الضجيج — تعرض أعمالًا من الأقسام الظاهرة
    {
      url: `${base}/athath-dajeej/`,
      lastModified: latest(gitLastModified('src/app/athath-dajeej/page.tsx'), newestProduct(visibleProducts)),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // صفحة كنب الزاوية — تعرض أعمال قسم الكنب (طلب المالك 2026-10-26)
    {
      url: `${base}/kanab-zawiya-kuwait/`,
      lastModified: latest(
        gitLastModified('src/app/kanab-zawiya-kuwait/page.tsx'),
        newestProduct(visibleProducts.filter((p) => p.categorySlug === 'sofas'))
      ),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // صفحة غرف نوم العرسان — تعرض غرف النوم الكاملة (طلب المالك 2026-10-26)
    {
      url: `${base}/ghuraf-nawm-arsan-kuwait/`,
      lastModified: latest(
        gitLastModified('src/app/ghuraf-nawm-arsan-kuwait/page.tsx'),
        newestProduct(visibleProducts.filter((p) => p.categorySlug === 'bedrooms' && /^غرفة نوم/.test(p.title)))
      ),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // صفحة تفصيل التسريحة — تعرض التسريحات من قسم غرف النوم
    {
      url: `${base}/tafseel-tasriha-kuwait/`,
      lastModified: latest(
        gitLastModified('src/app/tafseel-tasriha-kuwait/page.tsx'),
        newestProduct(visibleProducts.filter((p) => p.categorySlug === 'bedrooms' && /تسريحة/.test(p.title)))
      ),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];

  // المرحلة 3: قسم المقالات — dateModified المكتوب بكل مقال هو التاريخ الفعلي لآخر تحديث للمحتوى
  const articleUrls: MetadataRoute.Sitemap = [
    {
      url: `${base}/articles/`,
      lastModified: latest(gitLastModified('src/data/articles.ts'), ...articles.map((a) => new Date(a.dateModified))),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...articles.map((a) => ({
      url: `${base}${a.path}`,
      lastModified: new Date(a.dateModified),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];

  // الصفحات المخفية (hidden-routes.json) تتحول لصفحات أخرى — لا تدخل خريطة الموقع
  return [...staticUrls, ...categoryUrls, ...readyTypeUrls, ...serviceUrls, ...wardrobeUrls, ...areaUrls, ...articleUrls, ...productUrls].filter(
    (u) => !isHiddenHref(u.url.slice(base.length) || '/')
  );
}
