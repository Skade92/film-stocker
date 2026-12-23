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
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  document.head.insertAdjacentHTML('beforeend', `<style>
    #account-btn{position:fixed;left:16px;bottom:16px;z-index:40;background:var(--bg-raised);box-shadow:0 4px 18px #000a}
    #account{width:min(900px,94vw);max-height:86vh;background:var(--bg-raised);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:20px}
    #account .who{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    #account .on{border-color:var(--gold);color:var(--gold)}
    .modal__mine{padding:0 32px 20px}
    .modal.actor-view>.modal__mine,.modal.playing>.modal__mine{display:none}
    .modal__mine .star{background:none;border:0;color:var(--gold);font-size:26px;cursor:pointer;padding:2px}
    .modal__mine textarea{width:100%;box-sizing:border-box;margin:8px 0;padding:8px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:8px;font:inherit}
    @media (max-width:600px){.modal__mine{padding:0 20px 20px}}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `<button type="button" class="btn" id="account-btn">👤 ${me || 'Compte'}</button><dialog id="account"></dialog>`);
  const dialog = document.getElementById('account');

  async function choose(name) {
    if (app) await fetch('/_app/profile', { method: 'POST', headers: { 'X-Token': app.dataset.token }, body: JSON.stringify({ name }) });
    else try { localStorage.setItem('cineclub-profil', name); } catch (e) {}
    if (app) app.dataset.profile = name;
    location.reload();
  }

  async function show(viewed) {
    dialog.innerHTML = `<h2>Qui es-tu ?</h2><div class="who">${['', ...NAMES].map(n => `<button type="button" class="btn${n === me ? ' on' : ''}" data-me="${n}">${n || 'Sans compte'}</button>`).join('')}</div>
      <h3>Voir un compte</h3><div class="who">${NAMES.map(n => `<button type="button" class="btn${n === viewed ? ' on' : ''}" data-see="${n}">${n}</button>`).join('')}</div>
      <div id="account-view"></div><button type="button" class="btn" data-close>← Retour</button>`;
    dialog.querySelectorAll('[data-me]').forEach(b => { b.onclick = () => choose(b.dataset.me); });
    dialog.querySelectorAll('[data-see]').forEach(b => { b.onclick = () => show(b.dataset.see); });
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    if (!dialog.open) dialog.showModal();
    if (!viewed) return;
    const view = dialog.querySelector('#account-view');
    view.textContent = 'Chargement…';
    try {
      const p = (await call()).profiles[viewed];
      const films = keys => keys.map(k => ALL_MOVIES.find(m => keyOf(m) === k)).filter(Boolean);
      const section = (title, list, extra) => `<h4>${title} (${list.length})</h4><div class="movie-grid">${list.map(m => `<div>${movieCardHtml(m)}<small>${extra ? escapeHtml(extra(m)) : ''}</small></div>`).join('')}</div>`;
      view.innerHTML = section('📌 À voir', films(p.pins)) +
        section('⭐ Notés', films(Object.keys(p.ratings)).sort((a, b) => p.ratings[keyOf(b)] - p.ratings[keyOf(a)]), m => stars(p.ratings[keyOf(m)])) +
        (Object.keys(p.notes).length ? section('📝 Notes perso', films(Object.keys(p.notes)), m => p.notes[keyOf(m)]) : '') +
        (viewed === me ? `<p><label><input type="checkbox" id="share"${p.share ? ' checked' : ''}> Laisser les autres voir mes notes perso</label></p>` : '');
      view.querySelectorAll('.movie-card').forEach(c => { c.onclick = () => { dialog.close(); openMovieModal(Number(c.dataset.id), null, { ids: [] }); }; });
      const share = view.querySelector('#share');
      if (share) share.onchange = () => call({ share: share.checked }).catch(e => alert(e.message));
    } catch (e) { view.textContent = e.message; }
  }
  document.getElementById('account-btn').onclick = () => show(me);

  async function mount(movie) {
    const film = keyOf(movie);
    const box = document.createElement('div');
    box.className = 'modal__mine';
    const content = document.getElementById('movie-modal-content');
    content.insertBefore(box, content.querySelector('.modal__comments'));
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    box.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    let profiles;
    try { ({ profiles } = await call()); } catch (e) { box.textContent = e.message; return; }
    const others = NAMES.filter(n => n !== me && profiles[n].ratings[film])
      .map(n => `${n} ${stars(profiles[n].ratings[film])}`).join(' · ');
    const mine = me ? profiles[me] : null;
    let pinned = mine && mine.pins.includes(film);
    let rating = (mine && mine.ratings[film]) || 0;
    box.innerHTML = (others ? `<p>${escapeHtml(others)}</p>` : '') + (!me ? '<p>Choisis un compte (👤) pour épingler et noter ce film.</p>' :
      `<p class="modal__section-title">Mon avis (${me})</p><button type="button" class="btn pin"></button>
       <span>${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star" data-n="${n}" aria-label="${n} sur 5"></button>`).join('')}</span>
       <textarea rows="2" maxlength="1000" spellcheck="true" lang="fr" placeholder="Note perso (masquée aux autres sauf si tu la partages)">${escapeHtml(mine.notes[film] || '')}</textarea>
       <button type="button" class="btn save">Enregistrer ma note</button> <span role="status"></span>`);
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
