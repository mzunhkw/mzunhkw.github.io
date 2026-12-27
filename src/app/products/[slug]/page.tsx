import { productId, variantSku } from '@/lib/product-id';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { visibleProducts } from '@/data/products';
import { categories } from '@/data/categories';
import { availabilityLabels } from '@/lib/types';
import { formatPrice, priceText } from '@/lib/catalog';
import { woodTiers, bedroomPrice, isWoodPriced, priceUnitCode, priceUnitText } from '@/data/wood-tiers';
import { whatsappLinkForProduct, deliveryDays, READY_DELIVERY_DAYS } from '@/data/site-config';
import Gallery from '@/components/Gallery';
import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import ProductCard from '@/components/ProductCard';
import { siteConfig } from '@/data/site-config';
import { absoluteUrl, breadcrumbLd } from '@/lib/seo';
import { READY_GROUPS, readyGroupHref } from '@/data/ready-groups';
import { areaPages } from '@/data/area-pages';
import { services } from '@/data/services';
import { isHiddenHref } from '@/data/hidden-sections';
import { articlesLinkingTo } from '@/data/articles';

export function generateStaticParams() {
  const params = visibleProducts.map((p) => ({ slug: p.slug }));
  // مع output: 'export' قائمة فارغة قد تفشل البناء (مثلاً لو حذفت كل المنتجات من اللوحة).
  return params.length ? params : [{ slug: 'none' }];
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const product = visibleProducts.find((p) => p.slug === params.slug);
  if (!product) return {};
  const category = categories.find((c) => c.slug === product.categorySlug);
  const short = (product.shortDescription || '').trim();
  const base =
    short.length >= 70
      ? short
      : [product.title, short, product.description, category ? `${category.name} في الكويت من مزونة` : '']
          .map((x) => x.trim().replace(/[.،\s]+$/, ''))
          .filter(Boolean)
          .join('. ');
  const generatedDescription = base.length > 160 ? base.slice(0, 157).replace(/\s+\S*$/, '') + '…' : base;
  const seoTitle = (product.seoTitle || '').trim() || product.title;
  const description = (product.metaDescription || '').trim() || generatedDescription;
  return {
    title: seoTitle,
    description,
    alternates: { canonical: `/products/${product.slug}/` },
    openGraph: {
      title: product.title,
      description,
      url: `/products/${product.slug}/`,
      siteName: siteConfig.name,
      locale: 'ar_KW',
      type: 'website',
      images: [product.images[0] || '/og-image.jpg?v=2'],
    },
  };
}

