'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Img = { id: string; url: string; sort: number };

export default function ImagesEditor({ productId, images, siteUrl }: { productId: string; images: Img[]; siteUrl: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const list = [...images].sort((a, b) => a.sort - b.sort);
  const src = (u: string) => (/^https?:/.test(u) ? u : siteUrl + u);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setErr('');
    const supabase = createClient();
    let sort = list.length ? list[list.length - 1].sort + 1 : 0;
    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `products/${productId}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from('media').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
      if (up.error) { setErr(up.error.message); break; }
      const url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
      const ins = await supabase.from('product_images').insert({ product_id: productId, url, sort: sort++ });
      if (ins.error) { setErr(ins.error.message); break; }
    }
    setBusy(false);
    router.refresh();
  }

  async function remove(img: Img) {
    if (!confirm('Удалить это фото из товара?')) return;
    const supabase = createClient();
    await supabase.from('product_images').delete().eq('id', img.id);
    const marker = '/storage/v1/object/public/media/';
    if (img.url.includes(marker)) await supabase.storage.from('media').remove([img.url.split(marker)[1]]);
    router.refresh();
  }

  async function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const supabase = createClient();
    const a = list[i], b = list[j];
    await Promise.all([
      supabase.from('product_images').update({ sort: b.sort }).eq('id', a.id),
      supabase.from('product_images').update({ sort: a.sort === b.sort ? a.sort + dir : a.sort }).eq('id', b.id),
    ]);
    router.refresh();
  }

  return (
    <div className="stack">
      <div className="thumbs">
        {list.map((img, i) => (
          <div className="thumb" key={img.id}>
            <img src={src(img.url)} alt={`Фото ${i + 1}`} />
            <button type="button" aria-label="Удалить фото" onClick={() => remove(img)}>×</button>
            <div className="order">
              <button type="button" aria-label="Сдвинуть влево" onClick={() => move(i, -1)} disabled={i === 0}>←</button>
              <button type="button" aria-label="Сдвинуть вправо" onClick={() => move(i, 1)} disabled={i === list.length - 1}>→</button>
            </div>
          </div>
        ))}
        <label className="upload" title="Добавить фото">
          <span className="sr">Добавить фото</span>{busy ? '…' : '+'}
          <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} disabled={busy} />
        </label>
      </div>
      {err && <p className="flash err">{err}</p>}
      <p className="muted">Первое фото показывается в каталоге. Порядок меняется стрелками.</p>
    </div>
  );
}
