export const LANGS = ['ru', 'kz', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export type I18n = Partial<Record<Lang, string>>;

/** Picks Russian, then English, then Kazakh: the admin is in Russian, the imported catalogue in English. */
export function t(v: I18n | null | undefined): string {
  if (!v) return '';
  return v.ru || v.en || v.kz || '';
}

export function readI18n(form: FormData, field: string): I18n {
  const out: I18n = {};
  for (const l of LANGS) {
    const v = String(form.get(`${field}.${l}`) ?? '').trim();
    if (v) out[l] = v;
  }
  return out;
}

export function imageUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (/^https?:\/\//.test(url)) return url;
  return (process.env.NEXT_PUBLIC_SITE_URL ?? '') + url;
}

export function money(n: number | null | undefined): string {
  if (n == null) return '—';
  return new Intl.NumberFormat('ru-RU').format(n) + ' ₸';
}
