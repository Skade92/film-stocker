// scripts/fetch-english-titles.mjs
//
// Ajoute à chaque film de public/data/movies.json :
//   - title_en   : son titre anglais (ex. « Le Roi Lion » -> « The Lion King »)
//   - title_orig : son titre d'origine, seulement s'il est en lettres latines et différent
//                  (ex. un film espagnol ou italien)
// La recherche du site trouve alors un film aussi bien par son titre français
// que par son titre anglais ou d'origine.
//
// PRÉREQUIS : Node 18+ et la même clé TMDB que pour fetch-cast.mjs.
//
// UTILISATION (à la racine du projet) :
//   TMDB_API_KEY=ta_cle_ici node scripts/fetch-english-titles.mjs
//
// - Les films qui ont déjà un title_en sont ignorés : tu peux relancer le script après
//   avoir ajouté de nouveaux films, il ne traitera que les nouveaux.
//   Pour tout refaire : node scripts/fetch-english-titles.mjs --force
// - Il vérifie que le tmdb_id correspond bien au film (titre + durée) avant d'écrire quoi que ce soit.
// - Il utilise le tmdb_id déjà présent dans movies.json (donc pas de risque de se tromper de film).
//   Les films sans tmdb_id ou introuvables sont listés dans scripts/titres-a-verifier.json.
// - Une sauvegarde est faite dans public/data/movies.json.titles.bak avant d'écrire.
// - Compte ~3 minutes pour ~700 films.

import fs from 'node:fs/promises';
import path from 'node:path';
import { evaluate } from './tmdb-check.mjs';

const API_KEY = process.env.TMDB_API_KEY;
if (!API_KEY) {
  console.error('❌ Il manque la variable TMDB_API_KEY.');
  console.error('   Lance : TMDB_API_KEY=ta_cle_ici node scripts/fetch-english-titles.mjs');
  process.exit(1);
}

const FORCE = process.argv.includes('--force');
const BASE = process.env.TMDB_BASE || 'https://api.themoviedb.org/3';
const MOVIES_PATH = path.join(process.cwd(), 'public', 'data', 'movies.json');
const CHECK_PATH = path.join(process.cwd(), 'scripts', 'titres-a-verifier.json');
const DELAY_MS = 250;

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

// Pour comparer des titres sans tenir compte des accents, majuscules et ponctuation
const norm = s => (s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

async function main() {
  const raw = await fs.readFile(MOVIES_PATH, 'utf-8');
  await fs.writeFile(MOVIES_PATH + '.titles.bak', raw, 'utf-8');
  const movies = JSON.parse(raw);
  let aVerifier = [];

  const save = async () => {
    await fs.writeFile(MOVIES_PATH, JSON.stringify(movies, null, 2), 'utf-8');
    await fs.writeFile(CHECK_PATH, JSON.stringify(aVerifier, null, 2), 'utf-8');
  };

  let done = 0, n = 0;
  for (const [i, movie] of movies.entries()) {
    if (movie.title_en && !FORCE) continue;
    process.stdout.write(`[${i + 1}/${movies.length}] ${movie.name}... `);

    if (!movie.tmdb_id) {
      console.log('pas de tmdb_id');
      aVerifier.push({ name: movie.name, raison: 'pas de tmdb_id dans movies.json' });
      continue;
    }
    const media = movie.tmdb_media || (movie.type === 'Série' ? 'tv' : 'movie');
    try {
      const data = await tmdbGet(`/${media}/${movie.tmdb_id}`, { language: 'en-US' });
      if (!movie.tmdb_verifie) {
        // garde-fou : l'id pointe-t-il bien vers CE film ? (titre français + durée)
        const fr = await tmdbGet(`/${media}/${movie.tmdb_id}`, { language: 'fr-FR' });
        if (!evaluate(movie, fr, media).ok) {
          console.log(`⚠️  ne correspond pas (TMDB : « ${fr.title || fr.name} »)`);
          aVerifier.push({ name: movie.name, tmdb_id: movie.tmdb_id, raison: `l'id est « ${fr.title || fr.name} » : lance d'abord node scripts/verify-tmdb-ids.mjs` });
          continue;
        }
      }
      const en = ((media === 'tv' ? data.name : data.title) || '').trim();
      const orig = ((media === 'tv' ? data.original_name : data.original_title) || '').trim();
      if (!en) {
        console.log('pas de titre');
        aVerifier.push({ name: movie.name, tmdb_id: movie.tmdb_id, raison: 'TMDB ne renvoie pas de titre' });
        continue;
      }
      movie.title_en = en;
      if (orig && /[A-Za-z]/.test(orig) && norm(orig) !== norm(en) && norm(orig) !== norm(movie.name)) {
        movie.title_orig = orig;
      } else {
        delete movie.title_orig;
      }
      console.log(en + (movie.title_orig ? `  (orig. : ${movie.title_orig})` : ''));
      done++;
    } catch (e) {
      console.log('erreur : ' + e.message);
      aVerifier.push({ name: movie.name, tmdb_id: movie.tmdb_id, raison: e.message });
    }
    if (++n % 20 === 0) await save();
  }
  await save();
  console.log(`\nTerminé : ${done} titre(s) ajouté(s), ${aVerifier.length} film(s) à vérifier dans scripts/titres-a-verifier.json`);
}

main();
