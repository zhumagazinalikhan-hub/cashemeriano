'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

/** Uploads one picture to the media bucket and submits its URL in a hidden field. */
export default function ImageField({ name, value, siteUrl, folder }: { name: string; value: string | null; siteUrl: string; folder: string }) {
  const [url, setUrl] = useState(value ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const src = url && !/^https?:/.test(url) ? siteUrl + url : url;

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setErr('');
    const supabase = createClient();
    const path = `${folder}/${crypto.randomUUID()}.${file.name.split('.').pop()?.toLowerCase() || 'jpg'}`;
    const { error } = await supabase.storage.from('media').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
    setBusy(false);
    if (error) return setErr(error.message);
    setUrl(supabase.storage.from('media').getPublicUrl(path).data.publicUrl);
  }

  return (
    <div className="stack">
      <input type="hidden" name={name} value={url} />
      <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', aspectRatio: '16 / 9', background: 'var(--line-soft)' }}>
        {src && <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
        <div style={{ position: 'absolute', right: 12, bottom: 12, display: 'flex', gap: 8 }}>
          <label className="btn small" style={{ background: 'var(--paper)' }}>
            {busy ? 'Загружаем…' : src ? 'Заменить фото' : 'Загрузить фото'}
            <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} disabled={busy} />
          </label>
          {src && <button type="button" className="btn small" style={{ background: 'var(--paper)' }} onClick={() => setUrl('')}>Убрать</button>}
        </div>
      </div>
      {err && <p className="flash err">{err}</p>}
    </div>
  );
}
