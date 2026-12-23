#!/bin/bash
# Applique la mise à jour, crée le commit et reconstruit l'app. Le push reste à faire.
set -e
cd "$(dirname "$0")"
# Surnoms de départ : seulement la première fois, pour ne pas remettre ceux que tu as supprimés
grep -q '"nicknames"' public/data/movies.json || python3 scripts/surnoms.py
FILES=(README.md maj.sh public/index.html public/css/style.css public/js/movies.js public/data/movies.json netlify/functions/tmdb.mjs scripts/surnoms.py)
git add -- "${FILES[@]}"
git diff --cached --quiet -- "${FILES[@]}" || git commit -m "Filmographies et surnoms de recherche" -- "${FILES[@]}"
bash app/installer.command
echo "Mise à jour prête : il ne reste qu'à faire Push."
