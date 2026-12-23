// sagas.js — numéro de chaque film dans sa saga (« film 3 sur 8 »)
// Une liste par saga, dans l'ordre. « | » sépare les titres possibles d'un même film.
// Les films que tu n'as pas sont listés aussi : le numéro reste juste, et il s'affiche tout seul si tu les ajoutes.
const SAGAS = {
  'Harry Potter': ['Harry Potter 1 - à l\'École des sorciers', 'Harry Potter 2 - et la Chambre des Secrets', 'Harry Potter 3 - et le Prisonnier d\'Askaban', 'Harry Potter 4 - et la Coupe de Feu', 'Harry Potter 5 - et l\'ordre du phoenix', 'Harry Potter 6 - et le Prince de sang mêlé', 'Harry Potter 7 - et les Reliques de la Mort 1', 'Harry Potter 7 - et les Reliques de la Mort 2'],
  'Star Wars': ['Star Wars 1 La menace fantôme', 'Star Wars 2 L\'attaque des clones', 'Star Wars 3 La Revanche des Sith', 'Star Wars 4 Un nouvel espoir', 'Star Wars 5 L\'empire contre-attaque', 'Star Wars 6 Le retour du Jedi', 'Star Wars 7 Le Réveil de la Force', 'Les Derniers Jedi|The Last Jedi', 'L\'Ascension de Skywalker|The Rise of Skywalker'],
  'James Bond': ['James Bond 007 contre Dr. No|Dr. No', 'Bons baisers de Russie', 'Goldfinger', 'Opération Tonnerre', 'On ne vit que deux fois', 'Au service secret de Sa Majesté', 'Les diamants sont éternels', 'Vivre et laisser mourir', 'L\'Homme au pistolet d\'or', 'L\'Espion qui m\'aimait', 'Moonraker', 'Rien que pour vos yeux', 'Octopussy', 'Dangereusement vôtre', 'Tuer n\'est pas jouer', 'Permis de tuer', 'Golden Eyes|GoldenEye', 'James Bond - Demain ne meurt jamais|Demain ne meurt jamais|Tomorrow Never Dies', 'Le monde ne suffit pas|The World Is Not Enough', 'Meurs un autre jour', 'Casino Royale', 'Quantum of Solace', 'Skyfall', 'Spectre', 'Mourir peut attendre|No Time to Die'],
  'Le Seigneur des Anneaux': ['Le Seigneur des Anneaux - La Communauté de l\'anneau', 'Le Seigneur des Anneaux - Les Deux Tours', 'Le Seigneur des Anneaux - Le Retour du Roi'],
  'Le Hobbit': ['Le Hobbit : Un voyage inattendu', 'La Désolation de Smaug|The Desolation of Smaug', 'La Bataille des Cinq Armées|The Battle of the Five Armies'],
  'Pirates des Caraïbes': ['Pirates des Caraïbes : La Malédiction du Black Pearl', 'Pirates des Caraïbes - Le Secret du coffre maudit', 'Pirates des Caraïbes : Jusqu\'au bout du monde', 'La Fontaine de Jouvence|On Stranger Tides', 'Pirates des Caraïbes - La Vengeance de Salazar'],
  'Matrix': ['Matrix', 'Matrix Reloaded', 'Matrix Revolutions', 'The Matrix 4 Resurrections'],
  'Indiana Jones': ['Indiana Jones et l\'arche perdue', 'Indiana Jones et le temple maudit', 'Indiana Jones et la dernière croisade', 'Indiana Jones et le royaume du crâne de cristal', 'Indiana Jones et le cadran de la destinée|Indiana Jones and the Dial of Destiny'],
  'Die Hard': ['Die Hard - Piège de Cristal', 'Die Hard 2 - 58 Minutes pour Vivre', 'Die Hard 3 - Une Journée en Enfer', 'Die Hard 4 - Retour en Enfer', 'Die Hard : Belle journée pour mourir|A Good Day to Die Hard'],
  'Terminator': ['Terminator', 'Terminator 2', 'Terminator 3', 'Terminator Renaissance|Terminator Salvation', 'Terminator Genisys', 'Terminator: Dark Fate'],
  'Alien': ['Alien', 'Aliens', 'Alien 3', 'Alien, la résurrection|Alien Resurrection', 'Prometheus', 'Alien: Covenant', 'Alien: Romulus'],
  'Jason Bourne': ['La mémoire dans la peau', 'La Mort dans la Peau', 'La vengeance dans la peau', 'Jason Bourne : L\'Héritage', 'Jason Bourne'],
  'Jack Reacher': ['Jack Reacher', 'Jack Reacher 2'],
  'Mission Impossible': ['Mission Impossible 1', 'Mission Impossible 2', 'Mission Impossible 3', 'Mission Impossible - Ghost Protocol', 'Mission Impossible - Rogue Nation', 'Mission Impossible - Fallout', 'Mission: Impossible - Dead Reckoning', 'Mission: Impossible - The Final Reckoning'],
  'Fast & Furious': ['Fast & Furious', 'Fast and Furious 2', 'Fast & Furious 3 - Tokyo Drift', 'Fast & Furious 4', 'Fast & Furious 5', 'Fast & Furious 6', 'Fast & Furious 7', 'Fast & Furious 8', 'Fast and Furious 9', 'Fast & Furious X|Fast X'],
  'Jurassic Park': ['Jurassic Park', 'Le monde perdu : Jurassic Park', 'Jurassic Park III', 'Jurassic World', 'Jurassic World: Fallen Kingdom', 'Jurassic World : Le Monde d\'après|Jurassic World Dominion', 'Jurassic World : Renaissance|Jurassic World Rebirth'],
  'The Dark Knight (Batman)': ['Batman Begins', 'The Dark Knight : Le Chevalier Noir|The Dark Knight', 'The Dark Knight Rises'],
  'Spider-Man': ['Spider-Man', 'Spider-Man 2', 'Spider-Man 3'],
  'The Amazing Spider-Man': ['The Amazing Spider-Man', 'The Amazing Spider-Man : Le Destin d\'un héros'],
  'X-Men': ['X-Men', 'X-Men 2', 'X-Men - L\'Affrontement Final', 'X-Men Origins - Wolverine', 'X-Men : Le Commencement', 'Wolverine : Le Combat de l\'immortel|The Wolverine', 'X-Men: Days of Future Past', 'X-Men: Apocalypse', 'Logan', 'X-Men: Dark Phoenix'],
  'Les 4 Fantastiques': ['Les 4 Fantastiques', 'Les 4 Fantastiques et le Surfer d\'argent'],
  'Captain America': ['Captain America : First Avenger', 'Captain America : Le Soldat de l\'hiver|Captain America: The Winter Soldier', 'Captain America: Civil War', 'Captain America: Brave New World'],
  'Men in Black': ['Men in Black', 'Men in Black II', 'Men in Black 3', 'Men in Black: International'],
  'Ocean\'s': ['Ocean\'s Eleven', 'Ocean\'s Twelve', 'Ocean\'s Thirteen', 'Ocean 8'],
  'Transformers': ['Transformers', 'Transformers 2 : La Revanche', 'Transformers 3', 'Transformers : L\'Âge de l\'extinction|Transformers: Age of Extinction', 'Transformers: The Last Knight', 'Bumblebee', 'Transformers: Rise of the Beasts'],
  'Le Transporteur': ['Le Transporteur', 'Le Transporteur 2', 'Transporteur 3', 'Le Transporteur : Héritage|The Transporter Refueled'],
  'Taxi': ['Taxi', 'Taxi 2', 'Taxi 3', 'Taxi 4', 'Taxi 5'],
  'Taken': ['Taken', 'Taken 2', 'Taken 3'],
  'Bad Boys': ['Bad Boys', 'Bad Boys 2', 'Bad Boys for Life', 'Bad Boys: Ride or Die'],
  'L\'Arme fatale': ['L\'arme fatale', 'L\'Arme Fatale 2', 'L\'Arme fatale 3|Lethal Weapon 3', 'L\'Arme fatale 4|Lethal Weapon 4'],
  'Speed': ['Speed', 'Speed 2|Speed 2: Cruise Control'],
  'Top Gun': ['Top Gun', 'Top Gun: Maverick'],
  'Gladiator': ['Gladiator', 'Gladiator II'],
  'Avatar': ['Avatar', 'Avatar : La Voie de l\'eau|Avatar: The Way of Water', 'Avatar : De feu et de cendres|Avatar: Fire and Ash'],
  'Dune': ['Dune', 'Dune 2', 'Dune : Troisième partie|Dune: Part Three'],
  'Tron': ['Tron', 'Tron : L\'Héritage', 'Tron: Ares'],
  'Hunger Games': ['Hunger Games', 'Hunger Games : L\'Embrasement|The Hunger Games: Catching Fire', 'Hunger Games : La Révolte, partie 1|The Hunger Games: Mockingjay - Part 1', 'Hunger Games : La Révolte, partie 2|The Hunger Games: Mockingjay - Part 2', 'The Hunger Games: The Ballad of Songbirds & Snakes', 'The Hunger Games: Sunrise on the Reaping'],
  'Divergente': ['Divergente', 'Divergente 2 - L\'Insurrection', 'Divergente 3'],
  'Twilight': ['Twilight 1 - Fascination', 'Twilight 2 - Tentation', 'Twilight 3 - Hésitation', 'Twilight 4 - Révélation 1', 'Twilight 5 - Révélation 2'],
  'Le Monde de Narnia': ['Le monde de Narnia - Ch1', 'Le monde de Narnia - Ch2', 'Le monde de Narnia - Ch3'],
  'Percy Jackson': ['Percy Jackson et le voleur de foudre', 'Percy Jackson et la mer des monstres'],
  'Benjamin Gates': ['Benjamin Gates et le trésor des Templiers', 'Benjamin Gates et le Livre des secrets|National Treasure: Book of Secrets'],
  'Sherlock Holmes': ['Sherlock Holmes', 'Sherlock Holmes : Jeu d\'ombres'],
  'Zorro': ['Le Masque de Zorro|The Mask of Zorro', 'La légende de Zorro'],
  'Tomb Raider (Lara Croft)': ['Lara Croft : Tomb Raider|Lara Croft: Tomb Raider', 'Lara Croft : Tomb Raider, le berceau de la vie'],
  'Largo Winch': ['Largo Winch', 'Largo Winch II', 'Largo Winch : Le Prix de l\'argent'],
  'Under Siege': ['Piège en haute mer', 'Piège à grande vitesse|Under Siege 2: Dark Territory'],
  'Le Fugitif': ['Le Fugitif|The Fugitive', 'U.S. Marshals'],
  'En territoire ennemi': ['En Territoire Ennemi', 'En territoire ennemi 2', 'En territoire ennemi 3|Behind Enemy Lines: Colombia', 'Behind Enemy Lines: SEAL Team 8|Seal Team Eight: Behind Enemy Lines'],
  'The Substitute': ['Le Substitut', 'Le Substitut 2 : La Vengeance', 'The Substitute 3', 'The Substitute 4'],
  'Goal': ['Goal', 'Goal II - La consécration', 'Goal! 3|Goal III: Taking on the World'],
  'Sexy Dance': ['Sexy Dance', 'Sexy Dance 2|Step Up 2: The Streets', 'Sexy Dance 3D|Step Up 3D', 'Sexy Dance 4|Step Up Revolution', 'Sexy Dance 5|Step Up All In'],
  'Grease': ['Grease', 'Grease 2'],
  'Le Diable s\'habille en Prada': ['Le Diable s\'habille en Prada', 'Le Diable s\'habille en Prada 2|The Devil Wears Prada 2'],
  'Princesse malgré elle': ['Princesse malgré elle', 'Un mariage de princesse|The Princess Diaries 2: Royal Engagement'],
  'Mamma Mia': ['Mamma Mia', 'Mamma Mia! Here We Go Again'],
  'Maman j\'ai raté l\'avion': ['Maman j\'ai raté l\'avion', 'Maman, j\'ai encore raté l\'avion|Home Alone 2: Lost in New York', 'Home Alone 3', 'Home Alone 4', 'Home Alone: The Holiday Heist', 'Home Sweet Home Alone'],
  'La Nuit au musée': ['La Nuit au musée|Night at the Museum', 'La Nuit au musée 2', 'La Nuit au musée : Le Secret des Pharaons|Night at the Museum: Secret of the Tomb'],
  'Gremlins': ['Gremlins', 'Gremlins 2|Gremlins 2: The New Batch'],
  'SOS Fantômes': ['SOS Fantômes', 'SOS Fantômes 2|Ghostbusters II', 'Ghostbusters 3', 'SOS Fantômes : La Menace de glace|Ghostbusters: Frozen Empire'],
  'Jumanji': ['Jumanji', 'Jumanji 2', 'Jumanji: Next Level|Jumanji: The Next Level', 'Jumanji: Open World'],
  'La Boum': ['La Boum', 'La Boum 2'],
  'Les Visiteurs': ['Les Visiteurs', 'Les Couloirs du temps : Les Visiteurs 2', 'Les Visiteurs : La Révolution'],
  'Le Gendarme': ['Le Gendarme de Saint-Tropez', 'Le Gendarme à New York', 'Le Gendarme se Marie', 'Le Gendarme en balade', 'Le Gendarme et les Extra-Terrestres', 'Le Gendarme et les Gendarmettes'],
  'Camping': ['Camping', 'Camping 2', 'Camping 3'],
  'Brice de Nice': ['Brice de Nice', 'Brice 3'],
  'Les Petits Mouchoirs': ['Les Petits Mouchoirs', 'Nous finirons ensemble'],
  'Qu\'est-ce qu\'on a fait au Bon Dieu': ['Qu\'Est Ce Qu\'on A Fait Au Bon Dieu', 'Qu\'est-ce qu\'on a encore fait au bon dieu ?', 'Qu\'est-ce qu\'on a tous fait au Bon Dieu ?'],
  'Destination finale': ['Destination finale 1', 'Destination finale 2', 'Destination finale 3', 'Destination finale 4|The Final Destination', 'Destination finale 5|Final Destination 5', 'Final Destination Bloodlines'],
  'L\'Histoire sans fin': ['L\'histoire sans fin', 'L\'histoire sans fin 2', 'L\'histoire sans fin 3'],
  'Babe': ['Babe', 'Babe, le cochon dans la ville|Babe: Pig in the City'],
  'Astérix (au cinéma, avec acteurs)': ['Astérix et Obélix contre César', 'Asterix et Obelix - Mission Cleopatre', 'Asterix aux Jeux Olympiques', 'Asterix et Obelix au service de sa majesté', 'Astérix et Obélix : L\'Empire du Milieu'],
  'Toy Story': ['Toy Story', 'Toy Story 2', 'Toy Story 3', 'Toy Story 4', 'Toy Story 5'],
  'Cars': ['Cars', 'Cars 2', 'Cars 3'],
  'Shrek': ['Shrek', 'Shrek 2', 'Shrek 3', 'Shrek 4 - Il Etait Une Fin'],
  'Le Chat potté': ['Le chat potté', 'Le Chat potté 2 : La Dernière Quête|Puss in Boots: The Last Wish'],
  'L\'Âge de glace': ['L\'âge de glace', 'L\'Âge de glace 2|Ice Age: The Meltdown', 'L\'Âge de glace 3|Ice Age: Dawn of the Dinosaurs', 'L\'Âge de glace 4 : La dérive des continents', 'L\'Âge de glace : Les Lois de l\'Univers|Ice Age: Collision Course'],
  'Dragons': ['Dragon', 'Dragon 2', 'Dragons 3 : Le Monde caché|How to Train Your Dragon: The Hidden World'],
  'Madagascar': ['Madagascar', 'Madagascar 2|Madagascar: Escape 2 Africa', 'Madagascar 3'],
  'Moi, moche et méchant': ['Moi moche et méchant', 'Moi, moche et méchant 2|Despicable Me 2', 'Moi, moche et méchant 3|Despicable Me 3', 'Moi, moche et méchant 4|Despicable Me 4'],
  'Les Minions': ['Les Minions', 'Les Minions 2|Minions: The Rise of Gru', 'Minions & Monsters'],
  'Hôtel Transylvanie': ['Hotel Transylvania', 'Hotel Transylvanie 2', 'Hôtel Transylvanie 3|Hotel Transylvania 3: Summer Vacation', 'Hotel Transylvania: Transformania'],
  'Baby Boss': ['Baby Boss', 'Baby boss 2'],
  'Alvin et les Chipmunks': ['Alvin et les chipmunks', 'Alvin et les chipmunks 2', 'Alvin et les chipmunks 3', 'Alvin et les chipmunks 4'],
  'Balto': ['Balto', 'Balto 2', 'Balto 3'],
  'Rio': ['Rio', 'Rio 2'],
  'Tous en scène': ['Tous en scène', 'Tous en scène 2'],
  'Tempête de boulettes géantes': ['Tempête de boulettes géantes', 'Tempête de boulettes géantes 2'],
  'Les Croods': ['Les Croods', 'Les Croods 2|The Croods: A New Age'],
  'Planes': ['Planes', 'Planes 2|Planes: Fire & Rescue'],
  'Les Indestructibles': ['Les indestructibles', 'Les Indestructibles 2'],
  'Le Monde de Nemo': ['Le monde de Nemo', 'Le Monde de Dory|Finding Dory'],
  'Monstres et Cie': ['Monstre and Cie', 'Monstre Academy'],
  'Vice-Versa': ['Vice Versa', 'Vice-Versa 2|Inside Out 2'],
  'La Reine des neiges': ['La Reine des neiges', 'La reine des neiges 2'],
  'Vaiana': ['Vaïana', 'Vaiana 2|Moana 2'],
  'Zootopie': ['Zootopie', 'Zootopie 2|Zootopia 2'],
  'Le Roi lion': ['Le Roi lion', 'Le Roi lion 2', 'Le Roi Lion 3'],
  'Mulan': ['Mulan', 'Mulan 2'],
  'La Petite Sirène': ['La Petite Sirène|The Little Mermaid', 'La Petite Sirene 2', 'La Petite Sirène 3|The Little Mermaid: Ariel\'s Beginning'],
  'Le Livre de la jungle': ['Le livre de la jungle', 'Le Livre de la jungle 2'],
  'Les 101 Dalmatiens': ['Les 101 dalmatiens', '101 Dalmatians II: Patch\'s London Adventure'],
  'Bernard et Bianca': ['Les aventures de Bernard et Bianca', 'Bernard et Bianca au pays des kangourous'],
  'La Fée Clochette': ['la fee clochette', 'La Fée Clochette et la Pierre de lune|Tinker Bell and the Lost Treasure', 'Clochette et l\'expédition féérique', 'La fée Clochette et le secret des fées', 'La fée clochette et les pirates', 'La fée Clochette et la créature légendaire'],
  'Nanny McPhee': ['Nanny McPhee', 'Nanny McPhee 2'],
  'Spy Kids': ['Spy kids', 'Spy kids 2', 'Spy Kids 3|Spy Kids 3-D: Game Over', 'Spy kids 4'],
  'Inspecteur Gadget': ['Inspecteur Gadget|Inspector Gadget', 'Inspecteur Gadget 2'],
  'Paddington': ['Paddington', 'Paddington 2', 'Paddington au Pérou|Paddington in Peru'],
  'Sonic': ['Sonic', 'Sonic 2|Sonic the Hedgehog 2', 'Sonic 3|Sonic the Hedgehog 3'],
  'Maléfique': ['Maléfique', 'Maléfique : Le Pouvoir du mal|Maleficent: Mistress of Evil'],
  'Alice (Tim Burton)': ['Alice au pays des merveilles', 'Alice de l\'autre côté du miroir|Alice Through the Looking Glass'],
  'Les Rebelles de la forêt': ['Les Rebelles de la forêt|Open Season', 'Les Rebelles de la forêt 2|Open Season 2', 'Les Rebelles de la forêt 3|Open Season 3', 'Rebelles de la forêt 4'],
  'Winx Club (films)': ['Winx Club le film le secret du royaume perdu', 'WINX CLUB l\'aventure magique', 'Winx Club : Le Mystère des abysses|Winx Club: The Mystery of the Abyss'],
  'Venom': ['Venom', 'Venom 2', 'Venom: The Last Dance'],
  'One Piece (films)': ['One Piece - Le Film', 'One Piece 2 - L\'aventure de l\'île de l\'horloge'],
};
// One Piece compte bien plus de films : total forcé
const SAGA_TOTALS = { 'One Piece (films)': 15 };

