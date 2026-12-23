// Emplacement des DVD signalé par les visiteurs : un enregistrement par film.
import { store, ipOf, settings, refused } from '../shared/guard.mjs';

const fail = (error, status = 400) => Response.json({ error }, { status });

export default async (req, context) => {
  const film = new URL(req.url).searchParams.get('film') || '';
  if (!/^[a-z0-9-]{1,120}$/.test(film)) return fail('Film inconnu.');
  const data = store('emplacements');
  if (req.method === 'POST') {
    const ip = ipOf(req, context);
    if ((await settings()).bans.includes(ip)) return refused();
    const { place } = await req.json().catch(() => ({}));
    // '' = le DVD n'est plus à sa place, nouvel endroit inconnu
    if (place !== '' && !/^[1-6]-(haut|milieu|bas)$/.test(place)) return fail('Emplacement invalide.');
    await data.setJSON(film, { place, ip, date: new Date().toISOString() });
    return Response.json({ ok: true });
  }
  const saved = await data.get(film, { type: 'json' });
  return Response.json({ place: saved ? saved.place : null }, { headers: { 'Cache-Control': 'no-store' } });
};
