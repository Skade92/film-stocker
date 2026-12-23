#!/usr/bin/env python3
"""Remplace la fiche unique « Franklin » par une fiche pour chacun des quatre DVD de l'étagère.
Ne fait rien si la fiche « Franklin » n'existe plus."""
import json, os
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / "public/data/movies.json"
movies = json.loads(PATH.read_text(encoding="utf-8"))
old = next((m for m in movies if m["name"] == "Franklin" and "DVD" in m.get("platforms", [])), None)
if old:
    others = [p for p in old["platforms"] if p != "DVD"]
    base = {"type": "Dessin Animé", "genre": old.get("genre", ""), "image_url": old.get("image_url", "")}
    last = max(m.get("id", 0) for m in movies)
    # les trois DVD de la série de 1997
    for i, (name, place, look) in enumerate((
        ("Super Franklin", "2-haut", "Tranche bleue, titre sur étiquette blanche"),
        ("Franklin fait du vélo", "3-haut", "Tranche verte, titre sur étiquette blanche"),
        ("Franklin va à l'école", "1-milieu", "Tranche orange, titre sur étiquette blanche"),
    ), 1):
        movies.append({"name": name, "length": "", **base, "platforms": ["DVD"], "id": last + i, "trailer_url": "",
                       "intrigue": "DVD d'épisodes de la série Franklin (1997).", "annee": "1997",
                       "nicknames": ["Franklin"], "emplacement": place, "dvd_look": look})
    # la fiche existante devient le long métrage de 2006
    old.update(name="Franklin et le Trésor du Lac", annee="2006", emplacement="3-haut",
               dvd_look="Tranche verte, titre sur étiquette blanche", platforms=["DVD"] + others)
    tmp = PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(movies, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, PATH)
    print("Franklin : 4 fiches.")