// Titres qui ressemblent à une saga mais n'en font pas partie
const HORS_SAGA = ['Éclipse Totale', 'Le livre de la jungle - le film', 'Dragon Noël', 'Ghost in the shell', 'Braquage a l\'anglaise', 'Braquage à l\'Italien'];

(() => {
  const index = new Map(); // titre -> film de saga // titre normalisé -> { saga, n, total }
  Object.entries(SAGAS).forEach(([saga, films]) => films.forEach((titres, i) => {
    titres.split('|').forEach(t => index.set(normalizeTitle(t), { saga, n: i + 1, total: SAGA_TOTALS[saga] || films.length }));
  }));
  const horsSaga = HORS_SAGA.map(normalizeTitle);
  const exclu = m => horsSaga.includes(normalizeTitle(m.name));
  const info = m => m.missing ? { saga: m.saga, n: m.n, total: m.total } : exclu(m) ? null : index.get(normalizeTitle(m.name)) || index.get(normalizeTitle(m.title_en)) || null;
  window.sagaInfo = info;

  // Fiches des films non possédés (data/manquants.json) : ids négatifs, jamais dans la grille ni les recherches
  window.MANQUANTS = [];
  const chargement = fetch('/data/manquants.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(data => {
    window.MANQUANTS = Object.entries(data).map(([cle, film], i) => {
      const [saga, n] = cle.split('|');
      return { ...film, id: -(i + 1), saga, n: Number(n), total: SAGA_TOTALS[saga] || (SAGAS[saga] || []).length, platforms: [], missing: true };
    });
  });
  const charger = loadAllMovies;
  loadAllMovies = () => Promise.all([charger(), chargement]).then(([films]) => films);

  const autoRelated = getRelatedMovies;
  getRelatedMovies = movie => {
    if (exclu(movie)) return [];
    const s = info(movie);
    if (!s) return autoRelated(movie).filter(m => !exclu(m) && !info(m));
    return ALL_MOVIES.filter(m => m.id !== movie.id && (info(m) || {}).saga === s.saga)
      .sort((a, b) => info(a).n - info(b).n);
  };

  const numero = (s, n) => `<span class="saga-num">${n}/${s.total}</span>`;

  const BANDEAU = '<b class="saga-banner">NON POSSÉDÉ</b>';

  const card = relatedMovieCardHtml;
  relatedMovieCardHtml = m => {
    const s = info(m);
    const html = card(m);
    if (!s) return html;
    const avecNumero = html.replace('<div class="related-card__poster">', `<div class="related-card__poster">${numero(s, s.n)}${m.missing ? BANDEAU : ''}`);
    return m.missing ? avecNumero.replace('class="related-card"', 'class="related-card saga-missing"') : avecNumero;
  };

  const carteManquante = (s, titre, n) => `
    <div class="saga-missing">
      <div class="related-card__poster">${numero(s, n)}${BANDEAU}</div>
      <p class="related-card__title">${escapeHtml(titre)}</p>
    </div>`;

  const duree = min => min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;

  const modal = movieModalHtml;
  movieModalHtml = m => {
    const s = info(m);
    let html = modal(m);
    if (!s) return html;

    const possedes = ALL_MOVIES.filter(x => (info(x) || {}).saga === s.saga);
    const numeros = new Set(possedes.map(x => info(x).n));
    const manquants = (SAGAS[s.saga] || [])
      .map((titres, i) => ({ titre: titres.split('|')[0], n: i + 1 }))
      .filter(f => !numeros.has(f.n) && !(m.missing && f.n === m.n));

    // Durée des films de la saga présents dans la collection (les doublons comptent une fois)
    const minutes = new Map(possedes.map(x => [info(x).n, minutesOf(x.length)]));
    const connues = [...minutes.values()].filter(Boolean);
    const total = connues.reduce((a, b) => a + b, 0);
    const texteDuree = connues.length < 2 ? ''
      : ` · ${duree(total)}${connues.length < s.total ? ` pour ${connues.length} films` : ' en tout'}`;

    const ligne = `<p class="modal__saga">Saga ${escapeHtml(s.saga)} · <strong>film ${s.n} sur ${s.total}</strong>${texteDuree}</p>`;
    const marque = m.missing ? '<p class="modal__missing">NON POSSÉDÉ</p>' : '';
    html = html.replace(/<h2 class="modal__title">[\s\S]*?<\/h2>/, titre => titre + marque + ligne);
    if (m.missing) html = html.replace('class="modal__poster', 'class="modal__poster modal__poster--missing');

    const cartes = [
      ...getRelatedMovies(m).map(x => ({ n: info(x).n, html: relatedMovieCardHtml(x) })),
      ...manquants.map(f => {
        const fiche = MANQUANTS.find(x => x.saga === s.saga && x.n === f.n);
        return { n: f.n, html: fiche ? relatedMovieCardHtml(fiche) : carteManquante(s, f.titre, f.n) };
      }),
    ].sort((a, b) => a.n - b.n);
    if (!cartes.length) return html;

    const bloc = `
      <div class="modal__related${m.missing ? ' show-missing' : ''}">
        <div class="saga-head">
          <p class="modal__section-title">Dans la même saga</p>
          ${manquants.length ? `<button type="button" class="btn saga-toggle" aria-expanded="${!!m.missing}">${m.missing ? 'Masquer' : 'Afficher'} les manquants (${manquants.length})</button>` : ''}
        </div>
        <div class="related-row">${cartes.map(c => c.html).join('')}</div>
      </div>`;
    const debutBloc = html.indexOf('<div class="modal__related">');
    return (debutBloc < 0 ? html : html.slice(0, debutBloc)) + bloc; // le bloc saga est le dernier de la fiche
  };

  document.addEventListener('click', e => {
    const bouton = e.target.closest('.saga-toggle');
    if (!bouton) return;
    const visible = bouton.closest('.modal__related').classList.toggle('show-missing');
    bouton.setAttribute('aria-expanded', visible);
    bouton.textContent = bouton.textContent.replace(visible ? 'Afficher' : 'Masquer', visible ? 'Masquer' : 'Afficher');
  });

  const style = document.createElement('style');
  style.textContent = `.modal__saga{margin:2px 0 10px;opacity:.85;font-size:14px}
.related-card__poster{position:relative}
.saga-num{position:absolute;top:4px;left:4px;z-index:1;padding:1px 6px;border-radius:8px;background:rgba(0,0,0,.8);color:#fff;font-size:12px;font-weight:700}
.saga-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px}
.saga-head .modal__section-title{margin:0}
.saga-toggle{font-size:12px;padding:6px 10px}
.saga-missing{display:none;flex:0 0 104px;width:104px}
.show-missing .saga-missing{display:block}
.saga-missing .related-card__poster{border:3px solid #e5484d;display:flex;align-items:center;justify-content:center}
.saga-missing .related-card__title{color:#ff6b6f;font-weight:700}
.saga-banner{position:absolute;left:0;right:0;bottom:0;z-index:1;padding:4px 0;background:#d92d33;color:#fff;font-size:11px;text-align:center}
.modal__missing{display:inline-block;margin:0 0 8px;padding:5px 12px;border-radius:8px;background:#d92d33;color:#fff;font-weight:700}
.modal__poster--missing{outline:4px solid #e5484d}`;
  document.head.appendChild(style);
})();
