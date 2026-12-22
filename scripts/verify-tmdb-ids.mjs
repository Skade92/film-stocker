// scripts/verify-tmdb-ids.mjs
//
// Vérifie que chaque film de public/data/movies.json est relié au BON film TMDB
// (ex. « Dune 2 » qui pointait vers « Princess Diaries 2 »), et corrige ce qui peut l'être.
//
// À LANCER AVANT fetch-english-titles.mjs et fetch-cast.mjs.
//
// UTILISATION (à la racine du projet) :
//   TMDB_API_KEY=ta_cle_ici node scripts/verify-tmdb-ids.mjs
//   Options : --simulation (n'écrit rien dans movies.json)   --force (revérifie aussi les films déjà validés)
//
// Pour chaque film :
//   1. tmdb_id présent : on compare le titre français ET la durée avec ceux de TMDB.
//      Si ça colle -> le film est marqué "tmdb_verifie": true (il sera ignoré aux prochains lancements).
//   2. Pas d'id, ou id qui ne colle pas : on cherche le film par son nom ; si UN seul candidat colle
//      (titre + durée), l'id est corrigé, title_en / title_orig sont refaits et "cast" est effacé
//      (relance ensuite fetch-cast.mjs pour le remplir correctement).
//   3. Sinon, le film va dans scripts/titres-a-verifier.json avec les candidats trouvés.
//      Pour le corriger à la main : mets le bon "tmdb_id" et "tmdb_media" dans movies.json, ajoute
//      "tmdb_verifie": true, et efface "title_en" et "cast" de ce film.
// Deux films qui pointent vers le même film TMDB sont aussi signalés (l'un des deux est faux).
//
// Sauvegarde : movies.json.ids.bak. Journal des corrections : scripts/ids-corriges.json.

import fs from 'node:fs/promises';
import path from 'node:path';
import { evaluate, describe, norm } from './tmdb-check.mjs';

const API_KEY = process.env.TMDB_API_KEY;
if (!API_KEY) {
  console.error('❌ Il manque la variable TMDB_API_KEY.');
  console.error('   Lance : TMDB_API_KEY=ta_cle_ici node scripts/verify-tmdb-ids.mjs');
  process.exit(1);
}
const FORCE = process.argv.includes('--force');
const DRY = process.argv.includes('--simulation');
const BASE = process.env.TMDB_BASE || 'https://api.themoviedb.org/3';
const MOVIES_PATH = path.join(process.cwd(), 'public', 'data', 'movies.json');
const CHECK_PATH = path.join(process.cwd(), 'scripts', 'titres-a-verifier.json');
const LOG_PATH = path.join(process.cwd(), 'scripts', 'ids-corriges.json');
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
    await sleep(250);
    return res.json();
  }
  throw new Error(`TMDB trop sollicité pour ${route}`);
}

const link = (media, id) => `https://www.themoviedb.org/${media}/${id}`;

// Candidats TMDB pour un film, du plus probable au moins probable
async function candidates(movie) {
  const medias = movie.type === 'Série' ? ['tv', 'movie'] : ['movie', 'tv'];
  for (const media of medias) {
    const res = await tmdbGet(`/search/${media}`, { query: movie.name, language: 'fr-FR', include_adult: 'false' });
    if (!res.results?.length) continue;
    const list = [];
    for (const r of res.results.slice(0, 6)) {
      const d = await tmdbGet(`/${media}/${r.id}`, { language: 'fr-FR' });
      const v = evaluate(movie, d, media);
      list.push({ id: r.id, media, ...describe(d, media), duree_min: v.runtime, score: +v.score.toFixed(2),
        ecart_min: v.diff, colle: v.ok, lien: link(media, r.id) });
    }
    return list;
  }
  return [];
}

async function englishTitles(movie, media) {
  const d = await tmdbGet(`/${media}/${movie.tmdb_id}`, { language: 'en-US' });
  const en = ((media === 'tv' ? d.name : d.title) || '').trim();
  const orig = ((media === 'tv' ? d.original_name : d.original_title) || '').trim();
  if (en) movie.title_en = en; else delete movie.title_en;
  if (orig && /[A-Za-z]/.test(orig) && norm(orig) !== norm(en) && norm(orig) !== norm(movie.name)) movie.title_orig = orig;
  else delete movie.title_orig;
}

