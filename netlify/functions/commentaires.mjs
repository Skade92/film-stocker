// Commentaires des films : un enregistrement par commentaire (deux envois simultanés ne s'écrasent pas).
import { getStore } from '@netlify/blobs';
import { ipOf, settings, refused } from '../shared/guard.mjs';

const fail = (error, status = 400) => Response.json({ error }, { status });

export default async (req, context) => {
  const q = new URL(req.url).searchParams;
  const film = q.get('film') || '';
  if (!/^[a-z0-9-]{1,120}$/.test(film)) return fail('Film inconnu.');
  const store = getStore({ name: 'commentaires', consistency: 'strong' });
  const { blobs } = await store.list({ prefix: film + '/' });

  if (req.method === 'POST') {
    const conf = await settings();
    const ip = ipOf(req, context);
    if (conf.bans.includes(ip)) return refused();
    if (conf.closed) return fail('Les nouveaux commentaires sont fermés pour le moment.', 403);
    const body = await req.json().catch(() => ({}));
    const text = String(body.text || '').trim().slice(0, 1000);
    const author = String(body.author || '').trim().slice(0, 40) || 'Anonyme';
    if (!text) return fail('Le commentaire est vide.');
    if (blobs.length >= 100) return fail('Trop de commentaires sur ce film.');
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await store.setJSON(`${film}/${id}`, { id, author, profile: String(body.profile || '').slice(0, 20), text, ip, date: new Date().toISOString() });
    return Response.json({ ok: true });
  }
  if (req.method === 'DELETE') {
    const key = process.env.TMDB_API_KEY;
    if (!key || req.headers.get('x-admin') !== key) return fail('Suppression refusée : la clé de l’app doit être celle de Netlify.', 403);
    await store.delete(`${film}/${q.get('id') || ''}`);
    return Response.json({ ok: true });
  }
  const comments = await Promise.all(blobs.map(b => store.get(b.key, { type: 'json' })));
  return Response.json({ comments: comments.filter(Boolean).map(({ ip, ...c }) => c).sort((a, b) => a.id.localeCompare(b.id)) },
    { headers: { 'Cache-Control': 'no-store' } });
};
