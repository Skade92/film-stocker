// scripts/fix-cast.mjs
//
// Complète la distribution des films qui n'en ont pas, et corrige ceux dont
// le mauvais film TMDB avait été choisi (liste RESET plus bas).
//
// UTILISATION (depuis le dossier film-stocker) :
//   TMDB_API_KEY=ton_jeton node scripts/fix-cast.mjs
//
// - Sauvegarde d'abord public/data/movies.json en movies.json.fix.bak
// - Les films toujours sans distribution sont listés dans
//   scripts/cast-restants.json (avec la raison), pour les traiter à la main.
// - Prudence : une correspondance dont la durée s'écarte de plus de 12 minutes
//   de celle de ton fichier n'est PAS appliquée, elle est seulement signalée.

import fs from 'node:fs/promises';
import path from 'node:path';

const API_KEY = process.env.TMDB_API_KEY;
if (!API_KEY) {
  console.error('❌ Il manque la variable TMDB_API_KEY.');
  console.error('   Lance : TMDB_API_KEY=ton_jeton node scripts/fix-cast.mjs');
  process.exit(1);
}

const BASE = process.env.TMDB_BASE || 'https://api.themoviedb.org/3';
const MOVIES_PATH = path.join(process.cwd(), 'public', 'data', 'movies.json');
const REST_PATH = path.join(process.cwd(), 'scripts', 'cast-restants.json');
const MAX_CAST = 8;
const DELAY_MS = 250;
const MAX_GAP = 12;

// Nom exact dans movies.json -> titre à chercher sur TMDB (+ année de sortie)
const OVERRIDES = {
  // --- films sans distribution ---
  "1976 - L'aile ou la cuisse": { q: "L'Aile ou la Cuisse", y: 1976 },
  "Arsène Lupin, gentleman cambrioleur": { q: "Arsène Lupin gentleman cambrioleur" },
  "Asterix et le domaine des Dieux": { q: "Astérix : Le Domaine des dieux", y: 2014 },
  "Astérix et Obélix, les 12 travaux d'Astérix": { q: "Les Douze Travaux d'Astérix", y: 1976 },
  "Barbie dans l'espace": { q: "Barbie : Aventure dans les étoiles", y: 2016 },
  "Barbie Espion": { q: "Barbie : Agent secret", y: 2016 },
  "Barbie et le club hippique": { q: "Barbie et ses sœurs au club hippique", y: 2017 },
  "Barbie et les chiots": { q: "Barbie et ses sœurs : La grande aventure des chiots", y: 2015 },
  "Harry Potter 3 - et le Prisonnier d'Askaban": { q: "Harry Potter et le Prisonnier d'Azkaban", y: 2004 },
  "Harry Potter 6 - et le Prince de sang mêlé": { q: "Harry Potter et le Prince de sang-mêlé", y: 2009 },
  "L'âge de glace et la chasse aux oeufs": { q: "Ice Age: The Great Egg-Scapade", y: 2016 },
  "La Belle et la Bête 2017": { q: "La Belle et la Bête", y: 2017 },
  "La fée Clochette et la créature légendaire": { q: "Tinker Bell and the Legend of the NeverBeast", y: 2014 },
  "La fée clochette et les pirates": { q: "Clochette et la fée pirate", y: 2014 },
  "La planète aux 20 trésors": { q: "La Planète au trésor : Un nouvel univers", y: 2002 },
  "Le monde de Narnia - Ch1": { q: "Le Monde de Narnia : Chapitre 1 - Le Lion, la Sorcière blanche et l'Armoire magique", y: 2005 },
  "Le monde de Narnia - Ch2": { q: "Le Monde de Narnia : Chapitre 2 - Le Prince Caspian", y: 2008 },
  "Le monde de Narnia - Ch3": { q: "Le Monde de Narnia : Chapitre 3 - L'Odyssée du Passeur d'aurore", y: 2010 },
  "Le Soldat (Laser Mission)": { q: "Laser Mission", y: 1990 },
  "Le Substitut 2 : La Vengeance": { q: "The Substitute 2: School's Out", y: 1998 },
  "Les chimpanzés dans l'espace": { q: "Les Chimpanzés de l'espace", y: 2008 },
  "Mickey et les 3 mousquetaires": { q: "Mickey, Donald, Dingo : Les Trois Mousquetaires", y: 2004 },
  "Mickey et les méchants": { q: "Mickey's House of Villains", y: 2002 },
  "Monsieur Popper et ses Pingouins": { q: "Mr. Popper's Penguins", y: 2011 },
  "Monstre Academy": { q: "Monstres Academy", y: 2013 },
  "Monstre and Cie": { q: "Monstres et Cie", y: 2001 },
  "Percy Jackson et la mer des monstres": { q: "Percy Jackson : La Mer des monstres", y: 2013 },
  "Percy Jackson et le voleur de foudre": { q: "Percy Jackson : Le Voleur de foudre", y: 2010 },
  "Scooby Doo et les Kiss": { q: "Scooby-Doo! and KISS: Rock and Roll Mystery", y: 2015 },
  "Scooby Doo et le pilote fantôme": { q: "Scooby-Doo et le Pilote fantôme" },
  "Snowden (2016)": { q: "Snowden", y: 2016 },
  "Tintin le film": { q: "Les Aventures de Tintin : Le Secret de la Licorne", y: 2011 },
  "Tout en Haut du Monde (2015)": { q: "Tout en haut du monde", y: 2015 },
  "Winx Club le film le secret du royaume perdu": { q: "Winx Club : Le Secret du royaume perdu", y: 2007 },

  // --- mauvais film TMDB choisi la première fois : on refait ---
  "Inception": { q: "Inception", y: 2010, reset: true },
  "World War Z": { q: "World War Z", y: 2013, reset: true },
  "Venom 2": { q: "Venom : Let There Be Carnage", y: 2021, reset: true },
  "Annie": { q: "Annie", y: 2014, reset: true },
  "Bad Boys 2": { q: "Bad Boys II", y: 2003, reset: true },
  "Basic": { q: "Basic", y: 2003, reset: true },
  "Daredevil": { q: "Daredevil", y: 2003, reset: true },
  "Casper": { q: "Casper", y: 1995, reset: true },
  "Fast & Furious": { q: "Fast & Furious", y: 2009, reset: true },
  "Les Croods": { q: "Les Croods", y: 2013, reset: true },
  "Le Grinch": { q: "Le Grinch", y: 2000, reset: true },
  "Kings": { q: "Kings", y: 2017, reset: true },
  "Snoopy": { q: "Snoopy et les Peanuts", y: 2015, reset: true },
  "Il était une fois": { q: "Il était une fois", y: 2007, reset: true },
  "Un automne à New York": { q: "Un automne à New York", y: 2000, reset: true },
  "SOS Fantômes": { q: "SOS Fantômes", y: 1984, reset: true },
  "Le Substitut": { q: "Le Substitut", y: 1996, reset: true },
  "Pour un garçon": { q: "Pour un garçon", y: 2002, reset: true },
  "Smile": { q: "Smile", y: 2022, reset: true },
  "Tom et Jerry": { q: "Tom et Jerry", y: 2021, reset: true },
  "Harry Potter 7 - et les Reliques de la Mort 2": { q: "Harry Potter et les Reliques de la Mort - 2ème partie", y: 2011, reset: true },
  "Bloodsport": { q: "Bloodsport", y: 1988, reset: true },
  "En pleine tempête": { q: "En pleine tempête", y: 2016, reset: true },
  "Dune": { q: "Dune", y: 2021, reset: true },
  "F1": { q: "F1", y: 2025, reset: true },
};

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

