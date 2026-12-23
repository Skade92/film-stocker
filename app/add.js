// Chargé uniquement dans l'app : boutons « + » et « Push »
(script => document.addEventListener('DOMContentLoaded', () => {
  const token = script.dataset.token;
  const api = async (action, data = {}) => {
    const r = await fetch('/_app/' + action, { method: 'POST', headers: { 'X-Token': token }, body: JSON.stringify(data) });
    const out = await r.json();
    if (!r.ok) throw new Error(out.error);
    return out;
  };
  document.head.insertAdjacentHTML('beforeend', `<style>
    #app-bar{position:fixed;right:20px;bottom:20px;display:flex;gap:10px;z-index:40}
    #app-bar button{box-shadow:0 4px 18px #000a}
    #app-add{width:min(560px,92vw);max-height:86vh;background:var(--bg-raised);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:20px}
    #app-add .nick{margin:4px 4px 4px 0}
    #app-add .nick-add{display:flex;gap:8px;margin:4px 0}
    #app-add label{display:block;margin:8px 0}
    #app-add input:not([type=checkbox]),#app-add select,#app-add textarea{width:100%;box-sizing:border-box;padding:8px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:8px;font:inherit}
    #app-add .hit{display:flex;gap:10px;align-items:center;width:100%;margin:4px 0;text-align:left}
    #app-add .hit img{width:40px}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `
    <div id="app-bar"><button class="btn btn-gold" id="app-plus">+ Ajouter un film</button><button class="btn btn-gold" id="app-push">Push</button></div>
    <dialog id="app-add"><h2 id="app-title">Ajouter un film</h2>
      <form id="app-search"><input placeholder="Titre du film ou de la série" required></form>
      <p id="app-msg" role="status"></p><div id="app-body"></div>
      <button class="btn" type="button" id="app-close">← Retour</button>
    </dialog>`);
  const $ = id => document.getElementById(id);
  document.head.insertAdjacentHTML('beforeend', `<style>
    body{padding-bottom:90px}
    #app-bar{flex-wrap:wrap;justify-content:flex-end;left:auto;max-width:calc(100vw - 40px);padding:8px;background:var(--bg-raised);border:1px solid var(--line);border-radius:16px}
    #app-bar .btn{white-space:nowrap;min-height:44px}
    .app-edit{border-color:var(--gold)!important;color:var(--gold);min-height:44px}
    dialog#app-add{width:min(680px,94vw);max-height:92vh;padding:20px 20px 0}
    #app-add fieldset{border:1px solid var(--line);border-radius:10px;margin:8px 0}
    #app-add .chips{display:flex;flex-wrap:wrap;gap:8px}
    #app-add .chips label{position:relative;display:inline-block;margin:0;padding:0;cursor:pointer}
    #app-add .chips input{position:absolute;opacity:0;width:1px;height:1px;margin:0}
    #app-add .chips span{display:inline-block;white-space:nowrap;padding:10px 18px;border:2px solid var(--line);border-radius:99px}
    #app-add .chips input:checked+span{background:var(--gold);border-color:var(--gold);color:#1a1510;font-weight:600}
    #app-add .chips input:checked+span::before{content:'✓ '}
    #app-add .chips input:focus-visible+span{outline:2px solid var(--focus);outline-offset:2px}
    #app-add .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 12px}
    #app-add summary{display:inline-block;margin:8px 0}
    #app-add .save-bar{position:sticky;bottom:0;padding:12px 0;background:var(--bg-raised);border-top:1px solid var(--line);z-index:2}
    #app-ok{width:100%;justify-content:center;min-height:48px;font-size:17px}
    #app-close{margin:8px 0 16px}
    #app-add .film-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
    #app-add .film-actions .btn{flex:1;justify-content:center;min-height:44px;white-space:nowrap}
    #app-add #app-delete{border-color:#d9736a;color:#d9736a}
    #app-add .swap-card{display:flex;flex-wrap:wrap;gap:16px;line-height:1.5}
    #app-add .swap-card img{width:180px;align-self:flex-start;border-radius:8px}
    #app-add .swap-card>div{flex:1;min-width:240px}
  </style>`);
  const msg = t => { $('app-msg').textContent = t; };
  const run = async (label, fn) => {
    msg(label);
    try { await fn(); } catch (e) {
      msg(e.message);
      if (e.message.includes('clé TMDB') || e.message.includes('401')) askKey();
    }
  };
  // Confirmation dans l'app : renvoie true seulement avec « Oui »
  document.body.insertAdjacentHTML('beforeend', `<dialog id="app-confirm" style="max-width:min(420px,90vw);background:var(--bg-raised);color:var(--text);border:1px solid var(--gold);border-radius:14px;padding:20px">
    <p id="app-question"></p><button type="button" class="btn" id="app-no">Annuler</button> <button type="button" class="btn btn-gold" id="app-yes">Oui</button></dialog>`);
  const ask = question => new Promise(resolve => {
    const box = $('app-confirm');
    let answer = false;
    $('app-question').textContent = question;
    $('app-no').onclick = () => box.close();
    $('app-yes').onclick = () => { answer = true; box.close(); };
    box.addEventListener('close', () => resolve(answer), { once: true });
    box.showModal();
  });
  // Relit movies.json et redessine la grille, sans recharger la page
  async function reloadList() {
    MOVIES_LOADED = null;
    ACTOR_INDEX = null;
    await loadAllMovies();
    applyFilters();
  }
  function askKey() {
    $('app-body').innerHTML = '<label>Clé API TMDB (la même que pour tes scripts)<input id="app-key" type="password"></label><button class="btn btn-gold" id="app-save">Enregistrer la clé</button>';
    $('app-save').onclick = () => run('Enregistrement…', async () => {
      await api('key', { key: $('app-key').value });
      $('app-body').innerHTML = '';
      msg('Clé enregistrée, tu peux relancer ta recherche.');
    });
  }
  function open(title, searching) {
    cancelSearch();
    back = null;
    $('app-title').textContent = title;
    $('app-search').hidden = !searching;
    $('app-body').innerHTML = '';
    msg('');
    $('app-add').showModal();
  }
  $('app-plus').onclick = () => {
    $('app-search').reset();
    open('Ajouter un film', true);
  };
  let back = null; // étape précédente ; sinon on ferme la fenêtre
  $('app-close').onclick = () => back ? back() : $('app-add').close();
  // Les propositions suivent la frappe : on attend une courte pause, et seule la dernière recherche s'affiche
  let timer, latest = 0;
  const cancelSearch = () => { clearTimeout(timer); latest++; };
  async function find() {
    cancelSearch();
    const mine = latest, q = $('app-search').querySelector('input').value.trim();
    if (!q) { $('app-body').innerHTML = ''; msg(''); return; }
    msg('Recherche…');
    try {
      const { results, types } = await api('search', { q });
      if (mine === latest) showResults(results, types);
    } catch (e) {
      if (mine !== latest) return;
      msg(e.message);
      if (e.message.includes('clé TMDB') || e.message.includes('401')) askKey();
    }
  }
  $('app-search').oninput = () => {
    cancelSearch();
    if ($('app-search').querySelector('input').value.trim().length > 1) timer = setTimeout(find, 300);
    else { $('app-body').innerHTML = ''; msg(''); }
  };
  $('app-search').onsubmit = e => { e.preventDefault(); find(); }; // Entrée : tout de suite (titres d'une lettre)
  $('app-add').addEventListener('close', cancelSearch);
  function showResults(results, types) {
      back = null;
      msg(results.length ? 'Clique sur le bon résultat.' : 'Rien trouvé, essaie un autre titre.');
      $('app-body').innerHTML = results.map((r, i) => `<button type="button" class="btn hit" data-i="${i}">${r.poster ? `<img src="https://image.tmdb.org/t/p/w92${escapeHtml(r.poster)}" alt="">` : ''}<span>${escapeHtml(r.title)} (${escapeHtml(r.year || '?')}), ${r.media === 'tv' ? 'série' : 'film'}</span></button>`).join('');
      $('app-body').querySelectorAll('.hit').forEach(b => { b.onclick = () => { cancelSearch(); edit(results[b.dataset.i], results, types); }; });
  }
  const attr = v => escapeHtml(v).replace(/"/g, '&quot;');
  const PLATFORMS = ['DVD', 'disque dur', 'YouTube', 'Prime video'];
  function formHtml(m, types, button) {
    const field = (key, label) => `<label>${label}<input data-k="${key}" value="${attr(m[key] || '')}"></label>`;
    return `<fieldset><legend>Où est le film ?</legend><div class="chips">${PLATFORMS.map(p => `<label><input type="checkbox" value="${p}"${(m.platforms || []).includes(p) ? ' checked' : ''}><span>${p}</span></label>`).join('')}</div></fieldset>
      <div class="cols">${field('name', 'Titre') + field('title_en', 'Titre anglais') + field('annee', 'Année') + field('length', 'Durée')}
      <label>Type<select data-k="type">${types.map(t => `<option${t === m.type ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>` +
      field('genre', 'Catégories (séparées par /)') + field('trailer_url', 'Bande-annonce (YouTube)') +
      `<label>Synopsis<textarea data-k="intrigue" rows="4">${escapeHtml(m.intrigue || '')}</textarea></label>` +
      field('dvd_look', 'Allure du boîtier DVD (vide si tu ne sais pas)') +
      `<div>Surnoms (servent à la recherche, ne s’affichent pas)<div id="app-nicks"></div>
        <div class="nick-add"><input id="app-nick" placeholder="ex. batman"><button type="button" class="btn" id="app-nick-add">Ajouter</button></div></div>
      <p>Cast : ${escapeHtml((m.cast || []).map(c => c.a).join(', ') || 'non renseigné')}</p>
      <div class="save-bar"><button type="button" class="btn btn-gold" id="app-ok">✓ ${button}</button></div>`;
  }
  function nickChip(name) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'btn nick';
    chip.dataset.nick = name;
    chip.textContent = name + ' ✕';
    chip.title = 'Supprimer';
    chip.onclick = () => chip.remove();
    $('app-nicks').appendChild(chip);
  }
  function addNick() {
    const name = $('app-nick').value.trim();
    if (name && ![...$('app-nicks').children].some(c => c.dataset.nick.toLowerCase() === name.toLowerCase())) nickChip(name);
    $('app-nick').value = '';
  }
  function setupNicks(m) {
    (m.nicknames || []).forEach(nickChip);
    $('app-nick-add').onclick = addNick;
    $('app-nick').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addNick(); } };
  }
  // Demande quoi faire sur le reste de la saga, avant d'enregistrer.
  // Renvoie les films choisis (liste vide avec « Non merci »), ou null avec « Retour » : rien n'est enregistré.
  function proposeSaga(movie, nicks, remove, goBack) {
    const has = (m, n) => (m.nicknames || []).some(x => x.toLowerCase() === n.toLowerCase());
    const films = nicks.length
      ? getRelatedMovies(movie).filter(m => m.id > 0 && nicks.some(n => has(m, n) === !!remove)) : [];
    const choice = items => ({ items, nicks, remove: !!remove });
    if (!films.length) return Promise.resolve(choice([]));
    const dialog = $('app-add'), close = $('app-close'), title = $('app-title').textContent;
    const form = [...$('app-body').children];
    const panel = document.createElement('div');
    panel.innerHTML = `<p>${remove ? 'Retirer' : 'Ajouter'} « ${escapeHtml(nicks.join(' », « '))} » ${remove ? 'de' : 'à'} ces films aussi ?</p>` +
      films.map(m => `<label><input type="checkbox" value="${m.id}" checked> ${escapeHtml(m.name)}</label>`).join('') +
      `<button type="button" class="btn btn-gold" data-a="yes">${remove ? 'Retirer des' : 'Ajouter aux'} films cochés</button> <button type="button" class="btn" data-a="no">Non merci</button> <button type="button" class="btn" data-a="back">← Retour</button>`;
    form.forEach(el => { el.hidden = true; });
    $('app-body').appendChild(panel);
    close.hidden = true;
    $('app-title').textContent = 'Le reste de la saga';
    msg('Décoche les films à laisser de côté.');
    return new Promise(resolve => {
      const done = result => {
        dialog.removeEventListener('close', cancel);
        panel.remove();
        form.forEach(el => { el.hidden = false; });
        close.hidden = false;
        $('app-title').textContent = title;
        msg('');
        resolve(result);
      };
      const cancel = () => done(null); // touche Échap
      dialog.addEventListener('close', cancel);
      panel.querySelector('[data-a="back"]').onclick = () => done(null);
      panel.querySelector('[data-a="no"]').onclick = () => done(choice([]));
      panel.querySelector('[data-a="yes"]').onclick = () => done(choice([...panel.querySelectorAll('input:checked')].map(i => {
        const m = films.find(f => f.id === Number(i.value));
        return { index: m.id - 1, name: m.name };
      })));
    });
  }
  async function saveSaga(steps) {
    for (const step of steps) if (step.items.length) await api('nicknames', step);
  }
  function readForm() {
    addNick(); // un surnom tapé mais pas encore validé compte aussi
    const out = {};
    $('app-body').querySelectorAll('[data-k]').forEach(el => { out[el.dataset.k] = el.value.trim(); });
    out.platforms = [...$('app-body').querySelectorAll('input:checked')].map(i => i.value);
    out.nicknames = [...$('app-nicks').children].map(c => c.dataset.nick);
    return out;
  }
  function edit(hit, results, types) {
    run('Récupération de la fiche…', async () => {
      const { movie: m, poster } = await api('details', hit);
      $('app-body').innerHTML = formHtml(m, types, 'Ajouter à la collection');
      setupNicks(m);
      msg('Vérifie, corrige si besoin, puis ajoute.');
      back = () => showResults(results, types);
      $('app-ok').onclick = () => run('Ajout…', async () => {
        const full = { ...m, ...readForm() };
        const step = await proposeSaga(full, full.nicknames);
        if (!step || !await ask(`Ajouter « ${full.name} » (${full.platforms.join(', ') || 'aucune plateforme'}) ?`)) return msg('');
        const out = await api('add', { movie: full, poster });
        if (out.message.endsWith('ajouté.')) await saveSaga([step]);
        await reloadList();
        back = null;
        $('app-body').innerHTML = '';
        $('app-search').reset();
        msg(out.message + ' Tu peux en chercher un autre.');
      });
    });
  }
  // Modification d'un film déjà présent, depuis sa fiche
  function modify(movie) {
    open('Modifier le film', false);
    $('app-body').innerHTML = formHtml(movie, ['Film', 'Dessin Animé', 'Série', 'Spectacle'], 'Enregistrer');
    setupNicks(movie);
    posterEditor(movie);
    $('app-ok').insertAdjacentHTML('afterend', '<div class="film-actions"><button type="button" class="btn" id="app-swap">🔁 C’est un autre film</button><button type="button" class="btn" id="app-delete">🗑 Supprimer le film</button></div>');
    $('app-swap').onclick = () => swapFilm(movie);
    $('app-delete').onclick = () => removeFilm(movie);
    $('app-ok').onclick = () => run('Enregistrement…', async () => {
      // l'id affiché par le site correspond à la position dans le fichier
      const changes = readForm();
      const before = (movie.nicknames || []).map(n => n.toLowerCase());
      const after = changes.nicknames.map(n => n.toLowerCase());
      const saga = { ...movie, ...changes };
      const added = await proposeSaga(saga, changes.nicknames.filter(n => !before.includes(n.toLowerCase())));
      if (!added) return;
      const removed = await proposeSaga(saga, (movie.nicknames || []).filter(n => !after.includes(n.toLowerCase())), true);
      if (!removed) return;
      if (!await ask(`Enregistrer les changements sur « ${movie.name} » ?`)) return msg('');
      await api('update', { index: movie.id - 1, name: movie.name, changes });
      await saveSaga([added, removed]);
      await reloadList();
      $('app-add').close();
      openMovieModal(movie.id);
    });
  }
  async function removeFilm(movie) {
    if (!await ask(`Supprimer « ${movie.name} » de la collection ? S’il est déjà en ligne, tu pourras le restaurer avant le Push.`)) return;
    run('Suppression…', async () => {
      await api('delete', { index: movie.id - 1, name: movie.name });
      await reloadList();
      $('app-add').close();
      closeMovieModal();
      // Fiche ouverte depuis l'aperçu du Push : il se rouvre, on le recalcule
      setTimeout(() => {
        if (!$('app-review').open) return;
        $('app-review').close();
        $('app-push').click();
      }, 100);
    });
  }
  // Comme dans le Ménage : chercher le bon film et remplacer la fiche
  function swapFilm(movie) {
    const form = [...$('app-body').children];
    const panel = document.createElement('div');
    panel.innerHTML = `<form><label>Titre du bon film, puis Entrée<input value="${attr(movie.name)}" required></label><button class="btn btn-gold">🔎 Chercher</button></form><div></div>`;
    form.forEach(el => { el.hidden = true; });
    $('app-body').appendChild(panel);
    $('app-title').textContent = 'C’est un autre film';
    const input = panel.querySelector('input'), out = panel.querySelector('div');
    let asked = 0; // seule la dernière demande s'affiche
    const toForm = () => {
      asked++;
      panel.remove();
      form.forEach(el => { el.hidden = false; });
      $('app-title').textContent = 'Modifier le film';
      back = null;
      msg('');
    };
    async function card(r, results) {
      const mine = ++asked;
      msg('Chargement de la fiche…');
      try {
        const { movie: f, poster } = await api('details', { media: r.media, id: r.id });
        if (mine !== asked || !panel.isConnected) return;
        panel.querySelector('form').hidden = true;
        out.innerHTML = `<div class="swap-card">${poster ? `<img src="https://image.tmdb.org/t/p/w342${attr(poster)}" alt="">` : ''}
          <div><h3>${escapeHtml(f.name)} (${escapeHtml(r.year || '?')})</h3><p>${escapeHtml([f.type, f.genre, f.length].filter(Boolean).join(' · '))}</p>
          <p>${escapeHtml(f.intrigue || 'Pas de synopsis.')}</p><p>Cast : ${escapeHtml(f.cast.map(c => c.a).join(', ') || 'non renseigné')}</p>
          <p><small>Valider remplace le cast, la durée, les catégories et la bande-annonce. Pour l’image et le synopsis, tu choisis juste après.</small></p>
          <button type="button" class="btn btn-gold">✓ C’est bien ce film</button></div></div>`;
        msg('');
        back = () => list(results);
        out.querySelector('button').onclick = async () => {
          const keep = await chooseKeep(movie, f, poster);
          if (!keep) return;
          run('Remplacement…', async () => {
            await api('repair', { index: movie.id - 1, name: movie.name, hit: { media: r.media, id: r.id }, keep });
            await reloadList();
            $('app-add').close();
            openMovieModal(movie.id);
          });
        };
      } catch (e) { if (mine === asked) msg(e.message); }
    }
    function list(results) {
      asked++;
      back = toForm;
      panel.querySelector('form').hidden = false;
      msg(results.length ? 'Clique sur le bon résultat.' : 'Rien trouvé, essaie un autre titre.');
      out.innerHTML = results.map((r, i) => `<button type="button" class="btn hit" data-i="${i}">${r.poster ? `<img src="https://image.tmdb.org/t/p/w92${attr(r.poster)}" alt="">` : ''}<span>${escapeHtml(r.title)} (${escapeHtml(r.year || '?')}), ${r.media === 'tv' ? 'série' : 'film'}</span></button>`).join('');
      out.querySelectorAll('.hit').forEach(b => { b.onclick = () => card(results[b.dataset.i], results); });
    }
    panel.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const mine = ++asked;
      msg('Recherche…');
      try {
        const { results } = await api('search', { q: input.value.trim() });
        if (mine === asked && panel.isConnected) list(results);
      } catch (err) { if (mine === asked) msg(err.message); }
    };
    back = toForm;
    $('app-add').scrollTop = 0;
    panel.querySelector('form').requestSubmit(); // propose tout de suite avec le titre actuel
  }
  // Changer l'affiche : une affiche TMDB ou une image du Mac
  function posterEditor(movie) {
    $('app-body').insertAdjacentHTML('afterbegin', `<details id="app-poster"><summary class="btn">🖼 Changer ou renommer l’affiche</summary>
      <img id="app-current" src="${attr(movie.image_url || '')}" alt="Affiche actuelle" style="width:120px;display:block;margin-bottom:8px">
      ${movie.tmdb_id ? '<button type="button" class="btn" id="app-tmdb">🖼 Affiches TMDB</button>' : ''}
      <label>Nom de l’image<input id="app-filename" value="${attr(movie.name)}"></label>
      <button type="button" class="btn" id="app-rename">✏️ Renommer l’image actuelle</button>
      <label>Ou une image de ton Mac (JPG ou PNG)<input type="file" id="app-file" accept="image/jpeg,image/png"></label>
      <div id="app-chosen" hidden><img alt="Image choisie" style="width:120px;display:block;margin-bottom:8px"><button type="button" class="btn btn-gold" id="app-use">Ajouter cette image</button></div>
      <div id="app-picks" style="display:flex;flex-wrap:wrap;gap:8px"></div></details>`);
    const target = { index: movie.id - 1, name: movie.name };
    const change = async (action, extra, question = `Changer l’affiche de « ${movie.name} » ?`) => {
      const title = $('app-filename').value.trim() || movie.name;
      if (!await ask(`${question} Nom de l’image : « ${title} »`)) return;
      run('Changement de l’affiche…', async () => {
        const { movie: saved } = await api(action, { ...target, title, ...extra });
        $('app-chosen').hidden = true;
        movie.image_url = saved.image_url;
        $('app-current').src = saved.image_url;
        $('app-picks').innerHTML = '';
        await reloadList();
        openMovieModal(movie.id);
        msg(`Image enregistrée : ${saved.image_url.split('/').pop()}. En ligne après un Push.`);
      });
    };
    $('app-file').onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        $('app-chosen').hidden = false;
        $('app-chosen').querySelector('img').src = reader.result;
        $('app-use').onclick = () => change('upload', { data: reader.result.split(',')[1] });
        msg('Vérifie le nom, puis « Ajouter cette image ».');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    };
    $('app-rename').onclick = () => change('rename', {}, 'Renommer l’image ?');
    if (movie.tmdb_id) $('app-tmdb').onclick = () => run('Recherche des affiches…', async () => {
      const { posters } = await api('images', { media: movie.tmdb_media || 'movie', id: movie.tmdb_id });
      $('app-picks').innerHTML = posters.map(p => `<button type="button" class="btn" data-p="${attr(p)}" style="padding:2px"><img src="/_app/thumb${attr(p)}" alt="Affiche proposée" style="width:92px;display:block"></button>`).join('');
      $('app-picks').querySelectorAll('button').forEach(b => { b.onclick = () => change('repair', { poster: b.dataset.p }); });
      msg(posters.length ? 'Clique sur l’affiche voulue.' : 'Aucune affiche trouvée.');
    });
  }
  new MutationObserver(() => {
    const info = document.querySelector('#movie-modal-content .modal__info');
    if (!info || info.querySelector('.app-edit') || !ALL_MOVIES.some(m => m.id === MODAL_ID)) return;
    info.insertAdjacentHTML('beforeend', '<button type="button" class="btn app-edit">✎ Modifier</button>');
    info.querySelector('.app-edit').onclick = () => modify(ALL_MOVIES.find(m => m.id === MODAL_ID));
  }).observe(document.body, { childList: true, subtree: true });
  // ---------- Aperçu avant le push ----------
  document.head.insertAdjacentHTML('beforeend', `<style>
    #app-review{width:min(980px,94vw);height:88vh;padding:0;background:var(--bg-raised);color:var(--text);border:1px solid var(--line);border-radius:14px}
    #app-review[open]{display:flex;flex-direction:column}
    #app-review header,#app-review footer{padding:14px 20px}
    #app-review h2,#app-review p{margin:0}
    #app-list{flex:1;overflow-y:auto;padding:0 20px 20px}
    #app-list h3{margin:18px 0 10px}
    #app-find{width:100%;box-sizing:border-box;margin-top:10px;padding:9px 12px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:8px;font:inherit}
    #app-review footer{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;align-items:center;border-top:1px solid var(--line)}
    #app-review footer p{margin-right:auto}
    .app-note{display:block;padding:0 16px 12px;font-size:13px;opacity:.8}
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="app-review">
      <header><h2>Avant d'envoyer sur GitHub</h2><p id="app-sum" role="status"></p>
        <input type="search" id="app-find" placeholder="🔎 Chercher un film à envoyer" aria-label="Chercher un film à envoyer"><p id="app-none" hidden>Aucun film ne correspond.</p></header>
      <div id="app-list"></div>
      <footer><p id="app-ask"></p>
        <button class="btn" type="button" id="app-cancel">Annuler</button>
        <button class="btn" type="button" id="app-see">👁 Voir la preview</button>
        <button class="btn btn-gold" type="button" id="app-go">Push</button>
      </footer>
    </dialog>`);
  let pending = null, sure = false;
  const shown = () => [...pending.added, ...pending.changed];
  function setSure(value) {
    sure = value;
    $('app-ask').textContent = value ? 'Voulez-vous vraiment push ?' : '';
    $('app-go').textContent = value ? 'Oui, envoyer sur GitHub' : 'Push';
  }
  // Ouvre la vraie fiche du site ; les flèches parcourent les films à envoyer
  function seeMovie(index) {
    const ids = shown().map(x => ALL_MOVIES[x.index]?.id).filter(Boolean);
    $('app-review').close();
    openMovieModal(ALL_MOVIES[index].id, null, { ids });
    const overlay = document.getElementById('movie-modal-overlay');
    const watch = new MutationObserver(() => {
      if (!overlay.classList.contains('hidden')) return;
      watch.disconnect();
      setTimeout(() => $('app-review').showModal()); // après la touche Échap, sinon elle le referme
    });
    watch.observe(overlay, { attributes: true, attributeFilter: ['class'] });
  }
  const undoButton = (key, label) => `<button type="button" class="btn" data-undo="${attr(JSON.stringify(key))}">${label}</button>`;
  // Deux clics pour confirmer, puis on recharge et on rouvre l'aperçu
  function wireUndo() {
    $('app-list').querySelectorAll('[data-undo]').forEach(b => {
      b.onclick = async () => {
        if (!await ask(b.textContent.replace(/^\S+ /, '') + ' ?')) return;
        try {
          await api('restore', { key: JSON.parse(b.dataset.undo), fingerprint: pending.fingerprint });
          await reloadList();
          $('app-review').close();
          $('app-push').click();
        } catch (e) { alert(e.message); }
      };
    });
  }
  // Recherche dans la liste à envoyer : titre français ou anglais, surnoms, sans accents
  function findInList() {
    const q = normalizeTitle($('app-find').value);
    const match = m => !q || [m.name, m.title_en, m.title_orig, ...(m.nicknames || [])].some(t => t && normalizeTitle(t).includes(q));
    let found = 0;
    const show = (el, ok) => { el.style.display = ok ? '' : 'none'; if (ok) found++; };
    $('app-list').querySelectorAll('[data-index]').forEach(el => show(el.parentElement, match(ALL_MOVIES[Number(el.dataset.index)] || {})));
    $('app-list').querySelectorAll('[data-removed]').forEach(el => show(el, match({ name: el.dataset.removed })));
    // un titre de rubrique sans résultat est masqué avec elle
    $('app-list').querySelectorAll('[data-section]').forEach(s => {
      s.style.display = !q || [...s.querySelectorAll('[data-index], [data-removed]')].some(el => (el.dataset.removed ? el : el.parentElement).style.display !== 'none') ? '' : 'none';
    });
    $('app-none').hidden = !q || found > 0;
  }
  $('app-find').oninput = () => { findInList(); $('app-list').scrollTop = 0; };
  function compare({ movie, before, key }) {
    const list = $('app-list'), html = list.innerHTML;
    const LABELS = { name: 'Titre', title_en: 'Titre anglais', length: 'Durée', type: 'Type', genre: 'Catégories', platforms: 'Plateformes',
      image_url: 'Affiche', intrigue: 'Synopsis', cast: 'Cast', trailer_url: 'Bande-annonce', nicknames: 'Surnoms', dvd_look: 'Boîtier DVD', annee: 'Année' };
    const value = (m, k) => {
      const v = m[k];
      if (k === 'image_url') return v ? `<img src="${attr(v)}" alt="" style="width:130px">` : '—';
      const text = k === 'cast' ? (v || []).map(c => c.a).join(', ') : Array.isArray(v) ? v.join(', ') : v;
      return escapeHtml(String(text || '—'));
    };
    const rows = Object.keys(LABELS).filter(k => JSON.stringify(before[k]) !== JSON.stringify(movie[k]))
      .map(k => `<tr><th>${LABELS[k]}</th><td>${value(before, k)}</td><td>${value(movie, k)}</td></tr>`).join('');
    list.innerHTML = `<h3>${escapeHtml(movie.name)}</h3><table style="width:100%;table-layout:fixed;border-spacing:10px;text-align:left;vertical-align:top">
      <tr><th style="width:110px"></th><th>Avant</th><th>Après</th></tr>${rows || '<tr><td colspan="3">Seuls des détails techniques ont changé.</td></tr>'}</table>
      <button type="button" class="btn" id="app-compare-back">← Retour</button> ${undoButton(key, '↩ Revenir comme avant')}`;
    list.scrollTop = 0;
    $('app-find').hidden = true;
    $('app-none').hidden = true;
    $('app-compare-back').onclick = () => { list.innerHTML = html; $('app-find').hidden = false; wireList(); findInList(); };
    wireUndo();
  }
  function wireList() {
    $('app-list').querySelectorAll('[data-index]').forEach(el => { el.onclick = () => seeMovie(Number(el.dataset.index)); });
    $('app-list').querySelectorAll('[data-before]').forEach(b => { b.onclick = () => compare(pending.changed.find(x => x.index === Number(b.dataset.before))); });
    wireUndo();
  }
  function section(title, items) {
    if (!items.length) return '';
    return `<div data-section><h3>${title} (${items.length})</h3><div class="movie-grid">` + items.map(({ index, movie, note }) => {
      const missing = [['image_url', 'affiche'], ['intrigue', 'synopsis'], ['cast', 'cast'], ['trailer_url', 'bande-annonce']]
        .filter(([k]) => !movie[k]?.length).map(([, label]) => label);
      const info = [note, missing.length ? '⚠ manque : ' + missing.join(', ') : ''].filter(Boolean).join(' · ');
      const item = items.find(x => x.index === index);
      const undo = item.before
        ? `<button type="button" class="btn" data-before="${index}">⇆ Voir avant / après</button> ${undoButton(item.key, '↩ Revenir comme avant')}`
        : undoButton(item.key, '✕ Annuler l’ajout');
      return `<div><div data-index="${index}">${movieCardHtml({ ...movie, id: index })}</div><span class="app-note">${escapeHtml(info)}</span>${undo}</div>`;
    }).join('') + '</div></div>';
  }
  $('app-push').onclick = async () => {
    try {
      await loadMovies_();
      pending = await api('preview');
    } catch (err) { alert(err.message); return; }
    const { added, changed, removed, commits } = pending;
    const empty = !added.length && !changed.length && !removed.length && !commits.length;
    $('app-sum').textContent = empty ? 'Rien de nouveau à envoyer.'
      : `${added.length} ajout(s), ${changed.length} modification(s), ${removed.length} suppression(s).`;
    $('app-list').innerHTML = section('Nouveaux films', added) + section('Fiches modifiées', changed) +
      (removed.length ? `<div data-section><h3>Supprimés</h3>` + removed.map(r => `<p data-removed="${attr(r.name)}">${escapeHtml(r.name)} ${undoButton(r.key, '↩ Restaurer')}</p>`).join('') + '</div>' : '') +
      (commits.length ? `<h3>Commits déjà en attente</h3><p>${escapeHtml(commits.join(' · '))}</p>` : '');
    wireList();
    $('app-find').value = '';
    $('app-find').hidden = !added.length && !changed.length && !removed.length;
    findInList();
    $('app-see').disabled = !shown().length;
    $('app-go').disabled = empty;
    setSure(false);
    $('app-review').showModal();
    $('app-list').scrollTop = 0;
  };
  // Vérifie que la page affiche bien le fichier actuel (sinon on recharge)
  async function loadMovies_() {
    const now = await (await fetch('/data/movies.json', { cache: 'no-store' })).json();
    if (now.length !== ALL_MOVIES.length || now.some((m, i) => m.name !== ALL_MOVIES[i].name)) {
      await reloadList();
    }
  }
  $('app-cancel').onclick = () => $('app-review').close();
  $('app-see').onclick = () => seeMovie(shown()[0].index);
  $('app-go').onclick = async () => {
    if (!sure) return setSure(true);
    $('app-go').disabled = true; $('app-go').textContent = 'Envoi…';
    try {
      alert((await api('push', { fingerprint: pending.fingerprint })).message);
      $('app-review').close();
    } catch (err) { alert(err.message); }
    $('app-go').disabled = false;
    setSure(false);
  };
  // ---------- Panneau admin ----------
  document.head.insertAdjacentHTML('beforeend', `<style>
    #app-admin{width:min(860px,94vw);height:86vh;background:var(--bg-raised);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:20px}
    #app-admin .row{border-bottom:1px solid var(--line);padding:10px 0}
    #app-admin .row p{margin:4px 0;white-space:pre-wrap}
    #app-admin .btn{margin:2px}
    #app-admin .on{border-color:var(--gold);color:var(--gold)}
  </style>`);
  $('app-bar').insertAdjacentHTML('afterbegin', '<button class="btn" id="app-admin-btn">🛠 Admin</button>');
  document.body.insertAdjacentHTML('beforeend', '<dialog id="app-admin"></dialog>');
  const panel = $('app-admin');
  const TABS = { all: 'Tout', comment: 'Commentaires', pin: 'Épingles', rating: 'Notes', note: 'Notes perso', ban: 'IP et bannis', log: 'Historique' };
  let tab = 'all', person = '', data = null;
  async function adminCall(body) {
    const r = await fetch('/.netlify/functions/admin', { headers: { 'X-Token': token, 'Content-Type': 'application/json' },
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}) });
    const out = await r.json();
    if (!r.ok) throw new Error(out.error);
    return out;
  }
  const filmName = k => (ALL_MOVIES.find(m => (m.tmdb_id ? `${m.tmdb_media || 'movie'}-${m.tmdb_id}`
    : 't-' + normalizeTitle(m.name).replace(/ /g, '-').slice(0, 100)) === k) || { name: k }).name;
  async function refresh(body) {
    try {
      if (body) await adminCall(body);
      data = await adminCall();
      draw();
    } catch (e) {
      panel.innerHTML = `<p>${escapeHtml(e.message)}</p><button class="btn">← Retour</button>`;
      panel.querySelector('button').onclick = () => panel.close();
    }
  }
  function draw() {
    const items = [...data.comments.map(c => ({ ...c, type: 'comment', name: c.author, film: c.key.split('/')[0] })), ...data.journal]
      .sort((a, b) => b.date.localeCompare(a.date));
    const names = [...new Set(items.map(i => i.name))].sort();
    const shown = items.filter(i => (tab === 'all' || i.type === tab) && (!person || i.name === person));
    const button = (label, body, sure) => `<button class="btn" data-do="${attr(JSON.stringify(body))}"${sure ? ' data-sure="1"' : ''}>${label}</button>`;
    const banButton = ip => data.bans.includes(ip) ? button('Débannir', { action: 'unban', ip })
      : button(ip === data.you ? 'Bannir (⚠ c’est TA connexion)' : 'Bannir cette IP', { action: 'ban', ip }, true);
    const labels = data.labels || {};
    const ipName = ip => labels[ip] ? `${labels[ip]} (${ip})` : ip || '?';
    const ips = [...new Set([...data.bans, ...items.map(i => i.ip).filter(Boolean)])];
    const ipRows = ips.map(ip => `<div class="row"><strong>${escapeHtml(ipName(ip))}</strong>${ip === data.you ? ' (toi)' : ''}${data.bans.includes(ip) ? ' · 🚫 bannie' : ''}<br>
      <input maxlength="40" placeholder="Surnom" value="${attr(labels[ip] || '')}"><button class="btn" data-label="${attr(ip)}">Enregistrer le surnom</button>${banButton(ip)}</div>`).join('');
    const logRows = data.history.map(h => `<div class="row">${escapeHtml(h.what)}<br><small>${new Date(h.date).toLocaleString('fr-FR')}</small><br>
      ${button('↩ Annuler cette action', { action: 'undo', key: h.key }, true)}${button('Effacer définitivement', { action: 'forget', key: h.key }, true)}</div>`).join('');
    const rows = tab === 'ban' ? ipRows : tab === 'log' ? logRows
      : shown.map(i => `<div class="row"><strong>${escapeHtml(i.name)}</strong> ${escapeHtml(i.what || 'a commenté')} « ${escapeHtml(filmName(i.film))} »
          <br><small>${new Date(i.date).toLocaleString('fr-FR')} · IP ${escapeHtml(ipName(i.ip))}${i.ip === data.you ? ' (toi)' : ''}</small>
          ${i.type === 'comment' ? `<p>${escapeHtml(i.text)}</p>${button('Supprimer', { action: 'delete', key: i.key }, true)}${button('Supprimer tous ceux de cette IP', { action: 'purge', ip: i.ip }, true)}` : ''}
          ${i.type === 'comment' ? '' : button('Effacer la ligne', { action: 'forget', log: 'journal', key: i.key }, true)}${banButton(i.ip)}</div>`).join('');
    panel.innerHTML = `<h2>🛠 Admin</h2>
      <div>${Object.entries(TABS).map(([k, l]) => `<button class="btn${k === tab ? ' on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
      <p><select id="admin-person"><option value="">Tout le monde</option>${names.map(n => `<option${n === person ? ' selected' : ''}>${escapeHtml(n)}</option>`).join('')}</select>
      <label><input type="checkbox" id="admin-closed"${data.closed ? ' checked' : ''}> Fermer les nouveaux commentaires</label>
      <button class="btn" id="admin-reload">↻ Actualiser</button></p>
      ${rows || '<p>Rien pour le moment.</p>'}<button class="btn" id="admin-back">← Retour</button>`;
    panel.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; draw(); }; });
    panel.querySelectorAll('[data-label]').forEach(b => {
      b.onclick = async () => { if (await ask('Enregistrer ce surnom ?')) refresh({ action: 'label', ip: b.dataset.label, value: b.previousElementSibling.value }); };
    });
    panel.querySelectorAll('[data-do]').forEach(b => {
      b.onclick = async () => { if (await ask(b.textContent + ' ?')) refresh(JSON.parse(b.dataset.do)); };
    });
    $('admin-person').onchange = e => { person = e.target.value; draw(); };
    $('admin-closed').onchange = async e => {
      const value = e.target.checked;
      if (await ask(value ? 'Fermer les nouveaux commentaires ?' : 'Rouvrir les commentaires ?')) refresh({ action: 'closed', value });
      else e.target.checked = !value;
    };
    $('admin-reload').onclick = () => refresh();
    $('admin-back').onclick = () => panel.close();
  }
  $('app-admin-btn').onclick = () => { panel.innerHTML = '<p>Chargement…</p>'; panel.showModal(); refresh(); };
  // ---------- Ménage dans les fiches ----------
  document.head.insertAdjacentHTML('beforeend', `<style>
    #app-menage{width:min(860px,94vw);height:86vh;box-sizing:border-box;background:var(--bg-raised);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:20px}
    #app-relink{width:min(640px,92vw);max-height:88vh;box-sizing:border-box;background:var(--bg-raised);color:var(--text);border:1px solid var(--gold);border-radius:14px;padding:20px}
    #app-relink h3{margin-top:0}
    #app-relink fieldset{border:0;padding:0;margin:0 0 16px}
    #app-relink legend{font-weight:700;margin-bottom:8px}
    #app-relink .two{display:flex;gap:10px}
    #app-relink label{flex:1;min-width:0;background:var(--bg-card);border:2px solid var(--line);border-radius:10px;padding:10px;cursor:pointer}
    #app-relink label:has(:checked){border-color:var(--gold)}
    #app-relink label img{display:block;width:130px;max-width:100%;margin:8px auto 0;border-radius:8px}
    #app-relink label p{max-height:140px;overflow:auto;font-size:14px;line-height:1.45}
    #app-menage .top{display:flex;justify-content:space-between;align-items:center;gap:10px}
    #app-menage .top h2{margin:0}
    #app-menage .tabs{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
    #app-menage .on{border-color:var(--gold);background:var(--gold);color:#1a1510}
    #app-menage .help{margin:0 0 14px;color:var(--text-dim);line-height:1.5}
    #app-menage .row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;background:var(--bg-card);border:1px solid var(--line);border-radius:14px;padding:14px;margin-bottom:12px}
    #app-menage .row>img{width:92px;border-radius:8px;cursor:zoom-in}
    #app-menage .row strong{cursor:pointer;font-size:17px}
    #app-menage .row>div.picks{flex:0 0 100%}
    #app-menage .row>div.picks:empty{display:none}
    #app-menage .card{display:flex;flex-wrap:wrap;gap:16px;width:100%;line-height:1.5}
    #app-menage .picks .card img{width:180px;align-self:flex-start;border-radius:8px}
    #app-menage .card>div{flex:1;min-width:240px}
    #app-menage .card h3{margin:0}
    #app-menage .picks .card button{width:auto;padding:10px 16px;border:1px solid var(--line)}
    #app-menage .picks .card .btn-gold{background:var(--gold);color:#1a1510}
    #app-menage .why{margin:6px 0 12px;color:var(--gold);font-size:14px;line-height:1.4}
    #app-menage .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}
    #app-menage .choice{text-align:left;padding:10px 12px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:10px;font:inherit;font-weight:600;cursor:pointer}
    #app-menage .choice:hover{border-color:var(--gold)}
    #app-menage .choice small{display:block;margin-top:3px;font-weight:400;color:var(--text-dim)}
    #app-menage .choice.good{border-color:#5f9e6e}
    #app-menage .save{display:flex;gap:8px;margin-top:8px}
    #menage-back{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:200;box-shadow:0 4px 18px #000a}
    #app-menage .row>div{flex:1;min-width:220px}
    #app-menage input{width:100%;box-sizing:border-box;padding:8px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:8px;font:inherit}
    #app-menage .picks{display:flex;flex-wrap:wrap;gap:8px;width:100%}
    #app-menage .picks button{background:none;border:2px solid var(--line);border-radius:8px;padding:2px;color:var(--text);cursor:pointer;width:100px}
    #app-menage .picks img{width:100%;display:block}
  </style>`);
  $('app-bar').insertAdjacentHTML('afterbegin', '<button class="btn" id="app-menage-btn">🧹 Ménage</button>');
  document.body.insertAdjacentHTML('beforeend', '<dialog id="app-menage"></dialog><dialog id="app-relink"></dialog>');
  const box = $('app-menage');
  const LIMIT = 30; // écart moyen de couleur au-delà duquel l'affiche ne ressemble à aucune de TMDB
  let state = { scores: {}, ok: {}, hidden: {} }, part = 'posters', scanning = false, dirty = false, note = '';
  const media = m => m.tmdb_media || 'movie';
  const save = () => api('menage', { state });
  // Signature d'une image : une miniature 12×18, luminosité moyenne retirée
  const signature = src => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const draw = (from, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(from, 0, 0, w, h); return c; };
      const px = draw(draw(img, 48, 72), 12, 18).getContext('2d').getImageData(0, 0, 12, 18).data;
      const v = [...px].filter((_, i) => i % 4 !== 3), mean = v.reduce((a, b) => a + b, 0) / v.length;
      resolve(v.map(x => x - mean));
    };
    img.onerror = () => reject(new Error('image illisible'));
    img.src = src;
  });
  const distance = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length;
  async function score(m) {
    let mine;
    try { mine = await signature(m.image_url); } catch (e) { return 999; } // fichier absent ou abîmé
    const { posters } = await api('images', { media: media(m), id: m.tmdb_id });
    let best = null, failed = 0;
    for (const p of posters) {
      try { const d = distance(mine, await signature('/_app/thumb' + p)); best = best === null ? d : Math.min(best, d); } catch (e) { failed++; }
      if (best !== null && best <= LIMIT) break;
    }
    if (failed && (best === null || best > LIMIT)) throw new Error('vérification incomplète'); // on réessaiera
    return best === null ? null : Math.round(best);
  }
  const toCheck = () => ALL_MOVIES.filter(m => m.tmdb_id && m.image_url && state.scores[m.image_url] === undefined);
  async function scan() {
    if (scanning) { scanning = false; return; }
    scanning = true; note = '';
    const queue = toCheck(), total = queue.length;
    let done = 0, errors = 0, last = '';
    const worker = async () => {
      while (scanning && queue.length) {
        const m = queue.shift();
        try { state.scores[m.image_url] = await score(m); } catch (e) { errors++; last = e.message; }
        done++;
        note = `${done} / ${total} affiches vérifiées…`;
        const line = box.querySelector('#menage-note');
        if (line) line.textContent = note;
        if (done % 20 === 0) { await save(); if (![...box.querySelectorAll('.picks')].some(x => x.childNodes.length)) draw(); }
        if (errors > 8 && errors === done) scanning = false; // rien ne passe : clé ou connexion
      }
    };
    draw();
    await Promise.all([worker(), worker(), worker(), worker()]);
    scanning = false;
    note = errors ? `${errors} non vérifiée(s) (${last}). Relance pour réessayer.` : '';
    await save();
    draw();
  }
  let testing = false, testNote = '';
  const toTest = () => ALL_MOVIES.filter(m => m.trailer_url && (state.checked || {})[m.trailer_url] === undefined);
  async function testTrailers() {
    if (testing) { testing = false; return; }
    testing = true;
    const queue = toTest(), total = queue.length;
    let done = 0, failed = 0, why = '';
    draw();
    for (const m of queue) {
      if (!testing) break;
      try {
        const out = await api('check_trailer', { url: m.trailer_url });
        if (out.state === 'inconnu') { failed++; why = out.why; }
        else { failed = 0; state.checked[m.trailer_url] = out.state === 'ok' ? '' : out.why; }
      } catch (e) { failed++; why = e.message; }
      done++;
      testNote = `${done} / ${total} vérifiées…`;
      const line = box.querySelector('#menage-test-note');
      if (line) line.textContent = testNote;
      if (done % 10 === 0) { await save(); if (![...box.querySelectorAll('.picks')].some(x => x.childNodes.length)) draw(); }
      if (failed >= 5) break; // YouTube bloque : inutile d'insister
      await new Promise(r => setTimeout(r, 500));
    }
    testing = false;
    testNote = failed >= 5 ? `Arrêté : ${why}. Réessaie plus tard.` : '';
    await save();
    draw();
  }
  // Pourquoi une affiche est douteuse (ou '' si rien à signaler)
  function doubt(m) {
    if (state.ok[m.image_url]) return '';
    if (!m.image_url) return 'pas d’affiche';
    const twins = m.tmdb_id ? ALL_MOVIES.filter(o => o !== m && o.tmdb_id === m.tmdb_id && media(o) === media(m)) : [];
    if (twins.length) return 'même film TMDB que « ' + twins.map(o => o.name).join(' », « ') + ' »';
    const s = state.scores[m.image_url];
    if (s === 999) return 'fichier d’affiche illisible';
    return s > LIMIT ? 'ne ressemble à aucune affiche TMDB de ce film' : '';
  }
  const masked = (kind, m) => state.hidden[kind + ':' + m.name];
  const lists = () => ({
    broken: ALL_MOVIES.filter(m => m.trailer_url && (state.checked || {})[m.trailer_url] && !masked('broken', m)),
    posters: ALL_MOVIES.filter(doubt).sort((a, b) => (state.scores[b.image_url] || 0) - (state.scores[a.image_url] || 0)),
    trailers: ALL_MOVIES.filter(m => !m.trailer_url && !masked('trailers', m)),
    cases: ALL_MOVIES.filter(m => (m.platforms || []).includes('DVD') && !m.dvd_look && !masked('cases', m)),
  });
  function draw() {
    if (!box.open) return;
    const all = lists(), names = { posters: 'Affiches douteuses', broken: 'Bandes-annonces cassées', trailers: 'Sans bande-annonce', cases: 'Boîtiers non décrits' };
    const choice = (a, title, help, cls = '') => `<button type="button" class="choice ${cls}" data-a="${a}">${title}<small>${help}</small></button>`;
    const field = (key, hint) => `<div class="save"><input data-f="${key}" placeholder="${hint}"><button class="btn btn-gold" data-a="save">Enregistrer</button></div>`;
    const why = m => {
      const text = doubt(m);
      return text.startsWith('même film') ? `⚠ Deux fiches sont reliées au ${text}. Clique sur l’image pour vérifier le synopsis et le cast.` : '⚠ ' + text.charAt(0).toUpperCase() + text.slice(1) + '.';
    };
    const row = m => {
      const extra = part === 'posters'
        ? `<p class="why">${escapeHtml(why(m))}</p><div class="choices">${choice('ok', '✓ Tout est correct', 'Ne plus me le signaler', 'good')}${choice('pick', '🖼 Changer l’image', 'Bon film, mauvaise affiche')}${choice('other', '🔁 C’est un autre film', 'Chercher le bon et remplacer la fiche')}</div>`
        : (part === 'cases' ? field('dvd_look', 'ex. Tranche noire, titre blanc')
            : (part === 'broken' ? `<p class="why">⚠ ${escapeHtml(state.checked[m.trailer_url])}</p>` : '')
              + field('trailer_url', 'Colle le lien YouTube') + '<button type="button" class="btn" data-a="suggest" style="margin-top:8px">🔎 Proposer une vidéo</button> ')
          + '<button type="button" class="btn" data-a="hide" style="margin-top:8px">🚫 Ne plus afficher</button>';
      return `<div class="row" data-i="${m.id - 1}"><img loading="lazy" src="${attr(m.image_url || '')}" alt=""><div><strong>${escapeHtml(m.name)}</strong>${extra}</div><div class="picks"></div></div>`;
    };
    const left = toCheck().length;
    const head = part !== 'posters' ? '' : `<p><button class="btn btn-gold" id="menage-scan">${scanning ? 'Arrêter' : left ? `🔎 Vérifier ${left} affiche(s)` : '✓ Tout est vérifié'}</button> <span id="menage-note">${escapeHtml(note)}</span></p>`;
    const unchecked = toTest().length;
    const tester = part !== 'broken' ? '' : `<p><button class="btn btn-gold" id="menage-test">${testing ? 'Arrêter' : unchecked ? `🔎 Vérifier ${unchecked} bande(s)-annonce(s)` : '✓ Tout est vérifié'}</button> <span id="menage-test-note">${escapeHtml(testNote)}</span></p>`;
    const top = box.scrollTop;
    const HELP = { broken: 'Lance la vérification (compte plusieurs minutes, tu peux l’arrêter et la reprendre). Puis choisis une autre vidéo.',
      posters: 'Regarde chaque image et choisis ce qui convient. Clique sur l’image pour voir la fiche entière. Un film signalé n’est pas forcément faux.',
      trailers: 'Colle le lien d’une vidéo YouTube, puis Enregistrer.', cases: 'Décris le boîtier du DVD comme tu le vois sur l’étagère. Si tu ne sais pas, laisse vide.' };
    box.innerHTML = `<div class="top"><h2>🧹 Ménage</h2><button class="btn" id="menage-close">✕ Fermer</button></div>
      <div class="tabs">${Object.entries(names).map(([k, l]) => `<button class="btn${k === part ? ' on' : ''}" data-part="${k}">${l} (${all[k].length})</button>`).join('')}</div>
      <p class="help">${HELP[part]}</p>${head}${tester}${all[part].map(row).join('') || '<p>✓ Rien à faire ici.</p>'}`;
    if (all[part].length) {
      box.querySelector('.help').insertAdjacentHTML('afterend', `<p><button type="button" class="btn" id="menage-copy">📋 Copier les ${all[part].length} titres</button></p>`);
      box.querySelector('#menage-copy').onclick = async e => {
        const button = e.currentTarget, text = lists()[part].map(m => m.name).join('\n');
        try { await navigator.clipboard.writeText(text); }
        catch (err) { // secours si le presse-papiers est refusé
          const area = document.createElement('textarea');
          area.value = text;
          box.appendChild(area);
          area.select();
          const done = document.execCommand('copy');
          area.remove();
          if (!done) { button.textContent = 'Copie impossible'; return; }
        }
        button.textContent = '✓ Titres copiés';
      };
    }
    const count = Object.keys(state.hidden).filter(k => k.startsWith(part + ':')).length;
    if (count) {
      box.insertAdjacentHTML('beforeend', `<button type="button" class="btn" id="menage-unhide">Réafficher les films masqués (${count})</button>`);
      box.querySelector('#menage-unhide').onclick = async () => {
        if (!await ask(`Réafficher ${count} film(s) masqué(s) ?`)) return;
        Object.keys(state.hidden).filter(k => k.startsWith(part + ':')).forEach(k => delete state.hidden[k]);
        await save(); draw();
      };
    }
    box.scrollTop = top;
    box.querySelectorAll('[data-part]').forEach(b => { b.onclick = () => { part = b.dataset.part; box.scrollTop = 0; draw(); }; });
    box.querySelector('#menage-close').onclick = () => box.close();
    const test = box.querySelector('#menage-test');
    if (test) { test.disabled = !testing && !unchecked; test.onclick = testTrailers; }
    const go = box.querySelector('#menage-scan');
    if (go) { go.disabled = !scanning && !left; go.onclick = scan; }
    box.querySelectorAll('.row>img, .row strong').forEach(el => { el.onclick = () => peek(Number(el.closest('.row').dataset.i) + 1); });
    box.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => act(b.dataset.a, b.closest('.row')); });
  }
  // En reliant un autre film : garder ou remplacer l'image et le synopsis. Rend null si on annule.
  const chooseKeep = (m, f, poster) => new Promise(resolve => {
    const dlg = $('app-relink');
    // « garder » est coché d'office quand la fiche a déjà quelque chose
    const option = (name, value, label, content, checked) => `<label><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}> <b>${label}</b>${content}</label>`;
    const part = (name, title, mine, theirs) => `<fieldset><legend>${title}</legend><div class="two">
      ${mine ? option(name, 'keep', 'Garder', mine, true) : ''}${theirs ? option(name, 'new', 'Remplacer', theirs, !mine) : ''}
      </div>${theirs ? '' : '<p>TMDB n’en propose pas : rien ne change.</p>'}</fieldset>`;
    const picture = src => src ? `<img src="${attr(src)}" alt="">` : '';
    const text = t => t ? `<p>${escapeHtml(t)}</p>` : '';
    dlg.innerHTML = `<h3>Relier « ${escapeHtml(m.name)} » à « ${escapeHtml(f.name)} »</h3>
      ${part('image', 'Image', picture(m.image_url), picture(poster && 'https://image.tmdb.org/t/p/w342' + poster))}
      ${part('intrigue', 'Synopsis', text(m.intrigue), text(f.intrigue))}
      <p><button type="button" class="btn btn-gold" data-k="yes">✓ Relier le film</button> <button type="button" class="btn" data-k="no">Annuler</button></p>`;
    dlg.returnValue = '';
    dlg.onclose = () => resolve(dlg.returnValue === 'yes'
      ? [...dlg.querySelectorAll('input[value="keep"]:checked')].map(i => i.name) : null);
    dlg.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => dlg.close(b.dataset.k); });
    dlg.showModal();
  });
  async function act(what, row) {
    const m = ALL_MOVIES[Number(row.dataset.i)], picks = row.querySelector('.picks');
    const target = { index: m.id - 1, name: m.name };
    const fix = async (extra, confirmed) => {
      if (!confirmed && !await ask(`Remplacer l’affiche de « ${m.name} » ?`)) return;
      picks.textContent = 'Remplacement…';
      try {
        const { movie } = await api('repair', { ...target, ...extra });
        const id = m.id;
        Object.assign(m, movie, { id });
        state.ok[m.image_url] = true; dirty = true;
        await save(); draw();
      } catch (e) { picks.textContent = e.message; }
    };
    // Aperçu du film proposé : rien n'est remplacé avant « C'est bien ce film »
    const card = async (r, goBack) => {
      picks.textContent = 'Chargement de la fiche…';
      try {
        const { movie: f, poster } = await api('details', { media: r.media, id: r.id });
        picks.innerHTML = `<div class="card">${poster ? `<img src="https://image.tmdb.org/t/p/w342${attr(poster)}" alt="">` : ''}
          <div><h3>${escapeHtml(f.name)} (${escapeHtml(r.year || '?')})</h3><p>${escapeHtml([f.type, f.genre, f.length].filter(Boolean).join(' · '))}</p>
          <p>${escapeHtml(f.intrigue || 'Pas de synopsis.')}</p><p>Cast : ${escapeHtml(f.cast.map(c => c.a).join(', ') || 'non renseigné')}</p>
          <p><small>Valider remplace le cast, la durée, les catégories et la bande-annonce. Pour l’image et le synopsis, tu choisis juste après.</small></p>
          <button type="button" class="btn btn-gold" data-c="yes">✓ C’est bien ce film</button> <button type="button" class="btn" data-c="back">← Retour</button></div></div>`;
        picks.querySelector('[data-c="yes"]').onclick = async () => {
          const keep = await chooseKeep(m, f, poster);
          if (keep) fix({ hit: { media: r.media, id: r.id }, keep }, true);
        };
        picks.querySelector('[data-c="back"]').onclick = goBack;
        picks.firstElementChild.scrollIntoView({ block: 'nearest' });
      } catch (e) { picks.textContent = e.message; }
    };
    const choices = (items, choose) => {
      picks.innerHTML = items.map((x, i) => `<button type="button" data-n="${i}">${x.poster ? `<img src="/_app/thumb${attr(x.poster)}" alt="">` : ''}${escapeHtml(x.label)}</button>`).join('') || 'Rien trouvé.';
      picks.querySelectorAll('button').forEach(b => { b.onclick = () => choose(items[b.dataset.n]); });
    };
    try {
      if (what === 'ok') { if (!await ask(`Ne plus signaler « ${m.name} » ?`)) return; state.ok[m.image_url] = true; await save(); draw(); }
      else if (what === 'suggest') {
        const rejected = m.trailer_url ? [m.trailer_url] : [];
        const propose = async () => {
          picks.textContent = 'Recherche sur YouTube…';
          try {
            const v = await api('suggest_trailer', { name: m.name, exclude: rejected });
            if (!v.url) { picks.textContent = 'Aucune autre vidéo fiable trouvée : colle un lien à la main.'; return; }
            picks.innerHTML = `<div style="width:100%"><iframe src="https://www.youtube.com/embed/${attr(v.id)}" title="${attr(v.title)}" allow="fullscreen" style="width:100%;aspect-ratio:16/9;border:0"></iframe>
              <p>${escapeHtml(v.title)}</p><p><a href="${attr(v.url)}" target="_blank">Ouvrir sur YouTube</a></p>
              <button type="button" class="btn btn-gold" data-v="yes">✓ Garder cette vidéo</button> <button type="button" class="btn" data-v="no">Une autre</button></div>`;
            picks.querySelector('[data-v="no"]').onclick = () => { rejected.push(v.url); propose(); };
            picks.querySelector('[data-v="yes"]').onclick = async () => {
              if (!await ask(`Mettre cette bande-annonce sur « ${m.name} » ?`)) return;
              try {
                const changes = { name: m.name, platforms: m.platforms, trailer_url: v.url };
                await api('update', { ...target, changes });
                Object.assign(m, changes); state.checked[v.url] = ''; dirty = true;
                await save(); draw();
              } catch (e) { picks.textContent = e.message; }
            };
          } catch (e) { picks.textContent = e.message; }
        };
        await propose();
      } else if (what === 'hide') {
        if (!await ask(`Ne plus afficher « ${m.name} » dans cette liste ?`)) return;
        state.hidden[part + ':' + m.name] = true;
        await save(); draw();
      } else if (what === 'save') {
        const input = row.querySelector('input'), value = input.value.trim();
        if (!value || !await ask(`Enregistrer pour « ${m.name} » ?`)) return;
        const changes = { name: m.name, platforms: m.platforms, [input.dataset.f]: value };
        await api('update', { ...target, changes });
        Object.assign(m, changes); dirty = true; draw();
      } else if (what === 'pick') {
        if (!m.tmdb_id) return act('other', row);
        picks.textContent = 'Recherche des affiches…';
        const { posters } = await api('images', { media: media(m), id: m.tmdb_id });
        choices(posters.map(p => ({ poster: p, label: '' })), x => fix({ poster: x.poster }));
      } else if (what === 'other') {
        picks.innerHTML = '<input placeholder="Titre du bon film, puis Entrée">';
        const input = picks.querySelector('input');
        input.value = m.name;
        input.focus();
        input.onkeydown = async e => {
          if (e.key !== 'Enter') return;
          try {
            const { results } = await api('search', { q: input.value });
            choices(results.map(r => ({ ...r, label: `${r.title} (${r.year || '?'})` })), r => card(r, () => input.onkeydown({ key: 'Enter' })));
          } catch (err) { picks.textContent = err.message; }
        };
      }
    } catch (e) { picks.textContent = e.message; }
  }
  // Voir la fiche en grand, puis revenir au ménage au même endroit
  let peeking = false;
  function peek(id) {
    const top = box.scrollTop;
    const ids = lists()[part].map(m => m.id);
    peeking = true; // fermeture provisoire : la vérification continue
    box.close();
    openMovieModal(id, null, { ids });
    const overlay = document.getElementById('movie-modal-overlay'); // créée à la première ouverture
    document.body.insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-gold" id="menage-back">← Retour au ménage</button>');
    $('menage-back').onclick = () => closeMovieModal();
    const watch = new MutationObserver(() => {
      if (!overlay.classList.contains('hidden')) return;
      watch.disconnect();
      $('menage-back').remove();
      setTimeout(() => { peeking = false; box.showModal(); draw(); box.scrollTop = top; }); // après la touche Échap
    });
    watch.observe(overlay, { attributes: true, attributeFilter: ['class'] });
  }
  box.addEventListener('close', () => { if (peeking) return; scanning = false; testing = false; if (dirty) { dirty = false; reloadList(); } });
  $('app-menage-btn').onclick = async () => {
    try { const s = await api('menage'); state = { scores: s.scores || {}, ok: s.ok || {}, hidden: s.hidden || {}, checked: s.checked || {} }; } catch (e) { alert(e.message); return; }
    box.showModal(); draw();
  };
}))(document.currentScript);
