'use client';
import { useState } from 'react';
import type { PriceRow } from '@/data/prices';
import { whatsappLink } from '@/data/site-config';

// حاسبة تقديرية: الطول بالمتر × سعر المتر. النتيجة تقديرية دائمًا، والسعر النهائي بعد القياس عبر واتساب.
export default function PriceCalculator({ rows }: { rows: PriceRow[] }) {
  const [id, setId] = useState(rows[0].id);
  const [length, setLength] = useState('4');
  const row = rows.find((r) => r.id === id) ?? rows[0];
  const n = Number(length.replace(',', '.'));
  const valid = n > 0 && n <= 100;
  const total = valid ? Math.round(n * row.price * 1000) / 1000 : 0;

  return (
    <div className="mt-4 bg-white border border-sand rounded-2xl p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-ink/80">
          النوع
          <select value={id} onChange={(e) => setId(e.target.value)} className="mt-1 w-full h-12 rounded-xl border border-sand bg-white px-3 text-base text-ink">
            {rows.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-ink/80">
          الطول بالمتر
          <input type="number" inputMode="decimal" min="0.5" max="100" step="0.1" value={length} onChange={(e) => setLength(e.target.value)} className="mt-1 w-full h-12 rounded-xl border border-sand bg-white px-3 text-base text-ink" />
        </label>
      </div>
      <p className="mt-4 text-lg" aria-live="polite">
        {valid ? (
          <>التكلفة التقديرية: <strong>{row.max && row.max > row.price ? 'من ' : ''}{total} د.ك</strong> <span className="text-sm text-ink/75">({n} م × {row.price} د.ك)</span></>
        ) : (
          'اكتب الطول بالمتر.'
        )}
      </p>
      {valid && (
        <a href={whatsappLink(`${row.name} بطول ${n} متر`, '/prices/')} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center justify-center min-h-12 px-5 rounded-xl bg-sage text-white">
          أرسل المقاس عبر واتساب
        </a>
      )}
    </div>
  );
}
