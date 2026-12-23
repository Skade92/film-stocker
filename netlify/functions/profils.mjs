// Comptes de la famille : épingles, notes en étoiles et notes perso. Sans mot de passe.
import { getStore } from '@netlify/blobs';
import { ipOf, settings, log, refused } from '../shared/guard.mjs';

const NAMES = ['Clovis', 'Thais', 'Arthus', 'Isaure', 'Alix', 'Julie', 'Jean-Philippe'];
const empty = () => ({ pins: [], ratings: {}, notes: {}, share: false });

export default async (req, context) => {
  const store = getStore({ name: 'profils', consistency: 'strong' });
  if (req.method === 'POST') {
    const ip = ipOf(req, context);
    if ((await settings()).bans.includes(ip)) return refused();
    const b = await req.json().catch(() => ({}));
    if (!NAMES.includes(b.name) || (b.film !== undefined && !/^[a-z0-9-]{1,120}$/.test(b.film))) {
      return Response.json({ error: 'Demande refusée.' }, { status: 400 });
    }
    const p = (await store.get(b.name, { type: 'json' })) || empty();
    if (typeof b.share === 'boolean') p.share = b.share;
    if (b.film) {
      if (typeof b.pin === 'boolean') p.pins = [...p.pins.filter(f => f !== b.film), ...(b.pin ? [b.film] : [])];
      if (Number.isInteger(b.rating) && b.rating >= 0 && b.rating <= 5) {
        if (b.rating) p.ratings[b.film] = b.rating; else delete p.ratings[b.film];
      }
      if (typeof b.note === 'string') {
        if (b.note.trim()) p.notes[b.film] = b.note.trim().slice(0, 1000); else delete p.notes[b.film];
      }
    }
    await store.setJSON(b.name, p);
    if (b.film) {
      const [type, what] = typeof b.pin === 'boolean' ? ['pin', b.pin ? 'a épinglé' : 'a retiré l’épingle']
        : b.rating !== undefined ? ['rating', `a noté ${b.rating}/5`] : ['note', 'a modifié sa note perso'];
      await log({ type, what, name: b.name, film: b.film, ip });
    }
    return Response.json({ ok: true });
  }
  const me = new URL(req.url).searchParams.get('moi');
  const profiles = {};
  for (const name of NAMES) {
    const p = (await store.get(name, { type: 'json' })) || empty();
    if (name !== me && !p.share) p.notes = {}; // notes perso : seulement si la personne les partage
    profiles[name] = p;
  }
  return Response.json({ profiles }, { headers: { 'Cache-Control': 'no-store' } });
};
