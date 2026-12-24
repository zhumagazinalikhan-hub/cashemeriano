import type { I18n } from './i18n';

export const ORDER_STATUS: Record<string, [string, string]> = {
  sent: ['Новый', 'wait'], confirmed: ['Подтверждён', 'ok'], invoiced: ['Счёт выставлен', 'ok'], shipped: ['В пути', 'ok'], delivered: ['Доставлен', ''], cancelled: ['Отменён', 'bad'],
};
export const FLOW = ['sent', 'confirmed', 'invoiced', 'shipped', 'delivered'];
export const NEXT_LABEL: Record<string, string> = { sent: 'Подтвердить заказ', confirmed: 'Счёт выставлен', invoiced: 'Отправлен', shipped: 'Доставлен' };
export const SHOP_STATUS: Record<string, [string, string]> = { pending: ['Ждёт проверки', 'wait'], approved: ['Одобрен', 'ok'], rejected: ['Отклонён', 'bad'], blocked: ['Закрыт', 'bad'] };

export type Shop = { id: string; name: string; bin: string; city: string; contact: string; phone: string; email: string | null; status: string; tier_code: string | null; created_at: string };
export type Item = { id: number; product_id: string | null; legacy_id: string | null; sku: string | null; name: I18n; color: I18n; size: string; qty: number; price: number };

export const when = (d: string) => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Almaty' }).format(new Date(d));
/** wa.me needs digits in the international form; Kazakhstan numbers are often typed as 8 7xx. */
export const waLink = (phone: string, text = '') => {
  let d = phone.replace(/\D/g, '');
  if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return `https://wa.me/${d}${text ? '?text=' + encodeURIComponent(text) : ''}`;
};
