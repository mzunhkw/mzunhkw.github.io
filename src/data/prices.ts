// مصدر واحد لصفحة الأسعار وملف llms.txt وبيانات المحل المنظمة: الأسعار تُقرأ من الخدمات والأعمال الظاهرة،
// فلا يظهر سعر قديم في مكان وسعر جديد في مكان آخر (2026-12-27: ChatGPT نقل سعر كنب قديمًا من مقال).
import { services } from './services';
import { visibleProducts } from './products';

const service = (slug: string) => services.find((s) => s.slug === slug)?.pricing;
const tier = (slug: string, i: number) => service(slug)?.tiers?.[i]?.pricePerMeter ?? 0;
const range = (category: string) => {
  const list = visibleProducts.filter((p) => p.categorySlug === category && p.price > 0 && p.availability === 'custom-order').map((p) => p.price);
  return { min: Math.min(...list), max: Math.max(...list) };
};
const sofas = range('sofas');
const majlis = range('majlis');
const cushions = range('cushions');

export type PriceRow = { id: string; name: string; price: number; max?: number; unit: string; href: string };

export const curtainPrices: PriceRow[] = [
  { id: 'wave', name: 'ستارة ويفي طبقة واحدة', price: tier('sitaer-wave-kuwait', 0), unit: 'للمتر الطولي', href: '/sitaer-wave-kuwait/' },
  { id: 'wave-sheer', name: 'ستارة ويفي طبقتين مع شيفون', price: tier('sitaer-wave-kuwait', 1), unit: 'للمتر الطولي', href: '/sitaer-wave-kuwait/' },
  { id: 'linen', name: 'ستارة كتان ويفي طبقة واحدة', price: tier('sitaer-kittan-kuwait', 0), unit: 'للمتر الطولي', href: '/sitaer-kittan-kuwait/' },
  { id: 'linen-sheer', name: 'ستارة كتان ويفي مع شيفون', price: tier('sitaer-kittan-kuwait', 1), unit: 'للمتر الطولي', href: '/sitaer-kittan-kuwait/' },
];

export const tailoringPrices: PriceRow[] = [
  { id: 'sofa', name: 'تفصيل كنب وقنفات', price: sofas.min, max: sofas.max, unit: 'للمتر', href: '/category/sofas/' },
  { id: 'majlis', name: 'تفصيل مجالس وديوانيات', price: majlis.min, max: majlis.max, unit: 'للمتر', href: '/category/majlis/' },
  { id: 'cushions', name: 'تفصيل مساند وجلسات أرضية', price: cushions.min, max: cushions.max, unit: 'للمتر', href: '/category/cushions/' },
];

export const upholsteryPrices: PriceRow[] = [
  { id: 'reupholster-sofa', name: 'تنجيد كنب', price: service('tanjeed-sofa-kuwait')?.pricePerMeter ?? 0, unit: 'للمتر', href: '/tanjeed-sofa-kuwait/' },
  { id: 'reupholster-majlis', name: 'تنجيد مجلس ظهر', price: tier('tanjeed-majlis-kuwait', 0), unit: 'للمتر', href: '/tanjeed-majlis-kuwait/' },
  { id: 'reupholster-majlis-sofa', name: 'تنجيد مجلس كنب رسمي', price: tier('tanjeed-majlis-kuwait', 1), unit: 'للمتر', href: '/tanjeed-majlis-kuwait/' },
  { id: 'reupholster-cushions', name: 'تنجيد مساند', price: service('tanjeed-cushions-kuwait')?.pricePerMeter ?? 0, unit: 'للمتر', href: '/tanjeed-cushions-kuwait/' },
];

export const allPrices = [...curtainPrices, ...tailoringPrices, ...upholsteryPrices];
for (const r of allPrices) if (!(r.price > 0) || !Number.isFinite(r.price)) throw new Error(`سعر ناقص في prices.ts: ${r.id}`);

export const priceText = (r: PriceRow) => `${r.max && r.max > r.price ? `من ${r.price} إلى ${r.max}` : r.price} د.ك ${r.unit}`;
