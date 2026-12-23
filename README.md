# CinéClub

Un petit site pour parcourir une collection de films, séries et dessins animés (DVD + disque dur) :
environ 690 titres avec affiche, durée, genres, résumé, bande-annonce et distribution.

> **À tenir à jour :** à chaque changement du projet (fonctionnalité ajoutée, modifiée ou retirée,
> fichier créé, déplacé ou supprimé), mettre ce README à jour dans la même mise à jour.
> Cela vaut aussi pour un assistant IA à qui on confie le projet.

Le site est fait de HTML, CSS et JavaScript, sans étape de build. Les fiches des films sont dans
`public/data/movies.json`. Les comptes, les commentaires et les filmographies passent par des fonctions
Netlify (dossier `netlify/`). Le site est publié sur Netlify à chaque envoi sur GitHub.
Il existe aussi en app Mac, qui ajoute la gestion de la collection (voir « L'app Mac »).

## Gros travaux (assistant IA)

Une demande longue (beaucoup de fiches ou d'affiches à vérifier, grosse refonte) risque d'épuiser les tokens
avant la fin. Dans ce cas, l'assistant :

1. découpe le travail en **5 parts** ;
2. à la fin de **chaque cinquième**, livre un rendu utilisable tout seul (zip `cineclub-maj-N.zip`, voir
   « Appliquer une mise à jour ») ;
3. joint à chaque rendu un **prompt prêt à copier pour un autre Claude** : ce qui est fait, ce qui reste
   (liste complète), la méthode et les cas à demander à la famille.

Les rendus sont cumulatifs : appliquer seulement le dernier suffit. Le prompt de relais est livré à part
(`PROMPT-SUITE.md`).

## Ce que fait le site

- **Recherche** par titre français **ou anglais** (« frozen » trouve *La Reine des neiges*).
  Les accents, apostrophes et tirets sont tolérés (« spider man » trouve *Spider-Man*).
- **Filtres** : type (Film, Dessin Animé, Série, Spectacle), genre, plateforme (DVD, disque dur,
  YouTube, Prime Video) et durée maximum. Le menu des genres regroupe les genres détaillés en
  8 catégories : Action, Aventure, Science-Fiction, Humour, Enfantin, Amour, Thriller, Drame.
- **🎲 Surprends-moi** : une fenêtre où l'on coche des filtres, puis un film au hasard s'ouvre.
- **Fiche d'un film** : affiche, titre anglais, allure du boîtier DVD, durée, genres, plateformes, résumé,
  bande-annonce lue directement dans la fiche (bouton « Retour à la fiche »), distribution, et films
  « dans la même saga ».
  Les flèches ← → du clavier passent au film précédent / suivant, `Échap` ferme la fiche.
- **Pages acteur** : un clic sur un acteur de la distribution affiche ses autres films de la collection.
  Le bouton « Ses plus gros films » liste jusqu'à 40 de ses films (les plus notés sur TMDB),
  avec « NON POSSÉDÉ » sur ceux qui manquent ; chaque carte ouvre sa fiche.
- **Durée maximum** (curseur), **tri** par nom, **Réinitialiser les filtres**. La recherche et les filtres
  restent dans l'adresse de la page (rechargement, partage).
- **Sur téléphone** : glisser à gauche ou à droite change de fiche ; le site peut s'ajouter à l'écran d'accueil.
- **Réseau faible** : en ligne, les affiches sont réduites à la taille de l'écran par Netlify Image CDN (les
  fichiers d'origine ne changent pas). Le site, la liste des films et les affiches déjà vues restent sur
  l'appareil et s'affichent même sans réseau.
- **Sagas** : numéro du film (« film 3 sur 8 »), durée totale, et bouton « Afficher les manquants »
  qui montre les films non possédés.
- **Comptes, commentaires** : voir les sections plus bas.

Dans les fenêtres « Ajouter » et « Modifier » de l'app, le bouton d'enregistrement reste toujours visible en bas,
« Où est le film ? » est en haut et l'affiche se change dans un volet repliable.

En bas de « Modifier », deux boutons (app seulement) :

- **🔁 C’est un autre film** : comme dans le Ménage, on cherche le bon film, puis « C'est bien ce film » et on garde ou
  remplace l'image et le synopsis. Les changements tapés dans la fenêtre et non enregistrés sont abandonnés.
- **🗑 Supprimer le film** : retire la fiche après confirmation. Avant le Push, « Restaurer » (dans l'aperçu du Push)
  la fait revenir si elle était déjà en ligne ; l'affiche n'est effacée qu'au Push. Un film ajouté mais jamais envoyé
  est supprimé pour de bon.

## Idées écartées (à ne pas proposer ni ajouter)

- Âge conseillé sur les fiches.
- Langues et sous-titres des DVD.
- Page des sagas : « Afficher les manquants » le fait déjà.
- Récemment ajoutés (tri ou rangée « Nouveautés »).
- « Prêté à… » (suivi des DVD prêtés).
- « Déjà vu » et filtre « pas encore vu ».
- « Soirée ciné » (proposition d'un film selon les personnes présentes).
- Emplacement du DVD : les DVD changent tout le temps de place.

## Surnoms

La recherche trouve aussi les films par leurs surnoms (« batman » → *The Dark Knight*). Ils sont communs à
tout le monde, ne s'affichent pas sur le site et se gèrent **seulement dans l'app Mac** : fiche →
« ✎ Modifier » (ou à l'ajout d'un film). Ils sont enregistrés dans `movies.json` (champ `nicknames`) et
sont en ligne après un Push. Pour un film de saga, l'ajout **et** la suppression d'un surnom proposent de
faire pareil sur les autres films de la saga, au choix.

## L'app Mac

Elle affiche le site depuis le dossier `film-stocker` du Mac, avec en plus :

- **+ Ajouter un film** : recherche sur TMDB, avec des propositions pendant la frappe ; titre anglais, durée, type, catégories, synopsis, cast,
  affiche et bande-annonce sont remplis tout seuls. On corrige si besoin, on coche où est le film, puis on ajoute.
  Si le film est déjà là, seule la nouvelle plateforme est ajoutée.
- **✎ Modifier** (sur une fiche) : titre, durée, type, catégories, bande-annonce, synopsis, plateformes, surnoms communs, allure du boîtier.
  L'affiche se change aussi là : une affiche TMDB ou une image JPG/PNG du Mac (5 Mo maximum).
  Le nom de l'image proposé est celui du film ; on peut le changer avant de l'ajouter, ou renommer l'image
  actuelle. Les accents et espaces deviennent `_`. L'ancienne image est supprimée au Push.
- **Push** : montre d'abord les films ajoutés, modifiés ou supprimés (avec ce qui manque sur les fiches),
  permet de les voir et d'en chercher un (titre français ou anglais, surnom), puis envoie sur GitHub après confirmation. Avant l'envoi, « ⇆ Voir avant / après »
  compare une fiche avec la version en ligne, et « Revenir comme avant », « Annuler l'ajout » ou
  « Restaurer » défont le changement.
- **Confirmations** : l'app demande « Annuler / Oui » avant d'ajouter, modifier, revenir en arrière, et pour
  les actions du Ménage et de l'Admin. La liste se met à jour sans recharger la page.
- **🧹 Ménage** (app seulement) : affiches douteuses (image différente de celles de TMDB, ou deux fiches sur le
  même film TMDB), fiches sans bande-annonce et DVD sans description de boîtier, avec correction sur place.
  Avec « 🔁 C’est un autre film », une fenêtre demande, après « C’est bien ce film », s’il faut garder ou
  remplacer l’image et le synopsis (« Garder » est coché d’office). Le cast, la durée, les catégories et la
  bande-annonce sont remplacés ; le titre, les plateformes, les surnoms et le boîtier ne changent pas.
  Cliquer sur une affiche ou un titre ouvre la fiche ; « ← Retour au ménage » ramène à la liste.
  « 🚫 Ne plus afficher » retire un film des listes « bande-annonce » ou « boîtier » (par exemple s'il n'a
  aucune bande-annonce) ; « Réafficher les films masqués » les fait revenir. « 📋 Copier les titres » copie les noms des films de la liste affichée, un par ligne. Pour les films sans bande-annonce, « 🔎 Proposer une vidéo » cherche sur YouTube (avec `fix_trailers.py`) et
  on valide. La catégorie « Bandes-annonces cassées » les vérifie (avec `check_trailers.py`). Ce qui a déjà été vérifié est gardé dans `~/.cineclub-menage.json`.
- **🛠 Admin** : voir « Panneau admin ».

Les ajouts et modifications écrivent dans `public/data/movies.json` et `public/img/posters/` : ils ne sont
en ligne qu'après un **Push**. La clé TMDB, l'adresse du site et le compte choisi sont gardés dans
`~/.cineclub.json`, hors du dépôt. Pour (re)construire l'app : `bash app/installer.command`
(elle arrive dans `~/Applications`). Le code de `app/` est sauvegardé dans Git (`maj.sh` l'ajoute au commit) ; `.venv`, `build` et `dist` en sont
exclus, et la clé reste dans `~/.cineclub.json`. Le bouton **Push** de l'app n'envoie que les films et les affiches.
L'app installée lit `app/app.py` et `app/add.js` dans ce dossier : la rouvrir suffit à prendre leurs changements.

## Structure du projet

```
film-stocker/
  public/                      → le site (c'est ce dossier qui est publié)
    index.html                 → la page, les filtres et « Surprends-moi »
    css/style.css              → le style
    js/movies.js               → chargement, recherche, filtres, fiche, acteurs
    js/sagas.js                → liste des sagas, numéros, films manquants
    js/comments.js             → commentaires et correcteur d'orthographe
    js/profiles.js             → comptes : épingles, étoiles, notes, réglages
    js/nav.js                  → la barre du haut
    data/movies.json           → LES DONNÉES : un objet par film possédé
    data/manquants.json        → fiches des films de saga non possédés (clé « Saga|numéro »)
    img/posters/, img/icons/   → affiches et icônes
    sw.js                      → garde le site et les affiches sur l'appareil
    manifest.webmanifest       → icône et nom sur l'écran d'accueil du téléphone
  netlify/
    functions/profils.mjs      → comptes
    functions/commentaires.mjs → commentaires
    functions/admin.mjs        → panneau admin
    functions/tmdb.mjs         → filmographies et fiches non possédées
    shared/guard.mjs           → IP bannies et journal d'activité
  app/                         → l'app Mac (pas publiée sur le site)
    app.py                     → petit serveur local, TMDB, écriture de movies.json, Push
    add.js                     → boutons et fenêtres propres à l'app
    installer.command          → construit CineClub.app
  scripts/                     → complètent movies.json (voir plus bas)
                                (affiches.py : affiches douteuses)
                                (boitiers.py : descriptions des boîtiers, posées une fois par maj.sh)
  check_trailers.py, fix_trailers.py, fix_posters.py → outils bandes-annonces et affiches
  maj.sh                       → applique une mise à jour livrée en zip
  netlify.toml, package.json   → réglages de publication
```

## Les données : `public/data/movies.json`

Une liste d'objets, un par film. Exemple :

```json
{
  "name": "Les Indestructibles",
  "length": "1h55min",
  "type": "Dessin Animé",
  "genre": "Animation / Famille / Action",
  "platforms": ["DVD", "disque dur"],
  "id": 690,
  "image_url": "/img/posters/Les indestructibles.png",
  "trailer_url": "https://www.youtube.com/watch?v=XXXXXXXXXXX",
  "intrigue": "Un court résumé en français.",
  "tmdb_id": 9806,
  "tmdb_media": "movie",
  "cast": [{ "a": "Nom de l'acteur", "c": "Personnage", "p": "/photo.jpg" }],
  "title_en": "The Incredibles"
}
```

| Champ | Rôle |
|---|---|
| `name` | Titre affiché (en français) |
| `length` | Durée, au format `1h42min` (sert au filtre de durée) |
| `type` | `Film`, `Dessin Animé`, `Série` ou `Spectacle` |
| `genre` | Genres séparés par ` / ` (regroupés automatiquement en 8 catégories dans le menu) |
| `platforms` | Liste parmi `DVD`, `disque dur`, `YouTube`, `Prime video` |
| `id` | Numéro unique du film (le plus grand existant + 1 pour un nouveau film) |
| `image_url` | Chemin de l'affiche, par exemple `/img/posters/Nom du film.png` |
| `trailer_url` | Lien YouTube de la bande-annonce (sans lien, le bouton n'apparaît pas) |
| `intrigue` | Résumé |
| `tmdb_id`, `tmdb_media` | Identifiant du film sur TMDB (`movie` ou `tv`), utilisé par les scripts |
| `cast` | Distribution : `a` = acteur, `c` = personnage, `p` = photo |
| `dvd_look` | Allure du boîtier DVD, affichée au-dessus de la durée (facultatif, à laisser vide si inconnue) |
| `nicknames` | Surnoms pour la recherche, jamais affichés (facultatif) |
| `title_en`, `title_orig` | Titre anglais et titre d'origine (si différent), pour la recherche |

Les films sont regroupés en « sagas » d'après leur nom (par exemple *Harry Potter 1*, *Harry Potter 2*…),
pour la rubrique « Dans la même saga ».

## Ajouter un film à la main

Le plus simple est le bouton « + » de l'app. Sinon :

1. Ajoute l'affiche dans `public/img/posters/` (par exemple `Nom du film.png`).
2. Ajoute un objet dans `public/data/movies.json` avec au minimum `name`, `length`, `type`, `genre`,
   `platforms`, un `id` neuf et `image_url`. Attention à la virgule entre deux films, et pas de
   virgule après le dernier.
3. Vérifie que le fichier est valide : `python3 -m json.tool public/data/movies.json > /dev/null && echo OK`
4. Pour compléter le reste automatiquement (bande-annonce, distribution, titre anglais), lance les
   scripts de la section suivante, toujours depuis la racine `film-stocker/`.

## Les scripts

Les scripts Node (version 18 ou plus) utilisent une clé gratuite de [TMDB](https://www.themoviedb.org/settings/api).
Le plus simple est le **jeton d'accès en lecture** (la longue chaîne), accepté par tous les scripts :

```bash
cd film-stocker
TMDB_API_KEY=ton_jeton node scripts/NOM_DU_SCRIPT.mjs
```

| Script | Ce qu'il fait |
|---|---|
| `scripts/fetch-tmdb.mjs` | Pour les films sans `image_url`, cherche l'affiche et la bande-annonce sur TMDB |
| `scripts/fetch-cast.mjs` | Ajoute la distribution (8 acteurs maximum) aux films qui n'en ont pas ; les cas douteux vont dans `scripts/cast-a-verifier.json` |
| `scripts/fix-cast.mjs` | Complète ou corrige les distributions ; ce qui reste à faire à la main va dans `scripts/cast-restants.json` |
| `scripts/verify-tmdb-ids.mjs` | **À lancer en premier.** Vérifie que chaque `tmdb_id` est bien le bon film (titre français + durée), corrige ce qui est sûr et liste le reste dans `scripts/titres-a-verifier.json` (avec les candidats). `--simulation` n'écrit rien, `--force` revérifie tout. Les films validés reçoivent `"tmdb_verifie": true` |
| `scripts/fetch-english-titles.mjs` | Ajoute `title_en` / `title_orig` pour la recherche en anglais ; ignore les films déjà faits (`--force` pour tout refaire) ; refuse les films dont l'id ne colle pas ; les films sans `tmdb_id` vont dans `scripts/titres-a-verifier.json` |

`scripts/tmdb-check.mjs` contient les fonctions communes à ces scripts, et `scripts/surnoms.py` a posé les
surnoms communs de départ (à ne pas relancer : il remettrait ceux supprimés).

`scripts/boitiers.py` a rempli `dvd_look` d'après les photos de l'étagère ; les corrections se font dans l'app.
`scripts/emplacements.py` pose l'emplacement des DVD (`emplacement`, ex. `2-haut`) ; les visiteurs peuvent
le signaler ou le corriger sur chaque fiche (enregistré en ligne, prioritaire sur `movies.json`).
`scripts/annees.py` ajoute l'année de sortie (`annee`) avec la clé TMDB de l'app.
`scripts/affiches.py` corrige les affiches douteuses vérifiées avec les photos des DVD (mauvais film TMDB ou
mauvaise image), avec la clé TMDB de l'app ; `maj.sh` le lance, et une fiche modifiée depuis dans l'app n'est pas retouchée.
`scripts/boitiers2.py` en ajoute une deuxième série, sans toucher aux fiches déjà remplies ou vidées.

Les scripts Python (sans clé, depuis `film-stocker/`) :

| Script | Ce qu'il fait |
|---|---|
| `python3 check_trailers.py` | Liste les bandes-annonces payantes ou illisibles dans `trailers_a_changer.txt` |
| `python3 fix_trailers.py` | Les remplace (résultat dans `trailers_remplaces.txt`, sauvegarde dans `movies_sauvegarde.json`) |
| `python3 fix_posters.py` | Renomme les affiches dont le nom ne correspond pas à `movies.json` (voir « Bon à savoir ») |

Chaque script qui modifie `movies.json` en fait d'abord une sauvegarde `.bak`.

## Pour qui

CinéClub est **seulement pour ma famille et moi, quand on est dans la même maison** (la maison à la campagne).
Il n'est pas destiné aux amis ni à des personnes extérieures : ne partagez pas le lien.

## Panneau admin (app Mac uniquement)

Bouton « 🛠 Admin » : activité récente (commentaires, épingles, notes), tri par type et par personne, suppression d'un
commentaire ou de tous ceux d'une IP, bannissement et débannissement, fermeture des nouveaux commentaires,
surnoms pour les IP (onglet « IP et bannis ») et « Historique » : annuler une suppression ou un bannissement, ou l'effacer
définitivement.
Bannir une IP bloque tous les appareils de la même connexion, et la personne peut revenir en changeant de réseau.
Les adresses IP des auteurs sont enregistrées et visibles seulement dans ce panneau.

## Comptes

Bouton « 👤 Compte » en bas à gauche, avec deux onglets (« Qui es-tu ? » et « Listes de la famille ») : Clovis, Thais, Arthus, Isaure, Alix, Julie, Jean-Philippe, sans mot de passe.
Le choix est retenu sur l'appareil. Avec un compte : épingler (« À voir »), noter sur 5, écrire des notes perso et signer
les commentaires (sans compte : « Anonyme »). On peut voir les épingles et les étoiles des autres ; les notes perso
seulement si la personne l'autorise. « ⚙️ Réglages » : nom affiché, photo de profil, et qui peut voir tes étoiles, tes épingles et tes notes perso
(enregistré dans le compte). Sans mot de passe, n'importe qui peut choisir n'importe quel compte : ce n'est pas
un vrai secret. Données sur Netlify (`netlify/functions/profils.mjs`) ; la liste des prénoms est dans ce fichier
et dans `public/js/profiles.js`.

## Crédits Netlify

Chaque mise en ligne (Push) coûte des crédits : grouper les changements en un seul Push. Les comptes, les
commentaires et le panneau Admin ne demandent aucun Push et consomment très peu.

## Commentaires

Chaque fiche a une zone « Commentaires » (avis, qualité du DVD, langue…). Toute personne ayant le lien peut lire et écrire,
et le commentaire apparaît tout de suite, sans Push. Ils sont stockés sur Netlify (Netlify Blobs, via
`netlify/functions/commentaires.mjs`), pas dans le dépôt. Seule l'app Mac peut les supprimer (bouton ✕) : elle doit
avoir la même clé TMDB que `TMDB_API_KEY` sur Netlify. L'adresse du site est dans `~/.cineclub.json` (`"site"`).
« Corriger l'orthographe » envoie le texte au service gratuit LanguageTool.

## Filmographies (réglage à faire une seule fois)

Sur le site en ligne, les filmographies passent par `netlify/functions/tmdb.mjs`, qui a besoin de la clé TMDB :
Netlify → le site → *Site configuration* → *Environment variables* → ajouter `TMDB_API_KEY`
(la même clé ou le même jeton que pour les scripts), puis relancer un déploiement.
La clé ne doit jamais être écrite dans un fichier du dépôt. Dans l'app Mac, la clé déjà enregistrée sert directement.
Le petit serveur `python3 -m http.server` n'exécute pas cette fonction.

## Appliquer une mise à jour

Chaque mise à jour est livrée avec un zip (`cineclub-maj-N.zip`, dans Téléchargements, où `N` augmente à chaque livraison) et cette commande.
Ferme l'app CinéClub avant de la lancer (la dernière livrée est la `28`) :

```bash
cd ~/Desktop/Perso/film-stocker && unzip -o ~/Downloads/cineclub-maj-N.zip && bash maj.sh
```

`maj.sh` applique les changements de données sans écraser `movies.json`, crée le commit (affiches de
`public/img/posters/` comprises) et reconstruit l'app.
Il ne reste qu'à faire **Push**.

## Voir le site en local avant de publier

Le site charge `movies.json` avec `fetch`, ce qui ne marche pas en ouvrant `index.html` d'un double-clic.
Il faut un petit serveur local :

```bash
cd film-stocker/public
python3 -m http.server 8001
```

Puis ouvre http://localhost:8001 (`Cmd+Shift+R` pour forcer le rechargement). `Ctrl+C` arrête le serveur.

## Publier

Le site est relié à un dépôt GitHub, et Netlify republie tout seul à chaque envoi sur la branche `main`
(`netlify.toml` indique de publier le dossier `public/`, sans étape de build ; seule la variable `TMDB_API_KEY`
est à régler sur Netlify).

```bash
cd film-stocker
git status
git add public/data/movies.json public/js/movies.js   # les fichiers modifiés, par leur nom
git commit -m "Description du changement"
git pull --no-rebase --no-edit
git push
```

Si le dépôt appartient à un autre compte GitHub que celui enregistré sur le Mac, indique le bon compte
dans l'adresse : `git remote set-url origin https://NOM_DU_COMPTE@github.com/NOM_DU_COMPTE/film-stocker.git`.

## Bon à savoir

- **Cache des visiteurs** : `index.html` charge les fichiers avec un numéro (`movies.js?v=12`…). Quand tu
  modifies `style.css` ou un fichier de `js/`, augmente son numéro dans `index.html`.
- **Noms d'affiches** : Netlify distingue les majuscules, pas ton Mac. Le nom du fichier dans
  `public/img/posters/` doit être exactement celui écrit dans `image_url` (majuscules et accents compris),
  et ne doit pas contenir de `%20`. En cas de doute : `python3 fix_posters.py`.
- **Sauvegardes publiées** : les fichiers `.bak` de `public/data/` sont publiés avec le site, et
  alourdissent le dépôt. Une fois le résultat d'un script vérifié, supprime-les.
- **JSON** : une virgule en trop ou oubliée dans `movies.json` empêche tout le catalogue de s'afficher.
  Vérifie toujours avec `python3 -m json.tool` avant d'envoyer.
