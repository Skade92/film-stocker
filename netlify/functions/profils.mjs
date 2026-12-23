// Comptes de la famille : épingles, notes en étoiles et notes perso. Sans mot de passe.
import { getStore } from '@netlify/blobs';

const NAMES = ['Clovis', 'Thais', 'Arthus', 'Isaure', 'Alix', 'Julie', 'Jean-Philippe'];
const empty = () => ({ pins: [], ratings: {}, notes: {}, share: false });

export default async req => {
  const store = getStore({ name: 'profils', consistency: 'strong' });
  if (req.method === 'POST') {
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
