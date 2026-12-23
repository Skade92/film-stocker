// movies.js — grille de films + fiche détaillée (modal), 100% statique (aucun backend)

let ALL_MOVIES = [];
let MOVIES_LOADED = null;

const PLATFORM_LABELS = {
  'DVD': 'DVD',
  'disque dur': 'Disque dur',
  'YouTube': 'YouTube',
  'Prime video': 'Prime Video',
};

const PLATFORM_CLASS = {
  'DVD': 'dvd',
  'disque dur': 'diskdur',
  'YouTube': 'youtube',
  'Prime video': 'primevideo',
};

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

// Corrige les incohérences de casse toutes simples dans les données
// (ex: "film" vs "Film", "thriller" vs "Thriller") sans toucher aux valeurs
// qui ont volontairement une casse particulière (ex: "Sci-Fi").
function normalizeLabel(str) {
  const s = (str || '').trim();
  if (!s) return s;
  return s === s.toLowerCase() ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

// Un film peut avoir plusieurs genres dans un seul champ, séparés par "/"
// (ex: "Action / Thriller / Drame") : on les éclate en une liste propre.
function splitGenres(genreStr) {
  return (genreStr || '')
    .split('/')
    .map(g => normalizeLabel(g))
    .filter(Boolean);
}

// ---------- Filtre de genres simplifié ----------
// Les genres détaillés restent affichés sur les affiches et dans la fiche film ;
// le menu déroulant, lui, ne propose que ces grandes catégories.
// Pour ajouter un genre à une catégorie, il suffit de l'ajouter dans la liste.
const GENRE_GROUPS = {
  'Action':          ['Action', 'Arts martiaux', 'Super-héros', 'Catastrophe', 'Espionnage', 'Guerre'],
  'Aventure':        ['Aventure', 'Fantastique'],
  'Science-Fiction': ['Science-Fiction', 'Post-Apocalypse'],
  'Humour':          ['Comédie', 'Humour', 'Sitcom', 'Comédie dramatique', 'Comédie musicale', 'Comédie romantique'],
  'Enfantin':        ['Enfantin', 'Animation', 'Famille'],
  'Amour':           ['Romance', 'Comédie romantique'],
  'Thriller':        ['Thriller', 'Policier', 'Horreur'],
  'Drame':           ['Drame', 'Histoire', 'Biopic', 'Sport'],
};
const OTHER_GROUP = 'Autres'; // filet de sécurité : genres pas encore classés

// Renvoie les catégories d'un film (un film peut en avoir plusieurs).
function genreGroupsOf(movie) {
  const genres = splitGenres(movie.genre);
  const groups = Object.keys(GENRE_GROUPS).filter(group =>
    genres.some(g => GENRE_GROUPS[group].includes(g))
  );
  return groups.length ? groups : [OTHER_GROUP];
}

async function loadAllMovies() {
  if (!MOVIES_LOADED) {
    MOVIES_LOADED = fetch('/data/movies.json')
      .then(res => res.json())
      .then(data => {
        // L'id est régénéré automatiquement à partir de la position dans le
        // fichier : peu importe l'ordre ou les ids présents dans movies.json,
        // pas besoin d'y toucher en ajoutant des films (même sans champ "id",
        // ou en les mettant n'importe où dans le fichier).
        data.forEach((m, i) => {
          m.id = i + 1;
          m.type = normalizeLabel(m.type);
        });
        ALL_MOVIES = data;
        return data;
      });
  }
  return MOVIES_LOADED;
}

function normalizeSearch(str) {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Recherche de film : tolère accents, majuscules, apostrophes et tirets
// (« spider man » trouve « Spider-Man », « philosophers stone » trouve « Philosopher's Stone »).
function normalizeTitle(str) {
  return (str || '')
    .toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Titres sous lesquels on peut retrouver un film : français, anglais (title_en), titre d'origine (title_orig)
function searchableTitles(m) {
  return [m.name, m.title_en, m.title_orig, ...(m.nicknames || [])].filter(Boolean).map(normalizeTitle);
}

// ---------- Durée (curseur « durée maximum ») ----------

const DURATION_MIN = 60;
const DURATION_MAX = 180; // curseur tout à droite = pas de limite

// "1h49min", "2h", "1 h 05", "45min" -> minutes (null si non renseignée)
function minutesOf(length) {
  const s = String(length || '').toLowerCase().replace(/\s/g, '');
  const h = s.match(/(\d+)h(\d*)/);
  if (h) return Number(h[1]) * 60 + Number(h[2] || 0);
  const m = s.match(/(\d+)m/);
  return m ? Number(m[1]) : null;
}

function makeDurationSlider(id, onChange) {
  const box = document.createElement('label');
  box.className = 'duration';
  box.id = id;
  box.innerHTML = `<span></span><input type="range" min="${DURATION_MIN}" max="${DURATION_MAX}" step="5" value="${DURATION_MAX}" aria-label="Durée maximum">`;
  const input = box.querySelector('input');
  const refresh = () => {
    const v = Number(input.value);
    const active = v < DURATION_MAX;
    const text = active ? `${Math.floor(v / 60)} h ${String(v % 60).padStart(2, '0')} max` : 'toutes';
    box.querySelector('span').textContent = `Durée : ${text}`;
    input.setAttribute('aria-valuetext', text);
    box.classList.toggle('duration--active', active);
  };
  // .minutes : limite choisie, ou null sans limite
  Object.defineProperty(box, 'minutes', {
    get: () => Number(input.value) < DURATION_MAX ? Number(input.value) : null,
    set: v => { input.value = Number(v) || DURATION_MAX; refresh(); },
  });
  input.addEventListener('input', () => { refresh(); onChange(); });
  refresh();
  return box;
}

// Un film peut être sur plusieurs plateformes (ex: "disque dur" + "DVD") :
// il doit apparaître dans les résultats dès que l'une de ses plateformes
// correspond au filtre choisi.
function filterMovies({ search, type, genre, platform, maxMinutes, sortBy = 'name', sortDir = 'asc' } = {}) {
  const searchNorm = search ? normalizeTitle(search) : '';
  // Chaque filtre accepte une valeur seule ou une liste (« Surprends-moi »).
  // Dans un même filtre : l'un OU l'autre ; entre filtres : tous à la fois.
  const list = v => [].concat(v || []).filter(Boolean);
  const types = list(type), genres = list(genre), platforms = list(platform);
  const filtered = ALL_MOVIES.filter(m => {
    if (platforms.length && !platforms.some(p => (m.platforms || []).includes(p))) return false;
    if (types.length && !types.includes(m.type)) return false;
    if (genres.length && !genreGroupsOf(m).some(g => genres.includes(g))) return false;
    // avec une limite, les films sans durée renseignée sont écartés
    if (maxMinutes && !(minutesOf(m.length) <= maxMinutes && minutesOf(m.length))) return false;
    if (searchNorm && !searchableTitles(m).some(t => t.includes(searchNorm))) return false;
    return true;
  });

  const dir = sortDir === 'desc' ? -1 : 1;
  filtered.sort((a, b) => {
    let cmp;
    if (sortBy === 'genre') {
      const ga = splitGenres(a.genre)[0] || '';
      const gb = splitGenres(b.genre)[0] || '';
      cmp = ga.localeCompare(gb, 'fr', { sensitivity: 'base' });
      if (cmp === 0) cmp = a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
    } else {
      cmp = a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
    }
    return cmp * dir;
  });

  return filtered;
}

// ---------- Regroupement par saga (ex: Harry Potter 1, 2, 3…) ----------

function normalizeKey(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Sagas connues qui n'ont pas forcément de numéro ou de tiret dans le titre
// (ex: "007 - Skyfall", "Fast & Furious 6", "Mission Impossible : Fallout"...).
// `aliases` : les bouts de titre (normalisés, sans accents) qui rattachent un
// film à la saga — peu importe où ils apparaissent dans le titre.
// `order` (optionnel) : quand le tri alphabétique/numérique par défaut ne
// donne pas le bon ordre chronologique (ex: les films ne portent pas de
// numéro dans leur titre), on force l'ordre ici via des bouts de titre
// distinctifs, du premier au dernier film de la saga.
const FRANCHISES = [
  { key: 'harry-potter', aliases: ['harry potter'] },
  { key: 'seigneur-des-anneaux', aliases: ['le seigneur des anneaux', 'seigneur des anneaux'] },
  { key: 'hobbit', aliases: ['le hobbit'] },
  { key: 'star-wars', aliases: ['star wars'] },
  { key: 'jason-bourne', aliases: ['jason bourne', 'dans la peau'] },
  { key: 'alvin', aliases: ['alvin et les chipmunks'] },
  { key: 'asterix', aliases: ['asterix'] },
  { key: 'baby-boss', aliases: ['baby boss'] },
  { key: 'balto', aliases: ['balto'] },
  { key: 'transporter', aliases: ['transporter', 'transporteur'] },
  {
    key: 'james-bond', aliases: ['james bond', '007', 'bons baisers de russie', 'goldfinger', 'operation tonnerre', 'on ne vit que deux fois', 'au service secret de sa majeste', 'les diamants sont eternels', 'vivre et laisser mourir', 'homme au pistolet d or', 'espion qui m aimait', 'moonraker', 'rien que pour vos yeux', 'octopussy', 'dangereusement votre', 'tuer n est pas jouer', 'permis de tuer', 'golden eyes', 'demain ne meurt jamais', 'le monde ne suffit pas', 'meurs un autre jour', 'casino royale', 'quantum of solace', 'skyfall'],
    order: ['dr no', 'bons baisers de russie', 'goldfinger', 'operation tonnerre', 'on ne vit que deux fois', 'au service secret de sa majeste', 'les diamants sont eternels', 'vivre et laisser mourir', 'homme au pistolet d or', 'espion qui m aimait', 'moonraker', 'rien que pour vos yeux', 'octopussy', 'dangereusement votre', 'tuer n est pas jouer', 'permis de tuer', 'golden eyes', 'demain ne meurt jamais', 'le monde ne suffit pas', 'meurs un autre jour', 'casino royale', 'quantum of solace', 'skyfall'],
  },
  { key: 'mission-impossible', aliases: ['mission impossible'] },
  { key: 'jack-reacher', aliases: ['jack reacher'] },
  { key: 'fast-furious', aliases: ['fast and furious', 'fast furious'] },
  { key: 'matrix', aliases: ['the matrix', 'matrix'] },
  { key: 'transformers', aliases: ['transformers', 'transformer'] },
  { key: 'barbie', aliases: ['barbie'] },
  { key: 'mickey', aliases: ['mickey'] },
  { key: 'shrek', aliases: ['shrek'] },
  { key: 'toy-story', aliases: ['toy story'] },
  { key: 'cars', aliases: ['cars'] },
  { key: 'Batman', aliases: ['Dark Knight'] },
  { key: 'Les 4 fantastiques', aliases: ['Les 4 fantastiques'] },
  {
    key: 'indiana-jones', aliases: ['indiana jones'],
    order: ['arche perdue', 'temple maudit', 'derniere croisade', 'royaume du crane de cristal'],
  },
  { key: 'rocky', aliases: ['rocky'] },
  { key: 'terminator', aliases: ['terminator'] },
  { key: 'die-hard', aliases: ['die hard'] },
  { key: 'jurassic', aliases: ['jurassic park', 'jurassic world'] },
  { key: 'pirates-caraibes', aliases: ['pirates des caraibes'] },
  { key: 'avengers', aliases: ['avengers'] },
  { key: 'spider-man', aliases: ['spider man'] },
  { key: 'batman', aliases: ['batman'] },
  { key: 'x-men', aliases: ['x men'] },
  { key: 'dragons', aliases: ['dragon', 'dragons'] },
  { key: 'alien', aliases: ['alien', 'aliens'] },
  { key: 'braquage', aliases: ['braquage'] },
  { key: 'hotel-transylvania', aliases: ['hotel transylvania', 'hotel transylvanie'] },
  { key: 'age-de-glace', aliases: ['age de glace'] },
  { key: 'En Territoire Ennemi', aliases: ['En Territoire Ennemi'] },
  {
    key: 'clochette', aliases: ['clochette'],
    order: ['la fee clochette', 'secret des fees', 'tournoi des fees', 'expedition feerique', 'et les pirates', 'creature legendaire'],
  },
  {
    key: 'gendarme', aliases: ['gendarme'],
    order: ['saint tropez', 'new york', 'se marie', 'en balade', 'extra terrestres', 'gendarmettes'],
  },
  {
    key: 'percy-jackson', aliases: ['percy jackson'],
    order: ['voleur de foudre', 'mer des monstres'],
  },
  { key: 'scooby-doo', aliases: ['scooby doo'] },
  { key: 'goal', aliases: ['goal'] },
].sort((a, b) => {
  const maxA = Math.max(...a.aliases.map(x => x.length));
  const maxB = Math.max(...b.aliases.map(x => x.length));
  return maxB - maxA; // les alias les plus longs/spécifiques sont testés en premier
});

// Préfixes seuls (articles) qui ne doivent jamais servir de "nom de saga"
// détecté automatiquement (ex: "Les 3 prochains jours", "Les 4 Fantastiques"
// ne sont pas des suites — juste un titre qui commence par un article + chiffre).
const ARTICLE_STOPWORDS = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'des', 'de', 'du']);

function matchesFranchiseAlias(normName, alias) {
  return (` ${normName} `).includes(` ${alias} `);
}

// clé de tri custom pour les sagas dont l'ordre chronologique ne colle pas
// avec un tri alphabétique/numérique classique
const FRANCHISE_ORDER = {};
const FRANCHISE_ALIASES = {};
FRANCHISES.forEach(f => {
  if (f.order) FRANCHISE_ORDER[f.key] = f.order;
  FRANCHISE_ALIASES[f.key] = f.aliases;
});

const LEADING_ARTICLE_RE = /^(le |la |les |l |un |une |des )/;

function franchiseKey(name) {
  const cleaned = (name || '').replace(/\s*\(\d{4}\)\s*/g, ' ').trim();
  const normFull = normalizeKey(cleaned);

  for (const franchise of FRANCHISES) {
    if (franchise.aliases.some(alias => matchesFranchiseAlias(normFull, alias))) {
      return franchise.key;
    }
  }

  // ex: "Harry Potter 3 - et le Prisonnier d'Askaban" -> base "Harry Potter"
  const m = cleaned.match(/^(.*?)[\s:\-–]+\b(\d{1,2}|I{1,3}|IV|VI{0,3}|IX|X)\b/);
  if (m && m[1].trim().length >= 3) {
    const prefixKey = normalizeKey(m[1]);
    if (!ARTICLE_STOPWORDS.has(prefixKey)) {
      return prefixKey;
    }
  }
  // ex: "Le Seigneur des Anneaux - La Communauté de l'anneau" -> base "Le Seigneur des Anneaux"
  const dashIdx = cleaned.indexOf(' - ');
  if (dashIdx > 2) {
    return normalizeKey(cleaned.slice(0, dashIdx));
  }
  return normFull;
}

function relatedSortValue(name, key) {
  const norm = normalizeKey((name || '').replace(/\s*\(\d{4}\)\s*/g, ' ').trim());
  const order = FRANCHISE_ORDER[key];
  if (order) {
    // On teste les fragments du plus spécifique (le plus long) au moins
    // spécifique, pour éviter qu'un fragment générique (ex: le nom de base
    // de la saga) ne "capture" à tort un titre plus précis qui le contient.
    const candidates = order
      .map((fragment, idx) => ({ fragment, idx }))
      .filter(c => norm.includes(c.fragment))
      .sort((a, b) => b.fragment.length - a.fragment.length);
    return candidates.length ? candidates[0].idx : order.length;
  }
  return null; // pas d'ordre custom : on retombe sur le tri alpha/numérique par défaut
}

// Rang par défaut (sans ordre custom) : le film "de base" (celui qui
// correspond exactement à l'alias de la saga, sans numéro) passe en
// premier, puis les films numérotés dans l'ordre de leur numéro, puis les
// éventuels titres sans numéro (souvent des spin-offs) en dernier — triés
// entre eux par ordre alphabétique.
function relatedAutoRank(name, key) {
  const cleaned = (name || '').replace(/\s*\(\d{4}\)\s*/g, ' ').trim();
  const norm = normalizeKey(cleaned);
  const stripped = norm.replace(LEADING_ARTICLE_RE, '');
  const numMatch = norm.match(/(\d{1,3})/);
  if (numMatch) return parseInt(numMatch[1], 10);
  const aliases = FRANCHISE_ALIASES[key] || [key];
  const isBase = aliases.some(a => stripped === a || norm === a);
  return isBase ? 0 : Infinity;
}

function getRelatedMovies(movie) {
  const key = franchiseKey(movie.name);
  if (!key) return [];
  const related = ALL_MOVIES.filter(m => m.id !== movie.id && franchiseKey(m.name) === key);

  const order = FRANCHISE_ORDER[key];
  if (order) {
    return related.sort((a, b) => {
      const va = relatedSortValue(a.name, key);
      const vb = relatedSortValue(b.name, key);
      if (va !== vb) return va - vb;
      return a.name.localeCompare(b.name, 'fr', { numeric: true, sensitivity: 'base' });
    });
  }

  return related.sort((a, b) => {
    const ra = relatedAutoRank(a.name, key);
    const rb = relatedAutoRank(b.name, key);
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name, 'fr', { numeric: true, sensitivity: 'base' });
  });
}

function posterPlaceholder(name) {
  return `<span>${escapeHtml(name)}</span>`;
}

function platformBadgesHtml(platforms) {
  return (platforms || []).map(p => `
    <span class="movie-card__badge movie-card__badge--${PLATFORM_CLASS[p] || 'dvd'}">${escapeHtml(PLATFORM_LABELS[p] || p)}</span>
  `).join('');
}

function platformTagsHtml(platforms) {
  return (platforms || []).map(p => `
    <span class="tag tag-${PLATFORM_CLASS[p] || 'dvd'}">${escapeHtml(PLATFORM_LABELS[p] || p)}</span>
  `).join('');
}

// Sur le site en ligne, Netlify envoie des affiches réduites à la taille voulue (l'app garde les originales).
const LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname);
function posterSrc(url, width = 360) {
  if (LOCAL || !url.startsWith('/img/posters/')) return `src="${escapeHtml(url)}"`;
  let path = url;
  try { path = decodeURI(url); } catch (e) { /* nom contenant un % */ }
  return `src="/.netlify/images?url=${encodeURIComponent(path)}&amp;w=${width}" data-full="${escapeHtml(url)}"`;
}
// Si la version réduite ne vient pas, on prend l'originale
document.addEventListener('error', e => {
  const img = e.target;
  if (!img.dataset || !img.dataset.full) return;
  e.stopPropagation();
  img.src = img.dataset.full;
  delete img.dataset.full;
}, true);

