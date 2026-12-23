// comments.js — commentaires sous chaque fiche, avec correcteur d'orthographe
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .modal__comments{padding:0 32px 30px}
    .modal.actor-view>.modal__comments,.modal.playing>.modal__comments{display:none}
    .comment{border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin-bottom:8px}
    .comment p{margin:4px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
    .comment small{color:var(--text-dim)}
    .comment button{float:right}
    .modal__comments input,.modal__comments textarea{width:100%;box-sizing:border-box;margin:4px 0;padding:8px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:8px;font:inherit}
    @media (max-width:600px){.modal__comments{padding:0 20px 24px}}
  </style>`);

  // Repère stable : l'identifiant TMDB (la position dans movies.json peut changer)
  const keyOf = m => m.tmdb_id ? `${m.tmdb_media || 'movie'}-${m.tmdb_id}`
    : 't-' + normalizeTitle(m.name).replace(/ /g, '-').slice(0, 100);

  async function request(film, options = {}, extra = '') {
    const res = await fetch(`/.netlify/functions/commentaires?film=${film}${extra}`, options);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error((data && data.error) || 'Commentaires indisponibles.');
    return data;
  }

  // Applique la première suggestion de LanguageTool à chaque faute
  async function correct(text) {
    const res = await fetch('https://api.languagetool.org/v2/check', { method: 'POST', body: new URLSearchParams({ text, language: 'fr' }) });
    if (!res.ok) throw new Error();
    const { matches } = await res.json();
    return matches.reverse().reduce((t, m) => m.replacements.length
      ? t.slice(0, m.offset) + m.replacements[0].value + t.slice(m.offset + m.length) : t, text);
  }

  function mount(movie) {
    const film = keyOf(movie);
    const box = document.createElement('div');
    box.className = 'modal__comments';
    box.innerHTML = `<p class="modal__section-title">Commentaires</p><div class="comment-list">Chargement…</div>
      <textarea rows="3" maxlength="1000" lang="fr" spellcheck="true" placeholder="Avis, qualité du DVD, langue…"></textarea>
      <button type="button" class="btn comment-fix">Corriger l'orthographe</button>
      <button type="button" class="btn btn-gold comment-send">Publier</button>
      <p class="comment-status" role="status"></p>`;
    // les flèches et le glissement servent à écrire, pas à changer de film
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    box.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    const $ = s => box.querySelector(s);
    const status = t => { $('.comment-status').textContent = t; };
    const area = $('textarea');
    const admin = () => document.querySelector('script[data-token]');

    async function load() {
      try {
        const { comments } = await request(film);
        if (window.family) await family.load().catch(() => {});
        $('.comment-list').innerHTML = comments.map(c => `<div class="comment">${admin() ? `<button type="button" class="btn" data-id="${escapeHtml(c.id)}" aria-label="Supprimer">✕</button>` : ''}
          ${c.profile && window.family ? family.avatar(c.profile) : `<span class="pfp">?</span>`}<strong>${escapeHtml(c.profile && window.family ? family.label(c.profile) : c.author)}</strong> <small>${new Date(c.date).toLocaleDateString('fr-FR')}</small><p>${escapeHtml(c.text)}</p></div>`).join('') || '<p>Aucun commentaire pour le moment.</p>';
        box.querySelectorAll('[data-id]').forEach(b => {
          b.onclick = async () => {
            if (b.textContent === '✕') { b.textContent = 'Supprimer ?'; return; }
            try {
              await request(film, { method: 'DELETE', headers: { 'X-Token': admin().dataset.token } }, '&id=' + encodeURIComponent(b.dataset.id));
              load();
            } catch (e) { status(e.message); }
          };
        });
      } catch (e) { $('.comment-list').textContent = e.message; }
    }

    let before = null;
    $('.comment-fix').onclick = async () => {
      const button = $('.comment-fix');
      if (before !== null) { area.value = before; before = null; button.textContent = "Corriger l'orthographe"; status(''); return; }
      if (!area.value.trim()) return;
      status('Correction…');
      try {
        const original = area.value;
        const fixed = await correct(original);
        if (fixed === original) { status('Aucune faute trouvée.'); return; }
        before = original;
        area.value = fixed;
        button.textContent = 'Annuler la correction';
        status('Corrigé, relis avant de publier.');
      } catch (e) { status('Correcteur indisponible pour le moment.'); }
    };
    area.oninput = () => { before = null; $('.comment-fix').textContent = "Corriger l'orthographe"; };
    $('.comment-send').onclick = async () => {
      if (!area.value.trim()) return;
      $('.comment-send').disabled = true;
      try {
        await request(film, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ author: window.family ? family.label(currentProfile()) : '', profile: window.currentProfile ? currentProfile() : '', text: area.value }) });
        area.value = '';
        area.oninput();
        status('Commentaire publié.');
        await load();
      } catch (e) { status(e.message); }
      $('.comment-send').disabled = false;
    };
    document.getElementById('movie-modal-content').appendChild(box);
    load();
  }

  const open = openMovieModal;
  openMovieModal = async (id, source, context) => {
    await open(id, source, context);
    const movie = ALL_MOVIES.find(m => m.id === id); // uniquement les films de la collection
    if (movie && MODAL_ID === id && !document.querySelector('.modal__comments')) mount(movie);
  };
})();
