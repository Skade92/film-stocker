#!/usr/bin/env python3
"""Ajoute l'année de sortie (champ annee) aux fiches qui ont un identifiant TMDB.
Utilise la clé TMDB de l'app ; ne demande que les années manquantes."""
import json, os, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / "public/data/movies.json"
config = Path.home() / ".cineclub.json"
key = json.loads(config.read_text()).get("key", "") if config.exists() else ""

def year(m):
    media = "tv" if m.get("tmdb_media") == "tv" else "movie"
    url = f"https://api.themoviedb.org/3/{media}/{int(m['tmdb_id'])}"
    # curl lit ses réglages sur l'entrée : la clé n'apparaît pas dans la liste des processus
    if len(key) > 40:
        conf = f'url = "{url}"\nheader = "Authorization: Bearer {key}"\n'
    else:
        conf = f'url = "{url}?api_key={key}"\n'
    try:
        out = subprocess.run(["curl", "-sSf", "--retry", "1", "--connect-timeout", "5", "--max-time", "10", "-K", "-"],
                             input=conf, capture_output=True, text=True, check=True).stdout
        d = json.loads(out)
        return (d.get("release_date") or d.get("first_air_date") or "")[:4], ""
    except subprocess.CalledProcessError as e:
        return "", e.stderr.strip()
    except (ValueError, OSError) as e:
        return "", str(e)

def save():
    tmp = PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(movies, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, PATH)

movies = json.loads(PATH.read_text(encoding="utf-8"))
todo = [m for m in movies if m.get("tmdb_id") and not m.get("annee")]
if todo and not key:
    print("Années : ajoute ta clé TMDB dans l'app, puis relance maj.sh.")
elif todo:
    print(f"Années : {len(todo)} fiches à demander à TMDB, patiente…", flush=True)
    done = added = 0
    with ThreadPoolExecutor(8) as pool:
        for i in range(0, len(todo), 40):
            batch = todo[i:i + 40]
            results = list(pool.map(year, batch))
            for m, (y, _) in zip(batch, results):
                if y:
                    m["annee"] = y
                    added += 1
            done += len(batch)
            save()
            print(f"  {done}/{len(todo)} ({added} années trouvées)", flush=True)
            errors = [e for _, e in results if e]
            if len(errors) == len(batch):
                print("TMDB ne répond pas, on s'arrête là :", errors[0])
                break
    print(f"Années ajoutées : {added} sur {len(todo)}.")