// "1h42", "2h", "1h49min", "45min", "1H47min" -> minutes
function minutesOf(length) {
  const s = String(length || '');
  const h = /(\d+)\s*h/i.exec(s);
  const m = /h\s*(\d+)|^(\d+)\s*min/i.exec(s);
  const total = (h ? +h[1] * 60 : 0) + (m ? +(m[1] || m[2]) : 0);
  return total || null;
}

function cleanCharacter(raw) {
  if (!raw) return '';
  const voice = /\((voice|voix)[^)]*\)/i.test(raw);
  let c = raw.replace(/\((voice|voix|uncredited|non crédité|credit)[^)]*\)/gi, '').split(' / ')[0].trim();
  if (voice && c) c += ' (voix)';
  return c;
}

async function getCast(id, media) {
  const route = media === 'tv' ? `/tv/${id}/aggregate_credits` : `/movie/${id}/credits`;
  let data = await tmdbGet(route, { language: 'fr-FR' });
  if (!(data.cast || []).length) data = await tmdbGet(route); // sans langue : parfois plus complet
  return (data.cast || []).slice(0, MAX_CAST).map(p => ({
    a: p.name,
    c: cleanCharacter(media === 'tv' ? p.roles?.[0]?.character : p.character),
    p: p.profile_path || '',
  }));
}

