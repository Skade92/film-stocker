// emplacements.js — où se trouve le DVD, modifiable par tous les visiteurs
(() => {
  const keyOf = m => m.tmdb_id ? `${m.tmdb_media || 'movie'}-${m.tmdb_id}`
    : 't-' + normalizeTitle(m.name).replace(/ /g, '-').slice(0, 100);
  const text = p => { const [c, n] = p.split('-'); return `colonne ${c} en partant de la gauche, ${n === 'milieu' ? 'au milieu' : 'en ' + n}`; };

  async function call(film, place) {
    const res = await fetch(`/.netlify/functions/emplacements?film=${film}`, place === undefined ? {}
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ place }) });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error((data && data.error) || 'Signalement indisponible pour le moment.');
    return data;
  }

  function mount(box, movie) {
    const film = keyOf(movie);
    let place = movie.emplacement || null;   // null : inconnu, '' : plus à sa place
    const button = (label, action) => `<button type="button" class="btn" data-do="${action}">${label}</button>`;
    function show(step, message = '') {
      // plus à sa place et nouvel endroit inconnu : on n'affiche rien
      let html = place === '' ? '' : `<div><strong>Emplacement du DVD :</strong> ${place ? text(place) : 'non renseigné'}</div>`;
      if (step === 'confirm') {
        html += `<div>Confirmer que le DVD n’est plus à cette place ? ${button('Oui', 'gone')} ${button('Annuler', 'back')}</div>`;
      } else if (step === 'pick') {
        html += `<div>Nouvel emplacement :
          <select aria-label="Colonne">${[1, 2, 3, 4, 5, 6].map(c => `<option value="${c}">Colonne ${c}</option>`).join('')}</select>
          <select aria-label="Hauteur"><option value="haut">Haut</option><option value="milieu">Milieu</option><option value="bas">Bas</option></select>
          ${button('Enregistrer', 'save')} ${button('Annuler', 'back')}</div>`;
      } else {
        html += `<div>${place ? button('Le DVD n’est plus à cette place', 'confirm') + ' ' : ''}${button(place ? 'Corriger l’emplacement' : 'Indiquer l’emplacement', 'pick')}</div>`;
      }
      box.innerHTML = html + `<small role="status">${message}</small>`;
      if (step === 'pick' && place) {
        const [c, n] = place.split('-');
        const [col, level] = box.querySelectorAll('select');
        col.value = c; level.value = n;
      }
    }
    async function save(value, step) {
      box.querySelectorAll('button').forEach(b => { b.disabled = true; });
      try {
        await call(film, value);
        place = value;
        show(step, 'Enregistré.');
      } catch (e) { show('', escapeHtml(e.message)); }
    }
    box.addEventListener('click', e => {
      const action = e.target.dataset.do;
      if (!action) return;
      if (action === 'gone') save('', 'pick');
      else if (action === 'save') save([...box.querySelectorAll('select')].map(s => s.value).join('-'), '');
      else show(action === 'back' ? '' : action);
    });
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    box.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    show('');
    call(film).then(d => { if (d.place !== null) { place = d.place; show(''); } }).catch(() => {});
  }

  // La fiche est redessinée à chaque film : on ajoute le bloc dès qu'elle apparaît
  new MutationObserver(() => {
    const info = document.querySelector('#movie-modal-content .modal__info');
    if (!info || info.querySelector('.modal__place')) return;
    const movie = ALL_MOVIES.find(m => m.id === MODAL_ID);
    const title = document.querySelector('#movie-modal-content .modal__title');
    if (!movie || !(movie.platforms || []).includes('DVD') || title.textContent !== movie.name) return;
    const box = document.createElement('div');
    box.className = 'modal__place';
    info.prepend(box);
    mount(box, movie);
  }).observe(document.body, { childList: true, subtree: true });
})();
