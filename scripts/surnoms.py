#!/usr/bin/env python3
"""Ajoute des surnoms de recherche évidents, sans toucher au reste ni à ceux déjà saisis.
À lancer une fois : le relancer remettrait ceux que tu as supprimés."""
import json, os, re, unicodedata
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / "public/data/movies.json"
BOND = {646, 657, 658, 660, 667, 668, 681, 253, 682, 691, 698, 699, 700, 707, 708, 709, 710, 714, 36669, 36557, 10764, 37724}
RULES = [  # (motif sur le titre français simplifié, surnoms)
    (r"dark knight", ["batman"]),
    (r"spider man", ["spiderman", "marvel"]),
    (r"^x men|wolverine", ["xmen", "marvel"]),
    (r"captain america|^hulk$|daredevil|4 fantastiques|^venom|^marvel$", ["marvel"]),
    (r"^harry potter", ["hp"]),
    (r"seigneur des anneaux", ["lotr", "sda"]),
    (r"pirates des caraibes", ["jack sparrow"]),
    (r"dans la peau", ["jason bourne"]),
    (r"^dragon( 2)?$", ["comment dresser votre dragon", "krokmou"]),
    (r"^fast", ["fast furious"]),
    (r"^monstre and cie", ["monstres et compagnie"]),
]

def plain(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", t).strip()

movies = json.loads(PATH.read_text(encoding="utf-8"))
count = 0
for m in movies:
    new = [n for pattern, names in RULES if re.search(pattern, plain(m["name"])) for n in names]
    if m.get("tmdb_id") in BOND:
        new += ["james bond", "007"]
    old = m.get("nicknames", [])
    merged = list(dict.fromkeys(old + new))
    if merged != old:
        m["nicknames"] = merged
        count += 1
tmp = PATH.with_suffix(".tmp")
tmp.write_text(json.dumps(movies, ensure_ascii=False, indent=2), encoding="utf-8")
os.replace(tmp, PATH)
print(f"Surnoms ajoutés à {count} films.")