// Variantes de recherche pour un nom de fichier
function variantsOf(name) {
  const out = [];
  const ym = /\((\d{4})\)/.exec(name);
  const year = ym ? +ym[1] : undefined;
  const clean = name.replace(/\(\d{4}\)/, '').replace(/\s+/g, ' ').trim();
  out.push({ q: clean, y: year });
  if (clean.includes(' - ')) out.push({ q: clean.split(' - ')[0].trim(), y: year });
  return out;
}

async function tryQuery(movie, { q, y }) {
  const wanted = minutesOf(movie.length);
  const kind = movie.type === 'Série' ? 'tv' : 'movie';
  let search = await tmdbGet(`/search/${kind}`, {
    query: q, language: 'fr-FR', include_adult: 'false',
    ...(y ? (kind === 'tv' ? { first_air_date_year: y } : { year: y }) : {}),
  });
  if (!(search.results || []).length && y) {
    search = await tmdbGet(`/search/${kind}`, { query: q, language: 'fr-FR', include_adult: 'false' });
  }
  const candidates = (search.results || []).slice(0, 5);
  if (!candidates.length) return null;
  if (kind === 'tv' || !wanted) return { id: candidates[0].id, media: kind, gap: 0, title: candidates[0].name || candidates[0].title };

  let best = null;
  for (const c of candidates) {
    const d = await tmdbGet(`/movie/${c.id}`, { language: 'fr-FR' });
    const gap = d.runtime ? Math.abs(d.runtime - wanted) : 999;
    if (!best || gap < best.gap) best = { id: c.id, media: 'movie', gap, title: d.title, runtime: d.runtime };
    if (gap <= 2) break;
  }
  return best;
}

async function main() {
  const raw = await fs.readFile(MOVIES_PATH, 'utf-8');
  await fs.writeFile(MOVIES_PATH + '.fix.bak', raw, 'utf-8');
  const movies = JSON.parse(raw);
  const restants = [];
  let ok = 0;

  const todo = movies.filter(m => {
    const ov = OVERRIDES[m.name];
    return !(Array.isArray(m.cast) && m.cast.length) || (ov && ov.reset);
  });
  console.log(`${todo.length} film(s) à traiter.\n`);

  for (const [i, movie] of todo.entries()) {
    process.stdout.write(`[${i + 1}/${todo.length}] ${movie.name}... `);
    try {
      const ov = OVERRIDES[movie.name];

      // Film déjà identifié mais distribution vide : on retente directement
      if (movie.tmdb_id && !(ov && ov.reset) && !ov) {
        const cast = await getCast(movie.tmdb_id, movie.tmdb_media || 'movie');
        if (cast.length) { movie.cast = cast; ok++; console.log(`${cast.length} acteurs`); continue; }
        console.log('TMDB n\'a pas de distribution');
        restants.push({ name: movie.name, raison: "TMDB n'a pas de distribution pour ce film" });
        continue;
      }

      const queries = ov ? [{ q: ov.q, y: ov.y }, ...variantsOf(movie.name)] : variantsOf(movie.name);
      let done = false, refus = null;
      for (const query of queries) {
        const found = await tryQuery(movie, query);
        if (!found) continue;
        if (found.gap > MAX_GAP) { refus = refus || found; continue; }
        const cast = await getCast(found.id, found.media);
        if (!cast.length) { refus = refus || { ...found, vide: true }; continue; }
        movie.tmdb_id = found.id;
        movie.tmdb_media = found.media;
        movie.cast = cast;
        ok++; done = true;
        console.log(`${cast.length} acteurs (${found.title})`);
        break;
      }
      if (!done) {
        console.log('rien de fiable');
        if (ov && ov.reset) delete movie.cast, delete movie.tmdb_id, delete movie.tmdb_media;
        restants.push({
          name: movie.name,
          raison: refus ? (refus.vide ? 'film trouvé mais sans distribution' : 'durée trop différente, non appliqué') : 'introuvable sur TMDB',
          propose: refus ? { titre_tmdb: refus.title, tmdb_id: refus.id, duree_tmdb: refus.runtime ?? null, duree_fichier: movie.length || null } : undefined,
        });
      }
    } catch (e) {
      console.log('erreur : ' + e.message);
      restants.push({ name: movie.name, raison: 'erreur : ' + e.message });
    }
    if ((i + 1) % 10 === 0) await fs.writeFile(MOVIES_PATH, JSON.stringify(movies, null, 2), 'utf-8');
  }

  await fs.writeFile(MOVIES_PATH, JSON.stringify(movies, null, 2), 'utf-8');
  await fs.writeFile(REST_PATH, JSON.stringify(restants, null, 2), 'utf-8');
  console.log(`\nTerminé : ${ok} film(s) complétés, ${restants.length} restant(s) dans scripts/cast-restants.json`);
}

main();
