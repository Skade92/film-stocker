#!/bin/bash
# Applique la mise à jour, crée le commit et reconstruit l'app. Le push reste à faire.
set -e
cd "$(dirname "$0")"
# Allure des boîtiers DVD : seulement la première fois
grep -q '"dvd_look"' public/data/movies.json || python3 scripts/boitiers.py
# Deuxième série de boîtiers : ne remplit que les fiches sans description
python3 scripts/boitiers2.py
# Emplacement des DVD sur l'étagère : ne remplit que les fiches sans emplacement
python3 scripts/emplacements.py
# Année de sortie, demandée à TMDB pour les fiches qui ne l'ont pas
python3 scripts/annees.py
# Affiches douteuses vérifiées avec les photos des DVD
python3 scripts/affiches.py
# Une fiche par DVD Franklin
python3 scripts/franklin.py
python3 scripts/franklin_images.py
# Surnoms de départ : seulement la première fois, pour ne pas remettre ceux que tu as supprimés
grep -q '"nicknames"' public/data/movies.json || python3 scripts/surnoms.py
FILES=(README.md maj.sh public/index.html public/css/style.css public/js/movies.js public/data/movies.json netlify/functions/tmdb.mjs netlify/functions/commentaires.mjs public/js/comments.js package.json netlify/functions/admin.mjs netlify/shared/guard.mjs netlify/functions/profils.mjs public/js/profiles.js scripts/surnoms.py scripts/boitiers.py scripts/boitiers2.py scripts/emplacements.py scripts/annees.py scripts/affiches.py scripts/franklin.py scripts/franklin_images.py public/js/emplacements.js netlify/functions/emplacements.mjs public/img/posters public/sw.js app/app.py app/add.js app/installer.command app/.gitignore)
git add -- "${FILES[@]}"
git diff --cached --quiet -- "${FILES[@]}" || git commit -m "Mise à jour CinéClub" -- "${FILES[@]}"
# L'app a besoin de l'adresse du site pour lire et écrire les commentaires
if ! grep -q '"site"' ~/.cineclub.json 2>/dev/null; then
  read -r -p "Adresse de ton site (ex. https://monsite.netlify.app) : " SITE
  python3 - "$SITE" <<'PY'
import json, sys
from pathlib import Path
p = Path.home() / ".cineclub.json"
c = json.loads(p.read_text()) if p.exists() else {}
url = sys.argv[1].strip().rstrip("/")
if url:
    c["site"] = url if url.startswith("http") else "https://" + url
    p.write_text(json.dumps(c))
    p.chmod(0o600)
PY
fi
bash app/installer.command
echo "Mise à jour prête : il ne reste qu'à faire Push."
