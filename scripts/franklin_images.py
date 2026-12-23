#!/usr/bin/env python3
"""Retire l'affiche du long métrage des trois DVD de la série (une image ajoutée dans l'app est gardée)."""
import json, os
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / "public/data/movies.json"
NAMES = {"Super Franklin", "Franklin fait du vélo", "Franklin va à l'école"}
movies = json.loads(PATH.read_text(encoding="utf-8"))
todo = [m for m in movies if m["name"] in NAMES and m.get("image_url") == "/img/posters/Franklin.png"]
for m in todo:
    m["image_url"] = ""
if todo:
    tmp = PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(movies, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, PATH)
    print(f"Franklin : affiche retirée de {len(todo)} fiches.")
