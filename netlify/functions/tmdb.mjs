// Filmographie d'un acteur et fiche d'un film, sans exposer la clé TMDB au navigateur.
const GENRES = { 28: 'Action', 12: 'Aventure', 16: 'Animation', 35: 'Comédie', 80: 'Policier', 99: 'Documentaire',
  18: 'Drame', 10751: 'Enfantin', 14: 'Fantastique', 36: 'Histoire', 27: 'Horreur', 10402: 'Comédie musicale',
  9648: 'Thriller', 10749: 'Romance', 878: 'Science-Fiction', 53: 'Thriller', 10752: 'Guerre', 37: 'Aventure' };
const IMG = 'https://image.tmdb.org/t/p/w500';

async function tmdb(route, params = {}) {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new Error('Clé TMDB absente dans les réglages Netlify.');
  const headers = {};
  if (key.length > 40) headers.Authorization = `Bearer ${key}`; else params.api_key = key;
  const res = await fetch(`https://api.themoviedb.org/3${route}?${new URLSearchParams(params)}`, { headers });
  if (!res.ok) throw new Error(`TMDB a répondu ${res.status}.`);
  return res.json();
}

async function filmography(name, photo) {
  const { results } = await tmdb('/search/person', { query: name, include_adult: 'false' });
  if (!results.length) return { films: [] };
  const person = results.find(p => photo && p.profile_path === photo) || results[0];
  const { cast } = await tmdb(`/person/${person.id}/movie_credits`, { language: 'fr-FR' });
  const films = new Map();
  cast.sort((a, b) => b.vote_count - a.vote_count).forEach(c => {
    if (!c.poster_path || !c.release_date || films.has(c.id)) return;
    if ((c.genre_ids || []).some(g => g === 99 || g === 10770)) return;
    if (/\b(self|himself|herself)\b|uncredited/i.test(c.character || '')) return;
    films.set(c.id, { id: c.id, name: c.title, poster: c.poster_path, annee: c.release_date.slice(0, 4), role: c.character || '' });
  });
  return { films: [...films.values()].slice(0, 40) };
}

async function film(id) {
  const d = await tmdb(`/movie/${id}`, { language: 'fr-FR', append_to_response: 'credits,videos,translations', include_video_language: 'fr,en' });
  const ids = d.genres.map(g => g.id);
  const rank = v => (v.type !== 'Trailer') * 4 + (v.iso_639_1 !== 'fr') * 2 + !v.official;
  const video = d.videos.results.filter(v => v.site === 'YouTube').sort((a, b) => rank(a) - rank(b))[0];
  const en = d.translations.translations.find(t => t.iso_639_1 === 'en');
  const m = d.runtime || 0;
  return {
    name: d.title,
    length: m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}min` : m ? `${m}min` : '',
    type: ids.includes(16) ? 'Dessin Animé' : 'Film',
    genre: [...new Set(ids.map(i => GENRES[i]).filter(Boolean))].join(' / '),
    trailer_url: video ? `https://www.youtube.com/watch?v=${video.key}` : '',
    intrigue: d.overview || '',
    cast: d.credits.cast.slice(0, 8).map(c => ({ a: c.name, c: c.character || '', p: c.profile_path || '' })),
    title_en: (en && en.data.title) || (d.original_language === 'en' ? d.original_title : ''),
    image_url: d.poster_path ? IMG + d.poster_path : '',
  };
}

export default async req => {
  const q = new URL(req.url).searchParams;
  try {
    const id = q.get('film');
    if (id && !/^\d+$/.test(id)) throw new Error('Film inconnu.');
    const out = id ? await film(id) : await filmography((q.get('acteur') || '').slice(0, 100), q.get('photo'));
    return Response.json(out, { headers: { 'Cache-Control': 'public, max-age=86400' } });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
};
