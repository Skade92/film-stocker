// profiles.js — comptes sans mot de passe : épingles, étoiles, notes perso
(() => {
  const NAMES = ['Clovis', 'Thais', 'Arthus', 'Isaure', 'Alix', 'Julie', 'Jean-Philippe'];
  const app = document.querySelector('script[data-token]'); // présent seulement dans l'app Mac
  let me = '';
  try { me = localStorage.getItem('cineclub-profil') || ''; } catch (e) {}
  if (app) me = app.dataset.profile || '';
  if (!NAMES.includes(me)) me = '';
  window.currentProfile = () => me;

  const keyOf = m => m.tmdb_id ? `${m.tmdb_media || 'movie'}-${m.tmdb_id}`
    : 't-' + normalizeTitle(m.name).replace(/ /g, '-').slice(0, 100);
  const URL_ = '/.netlify/functions/profils';
  async function call(body) {
    const res = await fetch(body ? URL_ : `${URL_}?moi=${encodeURIComponent(me)}`,
      body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: me, ...body }) } : {});
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error((data && data.error) || 'Comptes indisponibles pour le moment.');
    return data;
  }
  let known = {}; // derniers comptes reçus (noms choisis et photos)
  const label = id => (known[id] && known[id].display) || id;
  const COLORS = ['#e2a53d', '#e0707e', '#6fb3d9', '#8fc47f', '#b296e0', '#e8905a', '#5ec4b0'];
  const avatar = id => known[id] && known[id].pfp ? `<img class="pfp" src="${escapeHtml(known[id].pfp)}" alt="">`
    : `<span class="pfp" style="background:${COLORS[NAMES.indexOf(id)] || 'var(--line)'};color:#1a1510">${escapeHtml((label(id) || '?').slice(0, 1).toUpperCase())}</span>`;
  const load = async () => (known = (await call()).profiles);
  window.family = { load, label, avatar };
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  document.head.insertAdjacentHTML('beforeend', `<style>
    .pfp{display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:6px;font-weight:700}
    #account-btn{position:fixed;left:16px;bottom:16px;z-index:40;background:var(--bg-raised);box-shadow:0 4px 18px #000a;padding:6px 16px 6px 8px}
    #account-btn .pfp{margin:0}
    #account{margin:auto;width:min(720px,94vw);max-height:88vh;box-sizing:border-box;background:var(--bg-raised);color:var(--text);border:1px solid var(--line);border-radius:20px;padding:24px}
    #account::backdrop{background:rgba(5,4,6,.8)}
    #account .head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
    #account h2{margin:0;font-family:var(--font-display)}
    #account h4{margin:20px 0 10px}
    #account .tabs{display:flex;gap:4px;padding:4px;background:var(--bg);border-radius:999px;margin-bottom:20px}
    #account .tabs button{flex:1;padding:9px;border:0;border-radius:999px;background:none;color:var(--text-dim);font:inherit;cursor:pointer}
    #account .tabs [aria-pressed=true]{background:var(--line);color:var(--text);font-weight:600}
    #account .who{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:12px}
    #account .tile{display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 6px;background:none;border:1px solid transparent;border-radius:16px;color:var(--text);font:inherit;cursor:pointer;overflow-wrap:anywhere}
    #account .tile:hover{background:var(--bg-card);border-color:var(--line)}
    #account .tile .pfp{width:68px;height:68px;margin:0;font-size:28px}
    #account .tile[aria-pressed=true]{background:var(--bg-card);border-color:var(--gold)}
    #account .tile small{color:var(--gold);margin-top:-6px}
    #account .foot{display:flex;justify-content:center;margin-top:18px}
    #account .profile{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:20px}
    #account .profile .pfp{width:84px;height:84px;margin:0;font-size:34px}
    #account .row{display:flex;gap:8px;margin-bottom:20px}
    #account .row input{flex:1;min-width:0}
    #account .switch{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0;padding:14px 0;border-top:1px solid var(--line);font-size:14px;color:var(--text);cursor:pointer}
    #account .switch input{appearance:none;flex:none;width:44px;height:26px;padding:0;border-radius:999px;background:radial-gradient(circle at 13px 50%,#fff 9px,transparent 10px) var(--line);cursor:pointer}
    #account .switch input:checked{background:radial-gradient(circle at 31px 50%,#fff 9px,transparent 10px) var(--gold-dim)}
    .modal__mine{margin:0 32px 20px;padding:16px;background:var(--bg-card);border:1px solid var(--line);border-radius:14px}
    .modal.actor-view>.modal__mine,.modal.playing>.modal__mine{display:none}
    .modal__mine .others{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    .modal__mine .others span.chip{display:inline-flex;align-items:center;padding:4px 12px 4px 4px;border:1px solid var(--line);border-radius:999px;font-size:13px}
    .modal__mine .mine-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
    .modal__mine .star{background:none;border:0;color:var(--gold);font-size:30px;line-height:1;cursor:pointer;padding:2px 3px}
    .modal__mine textarea{box-sizing:border-box;margin:12px 0 8px}
    @media (max-width:600px){.modal__mine{margin:0 20px 20px}}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `<button type="button" class="btn" id="account-btn">👤 ${me || 'Compte'}</button><dialog id="account"></dialog>`);
  const dialog = document.getElementById('account');

  async function choose(name) {
    if (app) await fetch('/_app/profile', { method: 'POST', headers: { 'X-Token': app.dataset.token }, body: JSON.stringify({ name }) });
    else try { localStorage.setItem('cineclub-profil', name); } catch (e) {}
    if (app) app.dataset.profile = name;
    location.reload();
  }

  const button = () => { document.getElementById('account-btn').innerHTML = me ? avatar(me) + escapeHtml(label(me)) : '👤 Compte'; };
  const head = title => `<div class="head"><h2>${title}</h2><button type="button" class="btn btn-sm" data-close aria-label="Fermer">✕</button></div>`;
  const closable = () => { dialog.querySelector('[data-close]').onclick = () => dialog.close(); };

  // Deux onglets : changer de compte, ou regarder les listes de quelqu'un
  async function show(tab = 'who', viewed = me) {
    try { await load(); } catch (e) {} // hors ligne : noms d'origine
    const tile = (n, on) => `<button type="button" class="tile" data-name="${n}" aria-pressed="${on}">${n ? avatar(n) : '<span class="pfp" style="border:2px dashed var(--line)">?</span>'}<span>${n ? escapeHtml(label(n)) : 'Sans compte'}</span>${n && n === me ? '<small>toi</small>' : ''}</button>`;
    const tabButton = (id, text) => `<button type="button" data-tab="${id}" aria-pressed="${tab === id}">${text}</button>`;
    dialog.innerHTML = head('Comptes') + `<div class="tabs">${tabButton('who', 'Qui es-tu ?')}${tabButton('lists', 'Listes de la famille')}</div>` +
      (tab === 'who'
        ? `<div class="who">${[...NAMES, ''].map(n => tile(n, n === me)).join('')}</div>${me ? '<div class="foot"><button type="button" class="btn" data-settings>⚙️ Mes réglages</button></div>' : ''}`
        : `<div class="who">${NAMES.map(n => tile(n, n === viewed)).join('')}</div><div id="account-view"></div>`);
    closable();
    dialog.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => show(b.dataset.tab); });
    dialog.querySelectorAll('[data-name]').forEach(b => {
      b.onclick = () => tab === 'who' ? choose(b.dataset.name) : show('lists', b.dataset.name);
    });
    const gear = dialog.querySelector('[data-settings]');
    if (gear) gear.onclick = settingsView;
    if (!dialog.open) dialog.showModal();
    if (tab !== 'lists' || !viewed) return;
    const view = dialog.querySelector('#account-view');
    view.textContent = 'Chargement…';
    try {
      const p = (await call()).profiles[viewed];
      const films = keys => keys.map(k => ALL_MOVIES.find(m => keyOf(m) === k)).filter(Boolean);
      const section = (title, list, extra) => list.length ? `<h4>${title} (${list.length})</h4><div class="movie-grid">${list.map(m => `<div>${movieCardHtml(m)}<small>${extra ? escapeHtml(extra(m)) : ''}</small></div>`).join('')}</div>` : '';
      view.innerHTML = section('📌 À voir', films(p.pins)) +
        section('⭐ Notés', films(Object.keys(p.ratings)).sort((a, b) => p.ratings[keyOf(b)] - p.ratings[keyOf(a)]), m => stars(p.ratings[keyOf(m)])) +
        section('📝 Notes perso', films(Object.keys(p.notes)), m => p.notes[keyOf(m)]) ||
        `<p>Rien à voir chez ${escapeHtml(label(viewed))} pour le moment.</p>`;
      view.querySelectorAll('.movie-card').forEach(c => { c.onclick = () => { dialog.close(); openMovieModal(Number(c.dataset.id), null, { ids: [] }); }; });
    } catch (e) { view.textContent = e.message; }
  }
  // Photo recadrée en carré et réduite avant l'envoi
  async function shrink(file) {
    const img = await createImageBitmap(file);
    const side = Math.min(img.width, img.height), canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
    return canvas.toDataURL('image/jpeg', .8);
  }
  function settingsView() {
    const p = known[me];
    if (!p) { alert('Réglages indisponibles pour le moment.'); return; }
    const check = (key, text, on) => `<label class="switch"><span>${text}</span><input type="checkbox" data-k="${key}"${on ? ' checked' : ''}></label>`;
    dialog.innerHTML = head('Mes réglages') + `<div class="profile">${avatar(me)}
        <button type="button" class="btn btn-sm" id="set-pfp-pick">Choisir une photo</button>
        ${p.pfp ? '<button type="button" class="btn btn-sm" id="set-pfp-off">Retirer la photo</button>' : ''}
        <input type="file" id="set-pfp" accept="image/*" hidden></div>
      <label for="set-name">Nom affiché</label>
      <div class="row"><input id="set-name" maxlength="20" value="${escapeHtml(p.display || me).replace(/"/g, '&quot;')}"><button type="button" class="btn" id="set-name-ok">Changer</button></div>
      ${check('shareRatings', 'Les autres voient mes étoiles', p.shareRatings !== false)}
      ${check('sharePins', 'Les autres voient mes épingles', p.sharePins !== false)}
      ${check('share', 'Les autres voient mes notes perso', p.share)}
      <p role="status"></p><button type="button" class="btn" data-back>← Retour</button>`;
    closable();
    const save = async change => {
      const status = dialog.querySelector('[role=status]');
      try { await call(change); await load(); button(); settingsView(); dialog.querySelector('[role=status]').textContent = 'Enregistré.'; }
      catch (e) { status.textContent = e.message; }
    };
    dialog.querySelectorAll('[data-k]').forEach(c => { c.onchange = () => save({ [c.dataset.k]: c.checked }); });
    dialog.querySelector('#set-name-ok').onclick = () => save({ display: dialog.querySelector('#set-name').value });
    const off = dialog.querySelector('#set-pfp-off');
    if (off) off.onclick = () => save({ pfp: '' });
    dialog.querySelector('#set-pfp-pick').onclick = () => dialog.querySelector('#set-pfp').click();
    dialog.querySelector('#set-pfp').onchange = async e => {
      try { await save({ pfp: await shrink(e.target.files[0]) }); }
      catch (err) { dialog.querySelector('[role=status]').textContent = 'Image illisible, essaie un JPG ou un PNG.'; }
    };
    dialog.querySelector('[data-back]').onclick = () => show();
  }
  document.getElementById('account-btn').onclick = () => show();
  if (me) load().then(button).catch(() => {});

  async function mount(movie) {
    const film = keyOf(movie);
    const box = document.createElement('div');
    box.className = 'modal__mine';
    const content = document.getElementById('movie-modal-content');
    content.insertBefore(box, content.querySelector('.modal__comments'));
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    box.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    let profiles;
    try { profiles = await load(); } catch (e) { box.textContent = e.message; return; }
    const others = NAMES.filter(n => n !== me && profiles[n].ratings[film])
      .map(n => `<span class="chip">${avatar(n)}${escapeHtml(label(n))}&nbsp;${stars(profiles[n].ratings[film])}</span>`).join('');
    const mine = me ? profiles[me] : null;
    let pinned = mine && mine.pins.includes(film);
    let rating = (mine && mine.ratings[film]) || 0;
    box.innerHTML = (others ? `<div class="others">${others}</div>` : '') + (!me ? '<p>Choisis un compte (👤) pour épingler et noter ce film.</p>' :
      `<p class="modal__section-title">Mon avis (${escapeHtml(label(me))})</p>
       <div class="mine-row"><span>${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star" data-n="${n}" aria-label="${n} sur 5"></button>`).join('')}</span><button type="button" class="btn btn-sm pin"></button></div>
       <textarea rows="2" maxlength="1000" spellcheck="true" lang="fr" placeholder="Note perso (masquée aux autres sauf si tu la partages)">${escapeHtml(mine.notes[film] || '')}</textarea>
       <button type="button" class="btn btn-sm save">Enregistrer ma note</button> <span role="status"></span>`);
    if (!me) return;
    const paint = () => {
      box.querySelector('.pin').textContent = pinned ? '📌 Épinglé (retirer)' : '📌 À voir';
      box.querySelectorAll('.star').forEach(s => { s.textContent = s.dataset.n <= rating ? '★' : '☆'; });
    };
    const status = t => { box.querySelector('[role=status]').textContent = t; };
    const save = async (change, done) => {
      try { await call({ film, ...change }); done(); paint(); status('Enregistré.'); } catch (e) { status(e.message); }
    };
    box.querySelector('.pin').onclick = () => save({ pin: !pinned }, () => { pinned = !pinned; });
    box.querySelectorAll('.star').forEach(s => {
      s.onclick = () => { const n = Number(s.dataset.n) === rating ? 0 : Number(s.dataset.n); save({ rating: n }, () => { rating = n; }); };
    });
    box.querySelector('.save').onclick = () => save({ note: box.querySelector('textarea').value }, () => {});
    paint();
  }

  const open = openMovieModal;
  openMovieModal = async (id, source, context) => {
    await open(id, source, context);
    const movie = ALL_MOVIES.find(m => m.id === id);
    if (movie && MODAL_ID === id && !document.querySelector('.modal__mine')) mount(movie);
  };
})();