async function main() {
  const raw = await fs.readFile(MOVIES_PATH, 'utf-8');
  if (!DRY) await fs.writeFile(MOVIES_PATH + '.ids.bak', raw, 'utf-8');
  const movies = JSON.parse(raw);
  const review = [];
  const fixed = [];
  const save = async () => {
    if (!DRY) await fs.writeFile(MOVIES_PATH, JSON.stringify(movies, null, 2), 'utf-8');
    await fs.writeFile(CHECK_PATH, JSON.stringify(review, null, 2), 'utf-8');
    await fs.writeFile(LOG_PATH, JSON.stringify(fixed, null, 2), 'utf-8');
  };

  let n = 0;
  for (const [i, movie] of movies.entries()) {
    if (movie.tmdb_verifie && !FORCE) continue;
    process.stdout.write(`[${i + 1}/${movies.length}] ${movie.name}... `);
    try {
      let reason = 'pas de tmdb_id dans movies.json';
      if (movie.tmdb_id) {
        const media = movie.tmdb_media || (movie.type === 'Série' ? 'tv' : 'movie');
        const d = await tmdbGet(`/${media}/${movie.tmdb_id}`, { language: 'fr-FR' });
        const v = evaluate(movie, d, media);
        if (v.ok) { movie.tmdb_verifie = true; console.log('ok'); continue; }
        const { titre, annee } = describe(d, media);
        reason = `l'id ${movie.tmdb_id} est « ${titre} » (${annee}${v.runtime ? ', ' + v.runtime + ' min' : ''}), ça ne correspond pas`;
      }
      const list = await candidates(movie);
      const good = list.filter(c => c.colle)
        .map(c => ({ ...c, rang: c.score + (c.ecart_min === null ? 0 : (6 - Math.min(c.ecart_min, 6)) / 20) }))
        .sort((a, b) => b.rang - a.rang);
      if (good.length && (good.length === 1 || good[0].rang - good[1].rang >= 0.1)) {
        const best = good[0];
        fixed.push({ name: movie.name, avant: movie.tmdb_id || null, apres: best.id, titre_tmdb: best.titre, lien: best.lien });
        movie.tmdb_id = best.id;
        movie.tmdb_media = best.media;
        movie.tmdb_verifie = true;
        delete movie.cast;
        await englishTitles(movie, best.media);
        console.log(`corrigé -> ${best.titre} (${best.annee})`);
      } else {
        review.push({ name: movie.name, raison: reason + (good.length > 1 ? ' ; plusieurs candidats possibles' : ' ; aucun candidat sûr'),
          candidats: list.slice(0, 4) });
        console.log('à vérifier');
      }
    } catch (e) {
      review.push({ name: movie.name, raison: e.message });
      console.log('erreur : ' + e.message);
    }
    if (++n % 20 === 0) await save();
  }

  // Deux films différents reliés au même film TMDB : l'un des deux est forcément faux
  const byId = new Map();
  for (const m of movies) if (m.tmdb_id) byId.set(m.tmdb_id + m.tmdb_media, [...(byId.get(m.tmdb_id + m.tmdb_media) || []), m]);
  for (const group of byId.values()) {
    if (group.length < 2) continue;
    const names = group.map(m => `« ${m.name} »`).join(' et ');
    for (const m of group) {
      if (!review.some(r => r.name === m.name)) review.push({ name: m.name, raison: `même film TMDB (id ${m.tmdb_id}) que ${names} : l'un des deux est faux`, lien: link(m.tmdb_media || 'movie', m.tmdb_id) });
    }
  }

  await save();
  console.log(`\nTerminé : ${fixed.length} id corrigé(s) (scripts/ids-corriges.json), ${review.length} film(s) à vérifier (scripts/titres-a-verifier.json).`);
  if (fixed.length) console.log('Relance ensuite : node scripts/fetch-cast.mjs  (les films corrigés n\'ont plus d\'acteurs)');
}

main();
