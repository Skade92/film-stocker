#!/usr/bin/env python3
"""Répare les noms de fichiers d'affiches pour que toutes les images s'affichent.

À lancer depuis le dossier film-stocker :   python3 fix_posters.py

Ce que ça corrige (en renommant les fichiers, movies.json n'est PAS modifié) :
  1. Fichiers dont le nom contient littéralement "%20", "%27"... (ex: "1001%20Pattes.png")
     -> renommés en "1001 Pattes.png".
  2. Fichiers dont seules les majuscules diffèrent du nom dans movies.json
     (ex: "Arrete_moi_si_tu_Peux.png" au lieu de "Arrete_moi_si_tu_peux.png") :
     invisible sur Mac, mais cassé sur Netlify (Linux).
  3. Fichiers avec accents stockés sous une autre forme Unicode (é = e + accent)
     -> remis en forme standard.
"""
import json
import os
import sys
import unicodedata
import urllib.parse as up

POSTERS = os.path.join('public', 'img', 'posters')
MOVIES = os.path.join('public', 'data', 'movies.json')

if not (os.path.isdir(POSTERS) and os.path.isfile(MOVIES)):
    sys.exit("Lance ce script depuis le dossier film-stocker (celui qui contient 'public').")

nfc = lambda s: unicodedata.normalize('NFC', s)
nfd = lambda s: unicodedata.normalize('NFD', s)


def rename(src, dst):
    """Renomme via un nom temporaire (nécessaire sur Mac pour les changements de casse/Unicode)."""
    tmp = os.path.join(POSTERS, '.tmp_rename_' + str(abs(hash(dst))))
    os.rename(os.path.join(POSTERS, src), tmp)
    os.rename(tmp, os.path.join(POSTERS, dst))
    print(f'  {src}\n    -> {dst}')


changed = 0

# 1) noms avec des %XX littéraux
for f in sorted(os.listdir(POSTERS)):
    if '%' in f:
        target = nfc(up.unquote(f))
        if target != f and not os.path.exists(os.path.join(POSTERS, target)):
            rename(f, target)
            changed += 1
        elif target != f:
            print(f'  ATTENTION : {target} existe déjà, {f} laissé tel quel')

# 2 + 3) noms attendus par movies.json : casse ou forme Unicode différente
with open(MOVIES, encoding='utf-8') as fh:
    movies = json.load(fh)

files = os.listdir(POSTERS)
exact = set(files)
by_fold = {}
for f in files:
    by_fold.setdefault(nfc(f).casefold(), []).append(f)

for m in movies:
    url = m.get('image_url') or ''
    if '/img/posters/' not in url:
        continue
    want = up.unquote(url.split('/img/posters/', 1)[1])
    if want in exact:
        continue
    candidates = [c for c in by_fold.get(nfc(want).casefold(), []) if c != want]
    if len(candidates) == 1:
        rename(candidates[0], nfc(want))
        exact.discard(candidates[0])
        exact.add(nfc(want))
        changed += 1

print(f'\n{changed} fichier(s) renommé(s).')

# Contrôle final : combien d'affiches manquent encore ?
files = set(os.listdir(POSTERS))
missing = []
for m in movies:
    url = m.get('image_url') or ''
    if '/img/posters/' in url:
        want = up.unquote(url.split('/img/posters/', 1)[1])
        if want not in files and nfd(want) not in files:
            missing.append((m['name'], want))
if missing:
    print(f'\nIl reste {len(missing)} affiche(s) introuvable(s) :')
    for name, want in missing:
        print(f'  - {name}  ({want})')
else:
    print('Toutes les affiches référencées dans movies.json existent.')
