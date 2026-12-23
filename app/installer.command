#!/bin/bash
# Fabrique CineClub.app et la place dans le dossier Applications de ta session
set -e
cd "$(dirname "$0")"
python3 -m venv .venv
.venv/bin/pip install --quiet pywebview pyinstaller certifi
ICON=()
[ -f skade.icns ] && ICON=(--icon skade.icns)
.venv/bin/pyinstaller --noconfirm --windowed --name CineClub --add-data "add.js:." --hidden-import certifi "${ICON[@]}" app.py
mkdir -p "$HOME/Applications"
rm -rf "$HOME/Applications/CineClub.app"
cp -R dist/CineClub.app "$HOME/Applications/"
echo "Terminé : CineClub est dans $HOME/Applications"
open "$HOME/Applications"
