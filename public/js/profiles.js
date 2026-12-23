// profiles.js — comptes sans mot de passe : épingles, étoiles, notes perso, surnoms perso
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
  const avatar = id => known[id] && known[id].pfp ? `<img class="pfp" src="${escapeHtml(known[id].pfp)}" alt="">`
    : `<span class="pfp">${escapeHtml((label(id) || '?').slice(0, 1).toUpperCase())}</span>`;
  const load = async () => (known = (await call()).profiles);
  window.family = { load, label, avatar };
  // Surnoms perso du compte choisi : la recherche (movies.js) les ajoute aux surnoms communs
  window.myNicks = m => (known[me] && known[me].nicks && known[me].nicks[keyOf(m)]) || [];
  const nicksChanged = () => document.dispatchEvent(new Event('nicks'));
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  document.head.insertAdjacentHTML('beforeend', `<style>
    .pfp{display:inline-block;width:28px;height:28px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:6px;background:var(--line);text-align:center;line-height:28px;font-weight:700}
    #account .who .pfp{display:block;width:48px;height:48px;line-height:48px;margin:0 auto 4px}
    #account label{display:block;margin:10px 0}
    .modal__mine .chip{margin:0 6px 6px 0}
    .modal__mine .nick-add{display:flex;gap:8px;margin:4px 0}
    .modal__mine .nick-add input{flex:1;min-width:0;padding:8px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:8px;font:inherit}
    .modal__mine .nick-saga label{display:flex;align-items:center;gap:8px;margin:6px 0}
    .modal__mine .nick-saga input{width:auto;margin:0}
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

  const button = () => { document.getElementById('account-btn').innerHTML = me ? avatar(me) + escapeHtml(label(me)) : '👤 Compte'; };
  async function show(viewed) {
    try { await load(); } catch (e) {} // hors ligne : noms d'origine
    const who = (attr, list) => list.map(n => `<button type="button" class="btn${n === (attr === 'me' ? me : viewed) ? ' on' : ''}" data-${attr}="${n}">${n ? avatar(n) + escapeHtml(label(n)) : 'Sans compte'}</button>`).join('');
    dialog.innerHTML = `<h2>Qui es-tu ?</h2><div class="who">${who('me', ['', ...NAMES])}</div>
      ${me ? '<p><button type="button" class="btn" data-settings>⚙️ Réglages</button></p>' : ''}
      <h3>Voir un compte</h3><div class="who">${who('see', NAMES)}</div>
      <div id="account-view"></div><button type="button" class="btn" data-close>← Retour</button>`;
    dialog.querySelectorAll('[data-me]').forEach(b => { b.onclick = () => choose(b.dataset.me); });
    dialog.querySelectorAll('[data-see]').forEach(b => { b.onclick = () => show(b.dataset.see); });
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    const gear = dialog.querySelector('[data-settings]');
    if (gear) gear.onclick = settingsView;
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
        '';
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
    const check = (key, text, on) => `<label><input type="checkbox" data-k="${key}"${on ? ' checked' : ''}> ${text}</label>`;
    dialog.innerHTML = `<h2>⚙️ Réglages</h2><p>${avatar(me)}${escapeHtml(label(me))}</p>
      <label>Nom affiché <input id="set-name" maxlength="20" value="${escapeHtml(p.display || me).replace(/"/g, '&quot;')}"></label>
      <button type="button" class="btn" id="set-name-ok">Changer le nom</button>
      <label>Photo de profil <input type="file" id="set-pfp" accept="image/*"></label>
      <button type="button" class="btn" id="set-pfp-off">Retirer la photo</button>
      ${check('shareRatings', 'Les autres peuvent voir mes notes en étoiles', p.shareRatings !== false)}
      ${check('sharePins', 'Les autres peuvent voir mes épingles', p.sharePins !== false)}
      ${check('share', 'Les autres peuvent voir mes notes perso', p.share)}
      <p role="status"></p><button type="button" class="btn" data-back>← Retour</button>`;
    const save = async change => {
      const status = dialog.querySelector('[role=status]');
      try { await call(change); await load(); button(); settingsView(); dialog.querySelector('[role=status]').textContent = 'Enregistré.'; }
      catch (e) { status.textContent = e.message; }
    };
    dialog.querySelectorAll('[data-k]').forEach(c => { c.onchange = () => save({ [c.dataset.k]: c.checked }); });
    dialog.querySelector('#set-name-ok').onclick = () => save({ display: dialog.querySelector('#set-name').value });
    dialog.querySelector('#set-pfp-off').onclick = () => save({ pfp: '' });
    dialog.querySelector('#set-pfp').onchange = async e => {
      try { await save({ pfp: await shrink(e.target.files[0]) }); }
      catch (err) { dialog.querySelector('[role=status]').textContent = 'Image illisible, essaie un JPG ou un PNG.'; }
    };
    dialog.querySelector('[data-back]').onclick = () => show(me);
  }
  document.getElementById('account-btn').onclick = () => show(me);
  if (me) load().then(() => { button(); nicksChanged(); }).catch(() => {});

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
      .map(n => `${label(n)} ${stars(profiles[n].ratings[film])}`).join(' · ');
    const mine = me ? profiles[me] : null;
    let pinned = mine && mine.pins.includes(film);
    let rating = (mine && mine.ratings[film]) || 0;
    box.innerHTML = (others ? `<p>${escapeHtml(others)}</p>` : '') + (!me ? '<p>Choisis un compte (👤) pour épingler et noter ce film.</p>' :
      `<p class="modal__section-title">Mon avis (${escapeHtml(label(me))})</p><button type="button" class="btn pin"></button>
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
    mountNicks(box, movie);
  }

  // « Mes surnoms » : ajout et suppression, avec proposition pour le reste de la saga
  function mountNicks(box, movie) {
    const zone = document.createElement('div');
    zone.innerHTML = `<p class="modal__section-title">Mes surnoms (visibles par moi seulement)</p><div class="nick-list"></div>
      <form class="nick-add"><input maxlength="40" placeholder="Un surnom pour le retrouver" aria-label="Nouveau surnom"><button class="btn">Ajouter</button></form>
      <div class="nick-saga"></div><p class="nick-status" role="status"></p>`;
    box.appendChild(zone);
    const $ = s => zone.querySelector(s);
    const status = t => { $('.nick-status').textContent = t; };
    const has = (list, nick) => list.some(n => normalizeTitle(n) === normalizeTitle(nick));

    const paint = () => {
      $('.nick-list').replaceChildren(...myNicks(movie).map(nick => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'btn chip';
        chip.textContent = nick + ' ✕';
        chip.setAttribute('aria-label', 'Supprimer le surnom ' + nick);
        chip.onclick = () => ask(nick, true);
        return chip;
      }));
    };
    const save = async (films, nick, remove) => {
      status('Enregistrement…');
      try {
        await call({ films: films.map(keyOf), nick, remove });
        await load();
        $('.nick-saga').innerHTML = '';
        $('input').value = '';
        paint();
        nicksChanged();
        status(`« ${nick} » ${remove ? 'retiré' : 'ajouté'}${films.length > 1 ? ` (${films.length} films)` : ''}.`);
      } catch (e) { status(e.message); }
    };
    function ask(nick, remove) {
      // ajout : les films qui n'ont pas ce surnom ; suppression : ceux où je l'ai mis
      const concerned = m => remove ? has(myNicks(m), nick) : !has([...(m.nicknames || []), ...myNicks(m)], nick);
      const here = concerned(movie) ? [movie] : [];
      const others = getRelatedMovies(movie).filter(m => m.id > 0 && concerned(m));
      $('.nick-saga').innerHTML = '';
      status('');
      if (!others.length) {
        if (here.length) save(here, nick, remove);
        else status('Ce film a déjà ce surnom.');
        return;
      }
      $('.nick-saga').innerHTML = `<p>${remove ? 'Retirer' : 'Ajouter'} « ${escapeHtml(nick)} » ${remove ? 'de' : 'à'} ces films de la saga aussi ?</p>
        ${others.map(m => `<label><input type="checkbox" value="${m.id}" checked> ${escapeHtml(m.name)}</label>`).join('')}
        <button type="button" class="btn btn-gold" data-a="yes">Valider avec les films cochés</button>
        ${here.length ? '<button type="button" class="btn" data-a="one">Seulement ce film</button>' : ''}
        <button type="button" class="btn" data-a="back">Annuler</button>`;
      const on = (a, fn) => { const b = $(`[data-a="${a}"]`); if (b) b.onclick = fn; };
      on('yes', () => {
        const films = [...here, ...others.filter(m => $(`.nick-saga input[value="${m.id}"]`).checked)];
        if (films.length) save(films, nick, remove); else status('Aucun film coché.');
      });
      on('one', () => save(here, nick, remove));
      on('back', () => { $('.nick-saga').innerHTML = ''; });
    }
    $('form').onsubmit = e => {
      e.preventDefault();
      const nick = $('input').value.trim();
      if (normalizeTitle(nick)) ask(nick, false); else status('Écris un surnom avec des lettres ou des chiffres.');
    };
    paint();
  }

  const open = openMovieModal;
  openMovieModal = async (id, source, context) => {
    await open(id, source, context);
    const movie = ALL_MOVIES.find(m => m.id === id);
    if (movie && MODAL_ID === id && !document.querySelector('.modal__mine')) mount(movie);
  };
})();
