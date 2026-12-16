'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/auth';
import { readI18n } from '@/lib/i18n';

const STATUSES = ['draft', 'published', 'hidden'];

export async function createProduct(form: FormData) {
  await requireStaff();
  const supabase = await createClient();
  const name = readI18n(form, 'name');
  const { data, error } = await supabase
    .from('products')
    .insert({ name, category_id: String(form.get('category_id') || '') || null, status: 'draft', sku: String(form.get('sku') || '').trim() || null })
    .select('id')
    .single();
  if (error) redirect(`/products/new?error=${encodeURIComponent(error.message)}`);
  const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
  await supabase.from('product_variants').insert(sizes.map((size, sort) => ({ product_id: data.id, size, stock: 0, sort })));
  await supabase.from('audit_log').insert({ action: 'create', entity: 'product', entity_id: data.id });
  redirect(`/products/${data.id}?saved=1`);
}

export async function saveProduct(id: string, form: FormData) {
  await requireStaff();
  const supabase = await createClient();
  const status = String(form.get('status'));
  const { error } = await supabase
    .from('products')
    .update({
      name: readI18n(form, 'name'),
      description: readI18n(form, 'description'),
      color: readI18n(form, 'color'),
      color_hex: String(form.get('color_hex') || '') || null,
      sku: String(form.get('sku') || '').trim() || null,
      category_id: String(form.get('category_id') || '') || null,
      status: STATUSES.includes(status) ? status : 'draft',
    })
    .eq('id', id);
  if (error) redirect(`/products/${id}?error=${encodeURIComponent(error.message)}`);

  const prices = [...form.entries()]
    .filter(([k, v]) => k.startsWith('price.') && String(v).trim() !== '')
    .map(([k, v]) => ({ product_id: id, tier_code: k.slice(6), price: Number(String(v).replace(/[^\d.]/g, '')) }))
    .filter((p) => Number.isFinite(p.price));
  if (prices.length) await supabase.from('product_prices').upsert(prices);

  const stock = [...form.entries()]
    .filter(([k]) => k.startsWith('stock.'))
    .map(([k, v], i) => ({ product_id: id, size: k.slice(6), stock: Math.max(0, parseInt(String(v), 10) || 0), sort: i }));
  const newSize = String(form.get('new_size') || '').trim().toUpperCase();
  if (newSize) stock.push({ product_id: id, size: newSize, stock: 0, sort: stock.length });
  if (stock.length) await supabase.from('product_variants').upsert(stock, { onConflict: 'product_id,size' });

  await supabase.from('audit_log').insert({ action: 'update', entity: 'product', entity_id: id });
  revalidatePath('/products');
  redirect(`/products/${id}?saved=1`);
}

export async function removeSize(id: string, size: string) {
  await requireStaff();
  const supabase = await createClient();
  await supabase.from('product_variants').delete().eq('product_id', id).eq('size', size);
  revalidatePath(`/products/${id}`);
}

export async function deleteProduct(id: string) {
  await requireStaff();
  const supabase = await createClient();
  await supabase.from('products').delete().eq('id', id);
  await supabase.from('audit_log').insert({ action: 'delete', entity: 'product', entity_id: id });
  revalidatePath('/products');
  redirect('/products');
}
