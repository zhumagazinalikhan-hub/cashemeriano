'use client';
import { useState } from 'react';
import type { I18n } from '@/lib/i18n';

const LANGS = [['ru', 'RU'], ['kz', 'KZ'], ['en', 'EN']] as const;

type Field = { name: string; label: string; value?: I18n | null; multiline?: boolean };

/** One set of RU / KZ / EN tabs for several translatable fields. All languages are always submitted. */
export default function LangFields({ fields }: { fields: Field[] }) {
  const [lang, setLang] = useState<'ru' | 'kz' | 'en'>('ru');
  return (
    <div className="stack">
      <div className="tabs" role="tablist" aria-label="Язык">
        {LANGS.map(([code, label]) => {
          const empty = fields.some((f) => !f.value?.[code]);
          return (
            <button key={code} type="button" role="tab" aria-selected={lang === code} onClick={() => setLang(code)}>
              {label}{empty ? ' •' : ''}
            </button>
          );
        })}
      </div>
      {LANGS.map(([code]) => (
        <div key={code} className="stack" hidden={lang !== code}>
          {fields.map((f) => (
            <label key={f.name} className="f">
              {f.label}
              {f.multiline ? (
                <textarea className="input" name={`${f.name}.${code}`} defaultValue={f.value?.[code] ?? ''} rows={5} />
              ) : (
                <input className="input" name={`${f.name}.${code}`} defaultValue={f.value?.[code] ?? ''} />
              )}
            </label>
          ))}
        </div>
      ))}
      <p className="muted">Точкой отмечены языки, где не все поля заполнены.</p>
    </div>
  );
}
