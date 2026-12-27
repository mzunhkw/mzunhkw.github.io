import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig, whatsappLink } from '@/data/site-config';
import { absoluteUrl, breadcrumbLd } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import PriceCalculator from '@/components/PriceCalculator';
import { allPrices, curtainPrices, priceText, tailoringPrices, upholsteryPrices, type PriceRow } from '@/data/prices';

// صفحة الأسعار (2026-12-27): كل الأسعار من src/data/prices.ts. لا يُذكر ما يشمله السعر (طلب المالك) — السعر تقديري والنهائي عبر واتساب.
const path = '/prices/';
const P = (id: string) => allPrices.find((r) => r.id === id)!;
const title = `أسعار الستائر وتفصيل الكنب في الكويت | ${siteConfig.name}`;
const description = `أسعار ${siteConfig.name} بالمتر في الكويت: ستائر ويفي ${P('wave').price} د.ك ومع شيفون ${P('wave-sheer').price} د.ك، وتفصيل كنب من ${P('sofa').price} د.ك، وتنجيد كنب ${P('reupholster-sofa').price} د.ك، مع حاسبة للتكلفة.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path, type: 'website', images: ['/og-image.jpg?v=2'] },
};

const FAQS = [
  {
    q: 'كم تكلف ستارة ويفي لجدار عرضه 5 أمتار؟',
    a: `طبقة واحدة ${5 * P('wave').price} د.ك تقريبًا (5 × ${P('wave').price})، وطبقتان مع شيفون ${5 * P('wave-sheer').price} د.ك تقريبًا (5 × ${P('wave-sheer').price}). يُحسب عرض السكة وليس ارتفاع الستارة.`,
  },
  {
    q: 'كيف أقيس طول الكنب الزاوية لحساب السعر؟',
    a: 'قِس كل ضلع من طرف إلى طرف واجمع الأطوال. مثال: ضلع 3 أمتار وضلع 2 متر = 5 أمتار.',
  },
  {
    q: 'أيهما أقل تكلفة: تنجيد الكنب القديم أم تفصيل كنب جديد؟',
    a: `التنجيد أقل: ${P('reupholster-sofa').price} د.ك للمتر مقابل تفصيل يبدأ من ${P('sofa').price} د.ك للمتر. يناسب التنجيد الكنب الذي هيكله سليم، أما الهيكل المكسور أو المقاس غير المناسب فالتفصيل أنسب له.`,
  },
  {
    q: 'هل الأسعار في الصفحة نهائية؟',
    a: 'لا، هي أسعار تقديرية. يزورك المندوب بالعينات ويأخذ المقاسات، ثم نتفق على السعر النهائي عبر واتساب قبل بدء العمل.',
  },
];

function PriceTable({ caption, rows }: { caption: string; rows: PriceRow[] }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-sand bg-white">
      <table className="w-full text-right">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-sage-mist text-sm">
          <tr><th scope="col" className="p-3 font-medium">النوع</th><th scope="col" className="p-3 font-medium">السعر التقديري</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-sand">
              <th scope="row" className="p-3 font-normal"><Link href={r.href} className="text-sage underline underline-offset-4">{r.name}</Link></th>
              <td className="p-3">{priceText(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PricesPage() {
  const pageLd = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: absoluteUrl(path), inLanguage: 'ar', about: { '@id': `${siteConfig.siteUrl}/#store` } };
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 sm:py-12">
      <JsonLd data={pageLd} />
      <JsonLd data={faqLd} />
      <JsonLd data={breadcrumbLd([{ name: 'الرئيسية', path: '/' }, { name: 'الأسعار', path }])} />
      <nav aria-label="مسار التنقل" className="text-sm text-ink/75 mb-4">
        <Link href="/" className="hover:text-sage">الرئيسية</Link><span className="mx-2">/</span><span>الأسعار</span>
      </nav>

      <h1 className="text-2xl sm:text-4xl leading-tight">أسعار الستائر وتفصيل الكنب في الكويت</h1>
      <p className="mt-6 text-ink/75 leading-relaxed">
        سعر ستائر الويفي لدى {siteConfig.name} {P('wave').price} د.ك للمتر الطولي لطبقة واحدة، و{P('wave-sheer').price} د.ك لطبقتين مع شيفون. تفصيل الكنب
        من {P('sofa').price} د.ك للمتر، وتنجيد الكنب {P('reupholster-sofa').price} د.ك للمتر. الأسعار تقديرية، ونتفق على السعر النهائي عبر واتساب بعد القياس.
      </p>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl">أسعار الستائر</h2>
        <PriceTable caption="أسعار ستائر الويفي والكتان" rows={curtainPrices} />
        <p className="mt-3 text-ink/75 leading-relaxed">
          المتر الطولي هو طول السكة على الجدار، ولا يتغير السعر بارتفاع الستارة. وسعر البلاك اوت مثل سعر الأقمشة العادية.{' '}
          <Link href="/articles/wave-curtains-price-per-linear-metre/" className="text-sage underline underline-offset-4">شرح طريقة الحساب</Link>
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl">أسعار تفصيل الكنب والمجالس</h2>
        <PriceTable caption="أسعار تفصيل الكنب والمجالس والمساند" rows={tailoringPrices} />
        <p className="mt-3 text-ink/75 leading-relaxed">يختلف السعر ضمن هذا النطاق حسب التصميم والخامة، وكل عمل في الموقع مكتوب عليه سعره التقديري للمتر.</p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl">أسعار التنجيد</h2>
        <PriceTable caption="أسعار تنجيد الكنب والمجالس والمساند" rows={upholsteryPrices} />
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl">احسب التكلفة التقديرية</h2>
        <PriceCalculator rows={allPrices} />
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl">أسئلة شائعة عن الأسعار</h2>
        <div className="mt-4 space-y-5">
          {FAQS.map((f) => (
            <div key={f.q}><h3 className="text-lg">{f.q}</h3><p className="mt-1 text-ink/75 leading-relaxed">{f.a}</p></div>
          ))}
        </div>
      </section>

      <p className="mt-10">
        <a href={whatsappLink('الأسعار', path)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center min-h-12 px-6 rounded-xl bg-sage text-white">اسأل عن السعر عبر واتساب</a>
      </p>
    </div>
  );
}
