// Comptes de la famille : épingles, notes en étoiles, notes perso et surnoms perso. Sans mot de passe.
import { getStore } from '@netlify/blobs';
import { ipOf, settings, log, refused } from '../shared/guard.mjs';

const NAMES = ['Clovis', 'Thais', 'Arthus', 'Isaure', 'Alix', 'Julie', 'Jean-Philippe'];
const empty = () => ({ pins: [], ratings: {}, notes: {}, share: false, sharePins: true, shareRatings: true, display: '', pfp: '', nicks: {} });

export default async (req, context) => {
  const store = getStore({ name: 'profils', consistency: 'strong' });
  if (req.method === 'POST') {
    const ip = ipOf(req, context);
    if ((await settings()).bans.includes(ip)) return refused();
    const b = await req.json().catch(() => ({}));
    const isFilm = f => typeof f === 'string' && /^[a-z0-9-]{1,120}$/.test(f);
    if (!NAMES.includes(b.name) || (b.film !== undefined && !isFilm(b.film))
      || (b.films !== undefined && !(Array.isArray(b.films) && b.films.length && b.films.length <= 80 && b.films.every(isFilm)
        && typeof b.nick === 'string' && b.nick.trim()))) {
      return Response.json({ error: 'Demande refusée.' }, { status: 400 });
    }
    const p = (await store.get(b.name, { type: 'json' })) || empty();
    for (const k of ['share', 'sharePins', 'shareRatings']) if (typeof b[k] === 'boolean') p[k] = b[k];
    if (typeof b.pfp === 'string' && (b.pfp === '' || (b.pfp.length < 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.pfp)))) p.pfp = b.pfp;
    if (typeof b.display === 'string') {
      const wanted = b.display.trim().slice(0, 20), low = wanted.toLowerCase();
      for (const other of NAMES.filter(n => n !== b.name)) {
        const o = await store.get(other, { type: 'json' });
        if (low && [other, o?.display, 'Anonyme'].some(n => n && n.toLowerCase() === low)) {
          return Response.json({ error: 'Ce nom est déjà pris.' }, { status: 400 });
        }
      }
      p.display = wanted;
    }
    if (b.film) {
      if (typeof b.pin === 'boolean') p.pins = [...p.pins.filter(f => f !== b.film), ...(b.pin ? [b.film] : [])];
      if (Number.isInteger(b.rating) && b.rating >= 0 && b.rating <= 5) {
        if (b.rating) p.ratings[b.film] = b.rating; else delete p.ratings[b.film];
      }
      if (typeof b.note === 'string') {
        if (b.note.trim()) p.notes[b.film] = b.note.trim().slice(0, 1000); else delete p.notes[b.film];
      }
    }
    if (b.films) { // surnoms perso : le même pour un film ou pour toute sa saga, en un seul envoi
      const nick = b.nick.trim().slice(0, 40), low = nick.toLowerCase();
      p.nicks = p.nicks || {};
      for (const f of b.films) {
        const rest = (p.nicks[f] || []).filter(n => n.toLowerCase() !== low);
        const list = b.remove ? rest : [...rest, nick].slice(-20);
        if (list.length) p.nicks[f] = list; else delete p.nicks[f];
      }
    }
    await store.setJSON(b.name, p);
    if (b.films) await log({ type: 'nick', what: b.remove ? 'a retiré un surnom perso de' : 'a ajouté un surnom perso à', name: b.name, film: b.films[0], ip });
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
    const p = { ...empty(), ...(await store.get(name, { type: 'json' })) };
    if (name !== me && p.sharePins === false) p.pins = [];
    if (name !== me && p.shareRatings === false) p.ratings = {};
    if (name !== me && !p.share) p.notes = {}; // notes perso : seulement si la personne les partage
    if (name !== me) p.nicks = {}; // surnoms perso : jamais envoyés aux autres comptes
    profiles[name] = p;
  }
  return Response.json({ profiles }, { headers: { 'Cache-Control': 'no-store' } });
};
