// scripts/fetch-cast.mjs
//
// Ajoute à chaque film de public/data/movies.json la distribution principale
// (8 acteurs max : nom, personnage, photo) en interrogeant l'API gratuite TMDB.
//
// UTILISATION (depuis le dossier film-stocker) :
//   TMDB_API_KEY=ta_cle_ici node scripts/fetch-cast.mjs
//
// - Node 18+ requis. Même clé TMDB que pour fetch-tmdb.mjs
//   (le "jeton d'accès en lecture" ou la clé API classique, les deux marchent).
// - Les films qui ont déjà une distribution sont ignorés : tu peux relancer
//   le script s'il s'arrête en route, il reprend où il en était.
// - Une sauvegarde public/data/movies.json.cast.bak est faite au début.
// - Les films dont la correspondance TMDB est peu sûre sont listés dans
//   scripts/cast-a-verifier.json. Pour en corriger un : ajoute "tmdb_id": 123
//   (et "tmdb_media": "tv" pour une série) dans movies.json, supprime son
//   champ "cast", puis relance le script.

import fs from 'node:fs/promises';
import path from 'node:path';

const API_KEY = process.env.TMDB_API_KEY;
if (!API_KEY) {
  console.error('❌ Il manque la variable TMDB_API_KEY.');
  console.error('   Lance : TMDB_API_KEY=ta_cle_ici node scripts/fetch-cast.mjs');
  process.exit(1);
}

const BASE = process.env.TMDB_BASE || 'https://api.themoviedb.org/3';
const MOVIES_PATH = path.join(process.cwd(), 'public', 'data', 'movies.json');
const CHECK_PATH = path.join(process.cwd(), 'scripts', 'cast-a-verifier.json');
const MAX_CAST = 8;
const DELAY_MS = 250;
const MAX_RUNTIME_GAP = 8; // minutes d'écart tolérées entre ton fichier et TMDB

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function tmdbGet(route, params = {}) {
  const url = new URL(BASE + route);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const headers = {};
  if (API_KEY.length > 40) headers.Authorization = `Bearer ${API_KEY}`;
  else url.searchParams.set('api_key', API_KEY);

  for (let essai = 0; essai < 4; essai++) {
    const res = await fetch(url, { headers });
    if (res.status === 429) { await sleep(2000 * (essai + 1)); continue; }
    if (!res.ok) throw new Error(`TMDB ${res.status} pour ${route}`);
    await sleep(DELAY_MS);
    return res.json();
  }
  throw new Error(`TMDB trop sollicité pour ${route}`);
}

function minutesOf(length) {
  const m = /^(?:(\d+)h)?\s*(?:(\d+)\s*min)?/i.exec(length || '');
  if (!m) return null;
  const total = (+m[1] || 0) * 60 + (+m[2] || 0);
  return total || null;
}

// Cherche le bon film : parmi les premiers résultats, garde celui dont la durée
// colle le mieux à celle de movies.json.
async function findMovie(movie) {
  const wanted = minutesOf(movie.length);
  const media = movie.type === 'Série' ? 'tv' : 'movie';
  const medias = media === 'tv' ? ['tv', 'movie'] : ['movie', 'tv'];

  for (const kind of medias) {
    const search = await tmdbGet(`/search/${kind}`, {
      query: movie.name, language: 'fr-FR', include_adult: 'false',
    });
    const candidates = (search.results || []).slice(0, 5);
    if (!candidates.length) continue;

    if (kind === 'tv' || !wanted) {
      return { id: candidates[0].id, media: kind, sure: kind === media && !!candidates.length && (kind === 'tv') };
    }
    let best = null;
    for (const c of candidates) {
      const d = await tmdbGet(`/movie/${c.id}`, { language: 'fr-FR' });
      const gap = d.runtime ? Math.abs(d.runtime - wanted) : 999;
      if (!best || gap < best.gap) best = { id: c.id, media: 'movie', gap, title: d.title, runtime: d.runtime };
      if (gap <= 2) break;
    }
    return { ...best, sure: best.gap <= MAX_RUNTIME_GAP };
  }
  return null;
}

function cleanCharacter(raw) {
  if (!raw) return '';
  const voice = /\((voice|voix)[^)]*\)/i.test(raw);
  let c = raw.replace(/\((voice|voix|uncredited|non crédité|credit)[^)]*\)/gi, '').split(' / ')[0].trim();
  if (voice && c) c += ' (voix)';
  return c;
}

async function getCast(id, media) {
  if (media === 'tv') {
    const data = await tmdbGet(`/tv/${id}/aggregate_credits`, { language: 'fr-FR' });
    return (data.cast || []).slice(0, MAX_CAST).map(p => ({
      a: p.name, c: cleanCharacter(p.roles?.[0]?.character), p: p.profile_path || '',
    }));
  }
  const data = await tmdbGet(`/movie/${id}/credits`, { language: 'fr-FR' });
  return (data.cast || []).slice(0, MAX_CAST).map(p => ({
    a: p.name, c: cleanCharacter(p.character), p: p.profile_path || '',
  }));
}

async function main() {
  const raw = await fs.readFile(MOVIES_PATH, 'utf-8');
  await fs.writeFile(MOVIES_PATH + '.cast.bak', raw, 'utf-8');
  const movies = JSON.parse(raw);
  let aVerifier = [];
  try { aVerifier = JSON.parse(await fs.readFile(CHECK_PATH, 'utf-8')); } catch {}

  const save = async () => {
    await fs.writeFile(MOVIES_PATH, JSON.stringify(movies, null, 2), 'utf-8');
    await fs.writeFile(CHECK_PATH, JSON.stringify(aVerifier, null, 2), 'utf-8');
  };

  let n = 0;
  for (const [i, movie] of movies.entries()) {
    if (Array.isArray(movie.cast) && movie.cast.length) continue;
    process.stdout.write(`[${i + 1}/${movies.length}] ${movie.name}... `);
    try {
      let found;
      if (movie.tmdb_id) found = { id: movie.tmdb_id, media: movie.tmdb_media || 'movie', sure: true };
      else found = await findMovie(movie);
      if (!found) { console.log('introuvable'); aVerifier.push({ name: movie.name, raison: 'introuvable sur TMDB' }); continue; }

      const cast = await getCast(found.id, found.media);
      movie.tmdb_id = found.id;
      movie.tmdb_media = found.media;
      movie.cast = cast;
      console.log(cast.length ? `${cast.length} acteurs` : 'distribution vide');
      if (!found.sure || !cast.length) {
        aVerifier = aVerifier.filter(x => x.name !== movie.name);
        aVerifier.push({
          name: movie.name, tmdb_id: found.id, tmdb_media: found.media,
          titre_tmdb: found.title || null, duree_fichier: movie.length || null,
          duree_tmdb: found.runtime || null,
          raison: cast.length ? 'correspondance peu sûre' : 'distribution vide',
        });
      }
    } catch (e) {
      console.log('erreur : ' + e.message);
    }
    if (++n % 20 === 0) await save();
  }
  await save();
  console.log(`\nTerminé. ${aVerifier.length} film(s) à vérifier dans scripts/cast-a-verifier.json`);
}

main();
