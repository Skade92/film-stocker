// Panneau admin (app Mac uniquement) : protégé par la clé TMDB.
import { store, ipOf, settings } from '../shared/guard.mjs';

async function all(name) {
  const s = store(name);
  const { blobs } = await s.list();
  return Promise.all(blobs.map(async b => ({ ...(await s.get(b.key, { type: 'json' })), key: b.key })));
}

export default async (req, context) => {
  const key = process.env.TMDB_API_KEY;
  if (!key || req.headers.get('x-admin') !== key) {
    return Response.json({ error: 'Accès refusé : la clé de l’app doit être celle de Netlify.' }, { status: 403 });
  }
  const conf = await settings();
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const comments = store('commentaires');
    if (b.action === 'delete') await comments.delete(String(b.key));
    if (b.action === 'purge') for (const c of await all('commentaires')) if (c.ip === b.ip) await comments.delete(c.key);
    if (b.action === 'ban') conf.bans = [...new Set([...conf.bans, String(b.ip)])];
    if (b.action === 'unban') conf.bans = conf.bans.filter(ip => ip !== b.ip);
    if (b.action === 'closed') conf.closed = !!b.value;
    await store('admin').setJSON('reglages', conf);
    return Response.json({ ok: true });
  }
  const recent = list => list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 200);
  return Response.json({ ...conf, you: ipOf(req, context), comments: recent(await all('commentaires')), journal: recent(await all('journal')) },
    { headers: { 'Cache-Control': 'no-store' } });
};
