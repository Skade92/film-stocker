// scripts/tmdb-check.mjs — fonctions communes : « ce film TMDB est-il bien celui de movies.json ? »
// On compare le titre français (avec « 2 » = « II » = « Deuxième »…) ET la durée du film.

const STOP = new Set(['the', 'of', 'a', 'an', 'and', 'le', 'la', 'les', 'l', 'de', 'du', 'des', 'et', 'un', 'une',
  'd', 'in', 'to', 'au', 'aux', 'en']);
const NUMS = { two: '2', deux: '2', deuxieme: '2', ii: '2', three: '3', trois: '3', troisieme: '3', iii: '3',
  four: '4', quatre: '4', quatrieme: '4', iv: '4', five: '5', cinq: '5', six: '6', vi: '6' };

export const norm = s => (s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const tokens = s => new Set(norm(s).split(' ').filter(Boolean).map(w => NUMS[w] || w).filter(w => !STOP.has(w)));

// « 1h35min », « 2h », « 1H47min », « 45min » -> minutes ; null si absente (« N/A (Série) »)
export function parseLength(str) {
  const t = String(str || '').match(/^\s*(?:(\d+)\s*h)?\s*(\d+)?/i);
  return (Number(t?.[1] || 0) * 60 + Number(t?.[2] || 0)) || null;
}

// Ressemblance de deux titres, de 0 à 1. Un « 2 » qui manque d'un côté divise le score.
export function similarity(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  const inter = [...A].filter(w => B.has(w)).length;
  let s = Math.max(inter / (A.size + B.size - inter), inter === Math.min(A.size, B.size) ? 0.75 : 0);
  const digits = S => [...S].filter(w => /^\d+$/.test(w)).sort().join();
  if (digits(A) !== digits(B)) s *= 0.4;
  return s;
}

// details = réponse TMDB (en français) de /movie/ID ou /tv/ID
export function evaluate(movie, details, media) {
  const titles = [details.title, details.name, details.original_title, details.original_name];
  const score = Math.max(0, ...titles.filter(Boolean).map(t => similarity(movie.name, t)));
  const runtime = media === 'tv' ? details.episode_run_time?.[0] : details.runtime;
  const mine = parseLength(movie.length);
  const diff = mine && runtime ? Math.abs(mine - runtime) : null;
  const ok = score >= 0.6 || (score >= 0.2 && diff !== null && diff <= 6) || (score > 0 && diff !== null && diff <= 2);
  return { ok, score, diff, runtime: runtime || null };
}

export const describe = (d, media) => ({
  titre: (media === 'tv' ? d.name : d.title) || '',
  annee: ((media === 'tv' ? d.first_air_date : d.release_date) || '').slice(0, 4),
});