export default function ProductPage({ params }: { params: { slug: string } }) {
  const product = visibleProducts.find((p) => p.slug === params.slug);
  if (!product) return notFound();

  const category = categories.find((c) => c.slug === product.categorySlug);
  const path = `/products/${product.slug}/`;
  // نوع القطعة الجاهزة (صفحة /ready/<slug>/): في مسار التنقل، والقطع المشابهة من النوع نفسه أولًا
  const group = product.group ? READY_GROUPS.find((g) => g.slug === product.group) : undefined;
  // الأعمال المشابهة: التالية لهذا العمل في القسم بشكل دائري — حتى يأخذ كل عمل روابط داخلية متساوية،
  // بدل أن تتكرر أول ثلاثة أعمال في كل الصفحات وتبقى البقية شبه معزولة عن جوجل
  const inCategory = visibleProducts.filter((p) => p.categorySlug === product.categorySlug);
  const at = inCategory.findIndex((p) => p.slug === product.slug);
  const sameCategory = [...inCategory.slice(at + 1), ...inCategory.slice(0, at)];
  const related = (group
    ? [...sameCategory.filter((p) => p.group === group.slug), ...sameCategory.filter((p) => p.group !== group.slug)]
    : sameCategory
  ).slice(0, group ? 4 : 3);

  const delivery = deliveryDays(product.categorySlug);
  // قطعة جاهزة من مورد متفق معه: لها رقم وأجور توصيل خاصة، ولا تفصيل ولا زيارة قياس
  const isReady = product.availability === 'ready-piece' && !!product.ref;
  const deliveryFee = isReady ? product.deliveryFee ?? 0 : 0;

  const productLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.shortDescription || product.description,
    url: absoluteUrl(path),
    sku: product.ref || productId(product.slug),
    // القطع الجاهزة من موردين لا تُنسب لمزونة: علامتها الحقيقية إن عُرفت، وإلا بلا brand
    ...(product.brand
      ? { brand: { '@type': 'Brand', name: product.brand } }
      : isReady
        ? {}
        : { brand: { '@type': 'Brand', name: siteConfig.name } }),
    ...(product.materials?.length ? { material: product.materials[0] } : {}),
    ...(product.images.length ? { image: product.images.map(absoluteUrl) } : {}),
    ...(product.price > 0
      ? {
          offers: {
            '@type': 'Offer',
            url: absoluteUrl(path),
            priceCurrency: 'KWD',
            price: formatPrice(product.price),
            ...(product.availability === 'ready-piece'
              ? { availability: 'https://schema.org/InStock' }
              : product.availability === 'temporarily-unavailable'
                ? { availability: 'https://schema.org/OutOfStock' }
                : // التفصيل حسب الطلب متاح للطلب الآن — Google لا يقبل MadeToOrder في بيانات التاجر
                  { availability: 'https://schema.org/InStock' }),
            ...(/للمتر|المتر/.test(product.size || '')
              ? {
                  priceSpecification: {
                    '@type': 'UnitPriceSpecification',
                    price: formatPrice(product.price),
                    priceCurrency: 'KWD',
                    unitCode: /مربع/.test(product.size || '') ? 'MTK' : 'MTR',
                    unitText: /مربع/.test(product.size || '') ? 'متر مربع' : 'متر',
                  },
                }
              : {}),
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@type': 'Organization', name: siteConfig.name },
            // التوصيل مجاني داخل الكويت للتفصيل؛ القطع الجاهزة بأجور توصيلها المعلنة في الصفحة
            shippingDetails: {
              '@type': 'OfferShippingDetails',
              shippingRate: { '@type': 'MonetaryAmount', value: deliveryFee, currency: 'KWD' },
              shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'KW' },
              // مجموع التجهيز + التوصيل = المدة المؤكدة من المالك (يوم واحد للتوصيل داخل الكويت).
              // القطع الجاهزة: يومان (تأكيد المالك 2026-11-27) = تجهيز يوم + توصيل يوم.
              ...(isReady
                ? {
                    deliveryTime: {
                      '@type': 'ShippingDeliveryTime',
                      handlingTime: { '@type': 'QuantitativeValue', minValue: READY_DELIVERY_DAYS - 1, maxValue: READY_DELIVERY_DAYS - 1, unitCode: 'DAY' },
                      transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 1, unitCode: 'DAY' },
                    },
                  }
                : {
                    deliveryTime: {
                      '@type': 'ShippingDeliveryTime',
                      handlingTime: { '@type': 'QuantitativeValue', minValue: delivery.min - 1, maxValue: delivery.max - 1, unitCode: 'DAY' },
                      transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 1, unitCode: 'DAY' },
                    },
                  }),
            },
            // التفصيل حسب الطلب لا يُسترجع، إلا في حالة العيوب المصنعية (بدون رسوم على العميل)
            hasMerchantReturnPolicy: {
              '@type': 'MerchantReturnPolicy',
              applicableCountry: 'KW',
              returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
              itemDefectReturnFees: 'https://schema.org/FreeReturn',
            },
            areaServed: { '@type': 'Country', name: 'الكويت' },
          },
        }
      : {}),
  };

  // غرف النوم: كل خامة = متغيّر (variant) بسعره، ضمن ProductGroup يفهمه Google كمنتج احترافي بخيارات
  const woodPriced = isWoodPriced(product);
  const baseOffer = (productLd.offers || {}) as Record<string, unknown>;
  const structuredData: Record<string, unknown> = woodPriced
    ? {
        '@context': 'https://schema.org',
        '@type': 'ProductGroup',
        name: product.title,
        description: productLd.description,
        url: absoluteUrl(path),
        productGroupID: productId(product.slug),
        brand: productLd.brand,
        ...(productLd.image ? { image: productLd.image } : {}),
        variesBy: 'https://schema.org/material',
        hasVariant: woodTiers.map((t) => ({
          '@type': 'Product',
          name: `${product.title} — ${t.name}`,
          // Google يشترط description لكل متغيّر Product (كان ينقص فيُرفض التحقق في Search Console)
          description: `${productLd.description} الخامة: ${t.name}.`,
          sku: variantSku(product.slug, t.id),
          inProductGroupWithID: productId(product.slug),
          material: t.name,
          ...(productLd.image ? { image: productLd.image } : {}),
          offers: {
            ...baseOffer,
            url: `${absoluteUrl(path)}?wood=${t.id}`,
            price: formatPrice(t.price),
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: formatPrice(t.price),
              priceCurrency: 'KWD',
              unitCode: priceUnitCode,
              unitText: priceUnitText,
            },
          },
        })),
      }
    : productLd;

  const crumbs = [
    { name: 'الرئيسية', path: '/' },
    ...(category ? [{ name: category.name, path: `/category/${category.slug}/` }] : []),
    ...(group ? [{ name: group.name, path: readyGroupHref(group.slug) }] : []),
    { name: product.title, path },
  ];

  // روابط داخلية: صفحة "نجار المحافظة" حسب منطقة المنتج، ومقالات القسم
  // صفحات «نجار المحافظة» مخفية حاليًا (hidden-routes.json) — لا رابط لصفحة مخفية
  const areaPage = areaPages
    .filter((a) => !isHiddenHref(a.path))
    .find((a) => [...a.districts, ...(a.regionAliases || [])].some((d) => (product.region || '').includes(d)));
  const guides = category ? articlesLinkingTo(`/category/${category.slug}/`) : [];
  // صفحة منطقة الستائر (مثل /sitaer-jahra/) لأعمال الستائر المنفذة في تلك المنطقة
  const curtainArea =
    category && /curtains$/.test(category.slug)
      ? services.find((s) => s.group === 'area' && areaPages.some((a) => a.governorate && s.h1.includes(a.governorate) && (product.region || '').includes(a.governorate)))
      : undefined;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-4 pb-28 sm:py-12" data-wa-label={category?.name || product.title}>
      {/* منتج «السعر حسب الطلب» بلا بيانات Product: جوجل يشترط offers أو review، وغيابها خطأ في Search Console */}
      {(woodPriced || product.price > 0) && <JsonLd data={structuredData} />}
      <JsonLd data={breadcrumbLd(crumbs)} />

      <nav aria-label="مسار التنقل" className="text-sm text-ink/75 mb-4">
        <Link href="/" className="hover:text-sage">
          الرئيسية
        </Link>
        {category && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/category/${category.slug}/`} className="hover:text-sage">
              {category.name}
            </Link>
          </>
        )}
        {group && (
          <>
            <span className="mx-2">/</span>
            <Link href={readyGroupHref(group.slug)} className="hover:text-sage">
              {group.name}
            </Link>
          </>
        )}
      </nav>

      <div className="grid sm:grid-cols-2 gap-6 sm:gap-10">
      {/* لا تتوفر أوصاف alt فريدة لكل صورة منتج (بعكس صور أعمال صفحات التنجيد) —
          لذلك نبني عنوان alt أغنى من العنوان المجرد بإضافة القسم والخامة إن وجدت،
          وهذا أفضل ما يمكن اشتقاقه تلقائيًا من بيانات المنتج الحالية. لإضافة alt
          وصفي مختلف فعليًا لكل صورة، يلزم إضافة حقل بيانات جديد في products.json
          (ولوحة الإدارة) لكل صورة على حدة. */}
      <Gallery
        images={product.images}
        title={[product.title, category?.name, product.materials?.[0]].filter(Boolean).join(' — ')}
        alts={product.imageAlts}
      />

      <div>
        {category && <p className="text-sm text-sage">{category.name}</p>}
        <h1 className="text-xl sm:text-3xl mt-1 leading-snug">{product.title}</h1>
        <p className="text-2xl mt-2 text-sage font-medium">
            {woodPriced ? `${bedroomPrice} د.ك للمتر المربع` : priceText(product)}
          </p>
          {woodPriced && <p className="text-sm text-ink/75 mt-1">بخامة الميلامين — سعر تقديري ونتفق على السعر النهائي عبر واتساب</p>}
        <p className="text-sm text-ink/75 mt-1">
          {product.size} · {product.region}
        </p>
        <p className="text-sm mt-3 inline-block bg-sand rounded-full px-3 py-1">
          {availabilityLabels[product.availability]}
        </p>

        <p className="mt-6 leading-relaxed text-ink/80 whitespace-pre-line">{product.description}</p>

        {product.materials && product.materials.length > 0 && (
          <div className="mt-6">
            <p className="text-sm text-ink/75 mb-2">الخامات</p>
            <div className="flex flex-wrap gap-2">
              {product.materials.map((m) => (
                <span key={m} className="text-sm bg-sage-mist rounded-full px-3 py-1">
                  {m}
                </span>
              ))}
            </div>
          </div>
        )}

        {woodPriced && (
          <div className="mt-6">
            <h2 className="text-base font-medium mb-2">السعر حسب الخامة (للمتر المربع)</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-sand rounded-xl overflow-hidden">
                <tbody>
                  {woodTiers.map((t) => (
                    <tr key={t.id} className="border-b border-sand last:border-0">
                      <th scope="row" className="text-start font-medium px-3 py-2 bg-cream">{t.name}</th>
                      <td className="px-3 py-2 text-ink/75">{t.note}</td>
                      <td className="px-3 py-2 text-sage font-medium whitespace-nowrap">{t.price} د.ك</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-ink/75 mt-2">الإجمالي = المساحة بالمتر المربع × سعر المتر للخامة المختارة. نحدد المقاسات بدقة في زيارة القياس.</p>
          </div>
        )}

        {isReady ? (
          <ul className="mt-6 grid gap-2 text-sm text-ink/75">
            <li>✓ رقم القطعة: <span dir="ltr" className="font-medium text-ink">{product.ref}</span> — اذكره عند الطلب</li>
            <li>✓ قطعة جاهزة بدون تفصيل أو انتظار تصنيع</li>
            <li>✓ التوصيل داخل الكويت خلال يومين: {formatPrice(deliveryFee)} د.ك</li>
            <li>✓ الإرجاع في حالة العيوب المصنعية فقط</li>
          </ul>
        ) : (
          <ul className="mt-6 grid gap-2 text-sm text-ink/75">
            <li>✓ تفصيل حسب المقاس والتصميم الذي تختاره</li>
            <li>✓ زيارة لأخذ المقاسات ومعاينة العينات</li>
            <li>✓ توصيل مجاني داخل الكويت</li>
            <li>✓ مدة التنفيذ والتوصيل: من {delivery.min} إلى {delivery.max} يومًا</li>
            <li>✓ الإرجاع في حالة العيوب المصنعية فقط</li>
          </ul>
        )}

        <a
          href={whatsappLinkForProduct(isReady ? `${product.title} — ${product.ref}` : category?.name || product.title, path)}
          target="_blank"
          rel="noreferrer"
          className="hidden sm:inline-grid mt-8 min-h-12 px-8 place-items-center bg-sage text-white rounded-full"
        >
          الاستفسار عبر واتساب
        </a>
      </div>
      </div>

      {(areaPage || curtainArea || guides.length > 0) && (
        <section className="mt-10 flex flex-wrap gap-2" aria-label="روابط ذات صلة">
          {areaPage && (
            <Link href={areaPage.path} className="bg-cream border border-sand rounded-full px-3 py-1.5 text-sm hover:border-sage-soft">
              نجار {areaPage.governorate} — مزونة
            </Link>
          )}
          {curtainArea && (
            <Link href={curtainArea.path} className="bg-cream border border-sand rounded-full px-3 py-1.5 text-sm hover:border-sage-soft">
              {curtainArea.navLabel || curtainArea.h1}
            </Link>
          )}
          {guides.map((g) => (
            <Link key={g.slug} href={g.path} className="bg-cream border border-sand rounded-full px-3 py-1.5 text-sm hover:border-sage-soft">
              {g.h1}
            </Link>
          ))}
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg sm:text-xl mb-4">قطع أخرى من {group?.name || category?.name}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      )}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-sand px-4 pt-3 pb-safe">
        <a
          href={whatsappLinkForProduct(isReady ? `${product.title} — ${product.ref}` : category?.name || product.title, path)}
          target="_blank"
          rel="noreferrer"
          className="min-h-12 grid place-items-center bg-sage text-white rounded-full font-medium"
        >
          اسأل عن المنتج عبر واتساب
        </a>
      </div>
    </div>
  );
}
