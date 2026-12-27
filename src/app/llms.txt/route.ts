import { siteConfig } from '@/data/site-config';
import { services } from '@/data/services';
import { articles } from '@/data/articles';
import { allPrices, priceText } from '@/data/prices';
import { isHiddenHref } from '@/data/hidden-sections';

// ملخص نصي للأدوات التي تقرأ llms.txt. جوجل لا يستخدمه للترتيب؛ يُولَّد من البيانات نفسها حتى لا يحمل سعرًا قديمًا.
export const dynamic = 'force-static';

export function GET() {
  const u = (p: string) => `${siteConfig.siteUrl}${p}`;
  const body = `# ${siteConfig.name} (${siteConfig.nameEn})

> ${siteConfig.about}

- العنوان: ${siteConfig.address}
- الدوام: ${siteConfig.hours}
- واتساب: +${siteConfig.whatsappNumber}
- تأسست: ${siteConfig.foundedYear}
- نطاق الخدمة: جميع مناطق الكويت، والتوصيل مجاني داخل الكويت

## الأسعار التقديرية
${allPrices.map((r) => `- ${r.name}: ${priceText(r)}`).join('\n')}

السعر النهائي يُتفق عليه عبر واتساب بعد القياس. التفاصيل: ${u('/prices/')}

## الخدمات
${services.filter((s) => !isHiddenHref(s.path)).map((s) => `- [${s.h1}](${u(s.path)}): ${s.description}`).join('\n')}

## مقالات
${articles.filter((a) => !isHiddenHref(a.path)).map((a) => `- [${a.h1}](${u(a.path)})`).join('\n')}

## عن مزونة
- [من نحن](${u('/about/')})
- [الضمان والإرجاع](${u('/warranty/')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
