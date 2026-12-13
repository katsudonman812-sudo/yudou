// 誘導集計 API（Netlify Functions + Netlify Blobs）
import { getStore } from '@netlify/blobs';

const OTH = ['none', 'never', 'rare'];
const OTH_JA = { none: 'なし', never: '狙われないエリアがある', rare: '狙われにくいエリアがある' };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const store = () => getStore({ name: 'yudo-shukei', consistency: 'strong' });

// 1件ずつ別々に保存する（同時に記録しても消し合わない）
async function readAll(s) {
  const { blobs } = await s.list({ prefix: 'r/' });
  const out = [];
  for (let i = 0; i < blobs.length; i += 50) {
    const part = await Promise.all(blobs.slice(i, i + 50).map(b => s.get(b.key, { type: 'json' }).catch(() => null)));
    out.push(...part.filter(Boolean));
  }
  return out;
}

function clean(b) {
  if (!b || typeof b !== 'object') return null;
  const id = String(b.id || '');
  if (!/^[a-z0-9]{1,30}$/.test(id)) return null;
  if (![1, 2, 3].includes(b.count)) return null;
  if (!Array.isArray(b.atk) || b.atk.length !== 3) return null;
  const atk = b.atk.map(x => (x === true || x === false ? x : null));
  if (atk.every(x => x === null)) return null;
  let oth = Array.isArray(b.oth) ? OTH.filter(k => b.oth.includes(k)) : [];
  if (!oth.length) oth = ['none'];
  if (oth.length > 1) oth = oth.filter(k => k !== 'none');
  const by = String(b.by || '').trim().slice(0, 20);
  return { id, count: b.count, oth, atk, by, ts: Date.now() };
}

const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const ox = v => (v === true ? '○' : v === false ? '×' : '');

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, '');
  const PASSCODE = process.env.PASSCODE || '';
  try {
    if (path === '/info') return json({ passcode: !!PASSCODE, store: 'netlify-blobs' });

    if (path === '/export.csv') {
      if (PASSCODE && url.searchParams.get('key') !== PASSCODE) return json({ error: '合言葉が違います' }, 401);
      const list = await readAll(store());
      const rows = [...list].sort((a, b) => b.ts - a.ts).map(r => {
        const d = new Date(r.ts + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
        return [d, r.by, r.count, r.oth.map(k => OTH_JA[k]).join('・'), ox(r.atk[0]), ox(r.atk[1]), ox(r.atk[2])].map(csvCell).join(',');
      });
      return new Response('﻿' + ['日時,記録者,人数,その他,1st,2nd,3rd', ...rows].join('\n'), {
        headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="yudo-shukei.csv"', 'Cache-Control': 'no-store' }
      });
    }

    if (PASSCODE && req.headers.get('x-passcode') !== PASSCODE) return json({ error: '合言葉が違います' }, 401);

    if (path === '/records' && req.method === 'GET') {
      const list = await readAll(store());
      return json([...list].sort((a, b) => b.ts - a.ts));
    }
    if (path === '/records' && req.method === 'POST') {
      const rec = clean(await req.json().catch(() => null));
      if (!rec) return json({ error: '入力が正しくありません' }, 400);
      await store().setJSON('r/' + rec.id, rec, { onlyIfNew: true });
      return json(rec);
    }
    const m = path.match(/^\/records\/([a-z0-9]{1,30})$/);
    if (m && req.method === 'DELETE') {
      await store().delete('r/' + m[1]);
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: e.message || 'サーバーでエラーが起きました' }, 500);
  }
};

export const config = { path: '/api/*' };