function movieCardHtml(m) {
  const poster = m.image_url
    ? `<img ${posterSrc(m.image_url)} alt="Affiche de ${escapeHtml(m.name)}" loading="lazy" onerror="this.parentElement.innerHTML='${posterPlaceholder(m.name).replace(/'/g, "\\'")}'">`
    : posterPlaceholder(m.name);

  return `
    <div class="movie-card" data-id="${m.id}" tabindex="0" role="button" aria-label="Voir la fiche de ${escapeHtml(m.name)}">
      <div class="movie-card__poster">
        ${poster}
        <div class="movie-card__badges">${platformBadgesHtml(m.platforms)}</div>
      </div>
      <div class="movie-card__body">
        <p class="movie-card__title">${escapeHtml(m.name)}</p>
        <p class="movie-card__meta">${m.annee ? escapeHtml(m.annee) + ' · ' : ''}${escapeHtml(m.type || '')}${m.genre ? ' · ' + escapeHtml(splitGenres(m.genre)[0] || '') : ''}</p>
      </div>
    </div>
  `;
}

function renderMovieGrid(container, movies) {
  if (!movies.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Aucun film ici</h3>
        <p>Essayez d'autres filtres ou une autre recherche.</p>
      </div>`;
    return;
  }

  container.innerHTML = movies.map(movieCardHtml).join('');
  container.querySelectorAll('.movie-card').forEach(card => {
    const open = () => openMovieModal(Number(card.dataset.id), card, { ids: movies.map(m => m.id) });
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });
}

function populateFilterOptions(typeSelect, genreSelect, movies) {
  const source = movies || ALL_MOVIES;
  const types = Array.from(new Set(source.map(m => m.type).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'fr'));
  // Catégories dans l'ordre défini plus haut, uniquement celles qui ont au moins un film
  const usedGroups = new Set();
  source.forEach(m => genreGroupsOf(m).forEach(g => usedGroups.add(g)));
  const genres = [...Object.keys(GENRE_GROUPS), OTHER_GROUP].filter(g => usedGroups.has(g));

  if (typeSelect) {
    const current = typeSelect.value;
    typeSelect.innerHTML = '<option value="">Tous les types</option>' +
      types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    typeSelect.value = current;
  }
  if (genreSelect) {
    const current = genreSelect.value;
    genreSelect.innerHTML = '<option value="">Tous les genres</option>' +
      genres.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
    genreSelect.value = current;
  }
}

// ---------- Modal fiche film ----------

// Liste parcourue par les flèches : { ids, onNewFilter (« Surprends-moi » seulement) }
let MODAL_CONTEXT = null;
let MODAL_ID = null;

function stepMovie(delta) {
  const ids = MODAL_CONTEXT ? MODAL_CONTEXT.ids : [];
  const i = ids.indexOf(MODAL_ID);
  if (i < 0 || ids.length < 2) return;
  openMovieModal(ids[(i + delta + ids.length) % ids.length], null, MODAL_CONTEXT); // boucle aux extrémités
}

function updateModalNav() {
  const ids = MODAL_CONTEXT ? MODAL_CONTEXT.ids : [];
  const show = ids.length > 1 && ids.includes(MODAL_ID);
  document.querySelectorAll('.modal-nav').forEach(b => { b.hidden = !show; });
}

function ensureModalMount() {
  let overlay = document.getElementById('movie-modal-overlay');
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'movie-modal-overlay';
  overlay.className = 'modal-overlay hidden';
  // Le fond flou reprend l'affiche du film ouvert (fichier déjà présent, aucune nouvelle image)
  overlay.innerHTML = `<div class="modal" id="movie-modal-content"></div>
    <button type="button" class="modal-nav modal-nav--prev" aria-label="Film précédent">‹</button>
    <button type="button" class="modal-nav modal-nav--next" aria-label="Film suivant">›</button>`;
  overlay.querySelector('.modal-nav--prev').addEventListener('click', () => stepMovie(-1));
  overlay.querySelector('.modal-nav--next').addEventListener('click', () => stepMovie(1));
  // Sur téléphone : glisser vers la gauche = film suivant, vers la droite = précédent
  let start = null;
  overlay.addEventListener('touchstart', e => {
    // pas dans la rangée « même saga », qui défile déjà horizontalement
    start = e.touches.length === 1 && !e.target.closest('.related-row, .cast-row') && !isTrailerOpen()
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  overlay.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return; // simple défilement
    const before = MODAL_ID;
    stepMovie(dx < 0 ? 1 : -1);
    const box = document.getElementById('movie-modal-content');
    if (MODAL_ID !== before && box.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      box.animate([{ transform: `translateX(${dx < 0 ? 40 : -40}px)`, opacity: .4 }, { transform: 'none', opacity: 1 }],
        { duration: 220, easing: 'ease-out' });
    }
  }, { passive: true });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeMovieModal();
  });
  document.addEventListener('keydown', (e) => {
    // rien si la fiche est fermée ou si la fenêtre « Surprends-moi » est au premier plan
    if (overlay.classList.contains('hidden') || document.querySelector('dialog[open]')) return;
    if (!isTrailerOpen() && e.key === 'ArrowLeft') stepMovie(-1);
    if (!isTrailerOpen() && e.key === 'ArrowRight') stepMovie(1);
    if (e.key !== 'Escape') return;
    if (isTrailerOpen()) closeTrailer(); else closeMovieModal();
  });
  document.body.appendChild(overlay);
  return overlay;
}

function closeMovieModal() {
  closeTrailer();
  const overlay = document.getElementById('movie-modal-overlay');
  if (overlay) overlay.classList.add('hidden');
}

// ---------- Bande-annonce en pop-up (lecteur YouTube intégré) ----------

function hasTrailer(m) {
  return /^https?:\/\//i.test(m.trailer_url || '');
}

// Extrait l'identifiant d'une vidéo YouTube (watch?v=, youtu.be/, /embed/, /shorts/)
function youtubeIdOf(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1);
    else if (host.endsWith('youtube.com')) {
      id = u.searchParams.get('v');
      if (!id) {
        const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/);
        if (m) id = m[1];
      }
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch (e) {
    return null;
  }
}

function openTrailer(url, title) {
  const id = youtubeIdOf(url);
  if (!id) { window.open(url, '_blank', 'noopener'); return; } // lien non-YouTube : nouvel onglet
  closeTrailer();
  const box = document.getElementById('movie-modal-content');
  const player = document.createElement('div');
  player.className = 'modal__player';
  player.innerHTML =
    `<div class="modal__player-head"><button type="button" class="btn">← Retour à la fiche</button><strong>${escapeHtml(title || '')}</strong></div>` +
    `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="Bande-annonce" ` +
    `allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>` +
    `<p class="modal__player-note">Si la vidéo ne se lance pas, regardez-la sur YouTube.</p>` +
    `<a class="yt-btn" target="_blank" rel="noopener" href="${escapeHtml(url)}">` +
    `<svg viewBox="0 0 28 20" width="34" height="24" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#f00"/><path d="M11 5.5v9l8-4.5z" fill="#fff"/></svg>` +
    `Regarder sur YouTube</a>`;
  player.querySelector('button').addEventListener('click', closeTrailer);
  box.appendChild(player);
  box.classList.add('playing');
  document.getElementById('movie-modal-overlay').scrollTop = 0;
}

function closeTrailer() {
  // ferme la bande-annonce ou la vue « acteur » (et coupe la vidéo)
  document.querySelectorAll('.modal__player, .modal__actor').forEach(el => el.remove());
  const box = document.getElementById('movie-modal-content');
  if (box) box.classList.remove('playing', 'actor-view');
}

function isTrailerOpen() {
  return !!document.querySelector('.modal__player, .modal__actor');
}

// ---------- Vue « acteur » : ses films dans la collection ----------

let ACTOR_INDEX = null;

// nom normalisé de l'acteur -> [{ movie, character, photo }]
function getActorIndex() {
  if (ACTOR_INDEX) return ACTOR_INDEX;
  ACTOR_INDEX = new Map();
  ALL_MOVIES.forEach(m => {
    (m.cast || []).forEach(c => {
      const key = normalizeSearch(c.a);
      if (!key) return;
      if (!ACTOR_INDEX.has(key)) ACTOR_INDEX.set(key, []);
      ACTOR_INDEX.get(key).push({ movie: m, character: c.c || '', photo: c.p || '' });
    });
  });
  return ACTOR_INDEX;
}

function actorFilmCardHtml(entry, currentId) {
  const m = entry.movie;
  const poster = m.image_url
    ? `<img ${posterSrc(m.image_url)} alt="Affiche de ${escapeHtml(m.name)}" loading="lazy" onerror="this.parentElement.innerHTML='${posterPlaceholder(m.name).replace(/'/g, "\\'")}'">`
    : posterPlaceholder(m.name);
  return `
    <div class="related-card actor-film${m.id === currentId ? ' actor-film--current' : ''}" data-id="${m.id}" tabindex="0" role="button" aria-label="Voir la fiche de ${escapeHtml(m.name)}">
      <div class="related-card__poster">${poster}</div>
      <p class="related-card__title">${escapeHtml(m.name)}</p>
      ${entry.character ? `<p class="actor-film__role">${escapeHtml(entry.character)}</p>` : ''}
    </div>
  `;
}

function actorViewHtml(name, entries, currentMovie, fallbackPhoto) {
  const photo = (entries.find(e => e.photo) || {}).photo || fallbackPhoto;
  const initials = name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const here = entries.find(e => e.movie.id === currentMovie.id);
  const sorted = [...entries].sort((a, b) => a.movie.name.localeCompare(b.movie.name, 'fr'));
  const count = entries.length;
  return `
    <div class="modal__actor-head"><button type="button" class="btn">← Retour à la fiche</button></div>
    <div class="actor-profile">
      <div class="cast-card__photo actor-profile__photo" data-initials="${escapeHtml(initials)}">${photo ? `<img src="${TMDB_PHOTO_BASE}${escapeHtml(photo)}" alt="${escapeHtml(name)}" onerror="this.remove()">` : ''}</div>
      <div>
        <h2 class="modal__title actor-profile__name">${escapeHtml(name)}</h2>
        ${here && here.character ? `<p class="actor-profile__role">Dans « ${escapeHtml(currentMovie.name)} » : <strong>${escapeHtml(here.character)}</strong></p>` : ''}
        <p class="actor-profile__count">${count} film${count > 1 ? 's' : ''} dans la collection</p>
      </div>
    </div>
    <div class="actor-tabs"><p class="modal__section-title">Ses films ici</p><button type="button" class="btn actor-all">🎬 Ses plus gros films</button></div>
    <div class="actor-films">${sorted.map(e => actorFilmCardHtml(e, currentMovie.id)).join('')}</div>
  `;
}

function openActor(name, currentMovie, showAll) {
  const entries = getActorIndex().get(normalizeSearch(name)) || [];
  const photo = ((currentMovie.cast || []).find(c => c.a === name) || entries.find(e => e.photo) || {});
  const photoPath = photo.p || photo.photo || '';
  closeTrailer();
  const box = document.getElementById('movie-modal-content');
  const view = document.createElement('div');
  view.className = 'modal__actor';
  view.innerHTML = actorViewHtml(name, entries, currentMovie, photoPath);
  view.querySelector('.modal__actor-head button').addEventListener('click', closeTrailer);
  view.querySelectorAll('.actor-film').forEach(card => {
    onActivate(card, () => openFromActor(Number(card.dataset.id), name, currentMovie, false));
  });
  const button = view.querySelector('.actor-all');
  const title = view.querySelector('.actor-tabs p');
  const grid = view.querySelector('.actor-films');
  const ownHtml = grid.innerHTML;
  const bindOwn = () => grid.querySelectorAll('.actor-film').forEach(card =>
    onActivate(card, () => openFromActor(Number(card.dataset.id), name, currentMovie, false)));
  let all = false;
  const toggle = async () => {
    if (all) {
      all = false;
      grid.innerHTML = ownHtml;
      bindOwn();
      title.textContent = 'Ses films ici';
      button.textContent = '🎬 Ses plus gros films';
      return;
    }
    button.disabled = true;
    button.textContent = 'Chargement…';
    try {
      const { films } = await fetchTmdb({ acteur: name, photo: photoPath });
      if (!view.isConnected) return;
      all = true;
      const items = films.map(f => ({ ...f, owned: ownedMovie(f) }));
      const have = items.filter(f => f.owned).length;
      title.textContent = `Ses plus gros films · ${have} sur ${items.length} dans la collection`;
      grid.innerHTML = items.map(filmographyCardHtml).join('') || '<p>Aucun film trouvé.</p>';
      grid.querySelectorAll('.related-card').forEach((card, i) => {
        const f = items[i];
        onActivate(card, () => f.owned
          ? openFromActor(f.owned.id, name, currentMovie, true)
          : openExternal(f, name, currentMovie, card));
      });
      button.textContent = '← Seulement ceux de la collection';
    } catch (e) {
      button.textContent = 'Indisponible, réessayer';
      title.textContent = e.message;
    }
    button.disabled = false;
  };
  button.addEventListener('click', toggle);
  if (showAll) toggle();
  box.appendChild(view);
  box.classList.add('actor-view');
  document.getElementById('movie-modal-overlay').scrollTop = 0;
  box.scrollTop = 0;
}

function onActivate(el, fn) {
  el.addEventListener('click', fn);
  el.addEventListener('keydown', e => { if (e.key === 'Enter') fn(); });
}

// ---------- Filmographie complète (TMDB, via /netlify/functions/tmdb) ----------

async function fetchTmdb(params) {
  const res = await fetch('/.netlify/functions/tmdb?' + new URLSearchParams(params));
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error((data && data.error) || 'Filmographie indisponible pour le moment.');
  return data;
}

// Le film est-il dans la collection ? Par identifiant TMDB, sinon par titre s'il n'en a pas.
function ownedMovie(f) {
  return ALL_MOVIES.find(m => m.tmdb_id
    ? Number(m.tmdb_id) === f.id && (m.tmdb_media || 'movie') === 'movie'
    : normalizeTitle(m.name) === normalizeTitle(f.name));
}

function filmographyCardHtml(f) {
  const own = f.owned;
  const src = (own && own.image_url) || (f.poster ? 'https://image.tmdb.org/t/p/w342' + f.poster : '');
  const name = own ? own.name : f.name;
  return `
    <div class="related-card${own ? '' : ' actor-film--missing'}" tabindex="0" role="button" aria-label="Voir la fiche de ${escapeHtml(name)}">
      <div class="related-card__poster">${src ? `<img src="${escapeHtml(src)}" alt="" loading="lazy">` : posterPlaceholder(name)}${own ? '' : '<b class="saga-banner">NON POSSÉDÉ</b>'}</div>
      <p class="related-card__title">${escapeHtml(name)}</p>
      <p class="actor-film__role">${escapeHtml([f.annee, f.role].filter(Boolean).join(' · '))}</p>
    </div>`;
}

function addActorBack(actor, fromMovie) {
  const content = document.getElementById('movie-modal-content');
  content.insertAdjacentHTML('afterbegin', `<div class="modal__surprise"><button type="button" class="btn">← Retour à ${escapeHtml(actor)}</button></div>`);
  content.querySelector('.modal__surprise button').addEventListener('click', async () => {
    await openMovieModal(fromMovie.id);
    openActor(actor, fromMovie, true);
  });
}

async function openFromActor(id, actor, fromMovie, fromAll) {
  await openMovieModal(id);
  if (fromAll) addActorBack(actor, fromMovie);
}

// Fiche d'un film qu'on ne possède pas : récupérée à la demande
async function openExternal(f, actor, fromMovie, card) {
  const id = -(1000000 + f.id);
  window.MANQUANTS = window.MANQUANTS || [];
  if (!window.MANQUANTS.some(m => m.id === id)) {
    card.style.opacity = .5;
    try {
      const movie = await fetchTmdb({ film: f.id });
      window.MANQUANTS.push({ ...movie, id, platforms: [], extern: true });
    } catch (e) {
      card.querySelector('.actor-film__role').textContent = e.message;
      return;
    } finally {
      card.style.opacity = '';
    }
  }
  if (!card.isConnected) return; // la fiche a été fermée entre-temps
  await openMovieModal(id);
  addActorBack(actor, fromMovie);
}

// Effet d'ouverture : la fiche sort de l'affiche cliquée en pivotant
function flyFrom(box, source) {
  if (!source || !box.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = source.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  const dx = a.left + a.width / 2 - (b.left + b.width / 2);
  const dy = a.top + a.height / 2 - (b.top + b.height / 2);
  box.animate([
    { transform: `perspective(1400px) translate(${dx}px, ${dy}px) rotateY(-90deg) scale(${a.width / b.width})`, opacity: .3 },
    { transform: 'perspective(1400px) translate(0, 0) rotateY(0deg) scale(1)', opacity: 1 },
  ], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

async function openMovieModal(id, source, context) {
  if (context) MODAL_CONTEXT = context; // sans contexte (saga) : on garde la liste en cours
  MODAL_ID = id;
  const overlay = ensureModalMount();
  const content = document.getElementById('movie-modal-content');
  await loadAllMovies();
  const movie = ALL_MOVIES.find(m => m.id === id) || (window.MANQUANTS || []).find(m => m.id === id);
  overlay.classList.remove('hidden');
  overlay.scrollTop = 0;
  content.scrollTop = 0;
  content.classList.remove('playing', 'actor-view');
  content.innerHTML = movie ? movieModalHtml(movie) : `<div class="modal__body">Film introuvable.</div>`;

  updateModalNav();
  if (movie && MODAL_CONTEXT && MODAL_CONTEXT.onNewFilter) {
    content.insertAdjacentHTML('afterbegin', '<div class="modal__surprise"><button type="button" class="btn">🎲 Nouveau filtre</button></div>');
    content.querySelector('.modal__surprise button').addEventListener('click', MODAL_CONTEXT.onNewFilter);
  }

  flyFrom(content, source);

  // Bande-annonce : bouton doré + clic sur l'affiche
  content.querySelectorAll('[data-trailer]').forEach(el => {
    const play = () => openTrailer(el.dataset.trailer, movie.name);
    el.addEventListener('click', play);
    if (el.tagName !== 'BUTTON') el.addEventListener('keydown', e => { if (e.key === 'Enter') play(); });
  });

  content.querySelectorAll('.related-card').forEach(card => {
    const open = () => openMovieModal(Number(card.dataset.id));
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });

  // Distribution : clic sur un acteur = ses films de la collection
  content.querySelectorAll('.cast-card[data-actor]').forEach(card => {
    const open = () => openActor(card.dataset.actor, movie);
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });
}

function relatedMovieCardHtml(m) {
  const poster = m.image_url
    ? `<img ${posterSrc(m.image_url)} alt="Affiche de ${escapeHtml(m.name)}" loading="lazy" onerror="this.parentElement.innerHTML='${posterPlaceholder(m.name).replace(/'/g, "\\'")}'">`
    : posterPlaceholder(m.name);

  return `
    <div class="related-card" data-id="${m.id}" tabindex="0" role="button" aria-label="Voir la fiche de ${escapeHtml(m.name)}">
      <div class="related-card__poster">${poster}</div>
      <p class="related-card__title">${escapeHtml(m.name)}</p>
    </div>
  `;
}

const TMDB_PHOTO_BASE = 'https://image.tmdb.org/t/p/w185';

function castMemberHtml(c) {
  const initials = (c.a || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const photo = c.p
    ? `<img src="${TMDB_PHOTO_BASE}${escapeHtml(c.p)}" alt="${escapeHtml(c.a)}" loading="lazy" onerror="this.remove()">`
    : '';
  return `
    <div class="cast-card" data-actor="${escapeHtml(c.a)}" tabindex="0" role="button" aria-label="Voir les films de ${escapeHtml(c.a)}">
      <div class="cast-card__photo" data-initials="${escapeHtml(initials)}">${photo}</div>
      ${c.c ? `<p class="cast-card__character">${escapeHtml(c.c)}</p>` : ''}
      <p class="cast-card__actor">${escapeHtml(c.a)}</p>
    </div>
  `;
}

function castHtml(m) {
  if (!Array.isArray(m.cast) || !m.cast.length) return '';
  return `
    <div class="modal__cast">
      <p class="modal__section-title">Distribution</p>
      <div class="cast-row">
        ${m.cast.map(castMemberHtml).join('')}
      </div>
    </div>
  `;
}

function movieModalHtml(m) {
  const poster = m.image_url
    ? `<img ${posterSrc(m.image_url, 600)} alt="Affiche de ${escapeHtml(m.name)}">`
    : posterPlaceholder(m.name);

  const genres = splitGenres(m.genre);
  const canPlay = hasTrailer(m);
  const related = getRelatedMovies(m);
  const relatedHtml = related.length ? `
    <div class="modal__related">
      <p class="modal__section-title">Dans la même saga</p>
      <div class="related-row">
        ${related.map(relatedMovieCardHtml).join('')}
      </div>
    </div>
  ` : '';

  return `
    <button class="modal__close" onclick="closeMovieModal()" aria-label="Fermer">✕</button>
    <div class="modal__top">
      <div class="modal__poster${canPlay ? ' modal__poster--play' : ''}"${canPlay ? ` data-trailer="${escapeHtml(m.trailer_url)}" tabindex="0" role="button" aria-label="Lancer la bande-annonce de ${escapeHtml(m.name)}"` : ''}>${poster}</div>
      <div>
        <h2 class="modal__title">${escapeHtml(m.name)}</h2>
        ${m.extern ? '<p class="modal__missing">NON POSSÉDÉ</p>' : ''}
        ${m.title_en && normalizeTitle(m.title_en) !== normalizeTitle(m.name) ? `<p class="modal__subtitle">🇬🇧 ${escapeHtml(m.title_en)}</p>` : ''}
        <div class="modal__tags">
          ${m.annee ? `<span class="tag">${escapeHtml(m.annee)}</span>` : ''}
          ${m.type ? `<span class="tag tag-gold">${escapeHtml(m.type)}</span>` : ''}
          ${genres.map(g => `<span class="tag">${escapeHtml(g)}</span>`).join('')}
          ${platformTagsHtml(m.platforms)}
        </div>
        <div class="modal__info">
          ${m.dvd_look && (m.platforms || []).includes('DVD') ? `<div><strong>Boîtier DVD :</strong> ${escapeHtml(m.dvd_look)}</div>` : ''}
          <div><strong>Durée :</strong> ${escapeHtml(m.length || 'Non renseignée')}</div>
          ${m.intrigue ? `<p class="modal__intrigue">${escapeHtml(m.intrigue)}</p>` : ''}
          ${canPlay ? `<div class="modal__trailer-row"><button type="button" class="btn btn-gold btn-trailer" data-trailer="${escapeHtml(m.trailer_url)}">▶ Voir la bande-annonce</button></div>` : ''}
        </div>
      </div>
    </div>
    ${castHtml(m)}
    ${relatedHtml}
  `;
}

// ---------- Filtres à choix multiple (barre d'outils) ----------

// Remplace un <select> par un menu à cases à cocher qui garde le même id.
// `.values` = valeurs cochées, `.choices` = toutes les options.
function makeMultiSelect(select, onChange) {
  const [all, ...options] = Array.from(select.options);
  const box = document.createElement('details');
  box.className = 'multi';
  box.id = select.id;
  box.innerHTML = `<summary></summary><div class="multi__list">${options.map(o =>
    `<label><input type="checkbox" value="${escapeHtml(o.value)}"><span>${escapeHtml(o.textContent)}</span></label>`
  ).join('')}</div>`;
  const checked = () => Array.from(box.querySelectorAll('input:checked'));
  const refresh = () => {
    const names = checked().map(i => i.nextElementSibling.textContent);
    box.querySelector('summary').textContent = names.length ? names.join(', ') : all.textContent;
    box.classList.toggle('multi--active', names.length > 0);
  };
  Object.defineProperty(box, 'values', { get: () => checked().map(i => i.value) });
  box.choices = options.map(o => ({ value: o.value, label: o.textContent }));
  box.select = wanted => {
    box.querySelectorAll('input').forEach(i => { i.checked = wanted.includes(i.value); });
    refresh();
  };
  box.clear = () => { checked().forEach(i => { i.checked = false; }); box.open = false; refresh(); };
  box.addEventListener('change', () => { refresh(); onChange(); });
  refresh();
  select.replaceWith(box);
  return box;
}

// Transforme les filtres, ajoute le curseur de durée et « Réinitialiser »,
// et garde les choix dans l'adresse de la page (rechargement et partage par lien).
function setupFilters(selects, searchInput, onChange) {
  const sortSelect = document.getElementById('sort-select');
  const keyOf = { 'type-filter': 'type', 'genre-filter': 'genre', 'platform-filter': 'plateforme' };
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'btn';
  reset.textContent = 'Réinitialiser les filtres';
  let boxes = [];
  let duration = null;

  const update = () => {
    reset.hidden = !searchInput.value && !duration.minutes && !boxes.some(b => b.values.length);
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('q', searchInput.value.trim());
    boxes.forEach(b => b.values.forEach(v => params.append(keyOf[b.id], v)));
    if (duration.minutes) params.set('duree', duration.minutes);
    if (sortSelect.value !== 'name-asc') params.set('tri', sortSelect.value);
    const query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? '?' + query : ''));
  };
  const changed = () => { update(); onChange(); };

  boxes = selects.map(s => makeMultiSelect(s, changed));
  duration = makeDurationSlider('duration-filter', changed);
  boxes[boxes.length - 1].after(duration);

  // reprise des choix présents dans l'adresse
  const saved = new URLSearchParams(location.search);
  searchInput.value = saved.get('q') || '';
  boxes.forEach(b => b.select(saved.getAll(keyOf[b.id])));
  duration.minutes = saved.get('duree');
  if (saved.get('tri') === 'name-desc') sortSelect.value = 'name-desc';

  searchInput.addEventListener('input', update);
  sortSelect.addEventListener('change', update);
  reset.addEventListener('click', () => {
    searchInput.value = '';
    boxes.forEach(b => b.clear());
    duration.minutes = null;
    changed();
  });
  searchInput.parentElement.appendChild(reset);
  update();
  return [...boxes, duration];
}

// Un clic ailleurs ou Échap referme les menus
document.addEventListener('click', e => {
  document.querySelectorAll('.multi[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.multi[open]').forEach(d => { d.open = false; });
});
