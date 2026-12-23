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
    const comments = store('commentaires'), history = store('historique');
    const ip = String(b.ip);
    // chaque action est gardée dans l'historique, avec de quoi l'annuler
    const record = (what, undo) => history.setJSON(`${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      { what, ...undo, date: new Date().toISOString() });
    const remove = async (list, what) => {
      if (!list.length) return;
      await record(what, { restore: list });
      for (const c of list) await comments.delete(c.key);
    };
    if (b.action === 'delete') {
      const c = await comments.get(String(b.key), { type: 'json' });
      if (c) await remove([{ ...c, key: String(b.key) }], `Commentaire de ${c.author} supprimé : ${c.text.slice(0, 80)}`);
    }
    if (b.action === 'purge') {
      const list = (await all('commentaires')).filter(c => c.ip === ip);
      await remove(list, `${list.length} commentaire(s) de l’IP ${ip} supprimé(s)`);
    }
    if (b.action === 'ban' && !conf.bans.includes(ip)) { conf.bans.push(ip); await record(`IP ${ip} bannie`, { reverse: { action: 'unban', ip } }); }
    if (b.action === 'unban') { conf.bans = conf.bans.filter(x => x !== ip); await record(`IP ${ip} débannie`, { reverse: { action: 'ban', ip } }); }
    if (b.action === 'label') conf.labels = { ...conf.labels, [ip]: String(b.value || '').trim().slice(0, 40) };
    if (b.action === 'closed') conf.closed = !!b.value;
    if (b.action === 'undo') {
      const entry = await history.get(String(b.key), { type: 'json' });
      if (entry?.restore) for (const { key: k, ...c } of entry.restore) await comments.setJSON(k, c);
      if (entry?.reverse?.action === 'unban') conf.bans = conf.bans.filter(x => x !== entry.reverse.ip);
      if (entry?.reverse?.action === 'ban') conf.bans = [...new Set([...conf.bans, entry.reverse.ip])];
      await history.delete(String(b.key));
    }
    if (b.action === 'forget') await store(b.log === 'journal' ? 'journal' : 'historique').delete(String(b.key));
    await store('admin').setJSON('reglages', conf);
    return Response.json({ ok: true });
  }
  const recent = list => list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 200);
  return Response.json({ ...conf, you: ipOf(req, context), comments: recent(await all('commentaires')), journal: recent(await all('journal')), history: recent(await all('historique')) },
    { headers: { 'Cache-Control': 'no-store' } });
};
