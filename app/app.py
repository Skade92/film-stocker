#!/usr/bin/env python3
"""CinéClub : le site en app, avec ajout de films (TMDB) et bouton Push."""
import hashlib, html, json, os, re, secrets, ssl, subprocess, sys, threading, unicodedata
import urllib.parse, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

CONFIG = Path.home() / ".cineclub.json"   # hors du dépôt : la clé n'est jamais envoyée
HERE = Path(getattr(sys, "_MEIPASS", Path(__file__).parent))
TOKEN = secrets.token_urlsafe(24)
LOCK = threading.Lock()
TYPES = ["Film", "Dessin Animé", "Série", "Spectacle"]
GENRES = {28: "Action", 12: "Aventure", 16: "Animation", 35: "Comédie", 80: "Policier",
          99: "Documentaire", 18: "Drame", 10751: "Enfantin", 14: "Fantastique", 36: "Histoire",
          27: "Horreur", 10402: "Comédie musicale", 9648: "Thriller", 10749: "Romance",
          878: "Science-Fiction", 53: "Thriller", 10752: "Guerre", 37: "Aventure",
          10759: "Action / Aventure", 10762: "Enfantin", 10765: "Science-Fiction / Fantastique",
          10768: "Guerre"}

def config():
    try:
        return json.loads(CONFIG.read_text())
    except (OSError, ValueError):
        return {}

def repo():
    return Path(config().get("repo") or Path.home() / "Desktop/Perso/film-stocker")

def movies_path():
    return repo() / "public/data/movies.json"

def load_movies():
    return json.loads(movies_path().read_text(encoding="utf-8"))

def http_get(url, headers=None, data=None, method=None):
    try:
        import certifi
        ctx = ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        ctx = ssl.create_default_context()
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers or {}, method=method), timeout=20, context=ctx) as r:
        return r.read()

def tmdb(route, **params):
    key, headers = config().get("key", ""), {}
    if not key:
        raise ValueError("Ajoute d'abord ta clé TMDB.")
    if len(key) > 40:
        headers["Authorization"] = "Bearer " + key
    else:
        params["api_key"] = key
    return json.loads(http_get(f"https://api.themoviedb.org/3{route}?{urllib.parse.urlencode(params)}", headers))

def search(q):
    res = tmdb("/search/multi", query=q, language="fr-FR", include_adult="false")["results"]
    return [{"id": r["id"], "media": r["media_type"], "title": r.get("title") or r.get("name"),
             "year": (r.get("release_date") or r.get("first_air_date") or "")[:4], "poster": r.get("poster_path")}
            for r in res if r["media_type"] in ("movie", "tv")][:8]

def details(media, ident):
    d = tmdb(f"/{media}/{int(ident)}", language="fr-FR", append_to_response="credits,videos,translations",
             include_video_language="fr,en")
    ids = [g["id"] for g in d.get("genres", [])]
    genres = []
    for i in ids:
        for g in GENRES.get(i, "").split(" / "):
            if g and g not in genres:
                genres.append(g)
    mins = d.get("runtime") or next(iter(d.get("episode_run_time") or []), 0) \
        or (d.get("last_episode_to_air") or {}).get("runtime") or 0
    vids = [v for v in d["videos"]["results"] if v["site"] == "YouTube"]
    vids.sort(key=lambda v: (v["type"] != "Trailer", v["iso_639_1"] != "fr", not v.get("official")))
    en = next((t["data"] for t in d["translations"]["translations"] if t["iso_639_1"] == "en"), {})
    name = d.get("title") or d.get("name")
    original = d.get("original_title") or d.get("original_name")
    title_en = en.get("title") or en.get("name") or (original if d.get("original_language") == "en" else "")
    movie = {
        "name": name,
        "annee": (d.get("release_date") or d.get("first_air_date") or "")[:4],
        "length": (f"{mins // 60}h{mins % 60:02d}min" if mins >= 60 else f"{mins}min") if mins else "",
        "type": "Dessin Animé" if 16 in ids else "Série" if media == "tv" else "Film",
        "genre": " / ".join(genres), "platforms": [],
        "trailer_url": "https://www.youtube.com/watch?v=" + vids[0]["key"] if vids else "",
        "intrigue": d.get("overview") or "",
        "tmdb_id": d["id"], "tmdb_media": media,
        "cast": [{"a": c["name"], "c": c.get("character") or "", "p": c.get("profile_path") or ""}
                 for c in d["credits"]["cast"][:8]],
        "title_en": title_en, "tmdb_verifie": True,
    }
    if original and original not in (name, title_en):
        movie["title_orig"] = original
    return {"movie": movie, "poster": d.get("poster_path")}

def filmography(name, photo):
    people = tmdb("/search/person", query=name, include_adult="false")["results"]
    if not people:
        return {"films": []}
    person = next((p for p in people if photo and p.get("profile_path") == photo), people[0])
    cast = tmdb(f"/person/{person['id']}/movie_credits", language="fr-FR")["cast"]
    films = {}
    for c in sorted(cast, key=lambda c: -c.get("vote_count", 0)):
        if (c.get("poster_path") and c.get("release_date") and not {99, 10770} & set(c.get("genre_ids", []))
                and not re.search(r"\b(self|himself|herself)\b|uncredited", c.get("character") or "", re.I)):
            films.setdefault(c["id"], {"id": c["id"], "name": c["title"], "poster": c["poster_path"],
                                       "annee": c["release_date"][:4], "role": c.get("character") or ""})
    return {"films": list(films.values())[:40]}

def external(ident):
    out = details("movie", ident)
    if out["poster"]:
        out["movie"]["image_url"] = "https://image.tmdb.org/t/p/w500" + out["poster"]
    return out["movie"]

def write_movies(movies):
    tmp = movies_path().with_suffix(".tmp")
    tmp.write_text(json.dumps(movies, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, movies_path())

def plain_title(t):
    t = unicodedata.normalize("NFKD", t or "").encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "", t.lower())

def find(movies, movie):
    for m in movies:
        if m.get("tmdb_id"):
            if (m["tmdb_id"], m.get("tmdb_media", "movie")) == (movie["tmdb_id"], movie["tmdb_media"]):
                return m
        elif plain_title(m.get("name")) == plain_title(movie["name"]):
            return m

def poster_file(title, ext):
    """Nom d'image libre tiré du titre (sans accents ni espaces, pour Netlify)."""
    plain = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^A-Za-z0-9]+", "_", plain).strip("_")[:100] or "film"
    taken = {f.name.lower() for f in (repo() / "public/img/posters").iterdir()}
    file, n = slug + ext, 2
    while file.lower() in taken:   # le Mac ne distingue pas les majuscules
        file, n = f"{slug}_{n}{ext}", n + 1
    return file

def drop_if_new(url, movies):
    """Supprime une image jamais envoyée sur GitHub et qui ne sert plus."""
    if url.startswith("/img/posters/") and all(m.get("image_url") != url for m in movies):
        if git("ls-files", "--others", "--", "public" + url):
            (repo() / ("public" + url)).unlink(missing_ok=True)

def rename(index, name, title):
    with LOCK:
        movies = load_movies()
        if not 0 <= index < len(movies) or movies[index].get("name") != name:
            raise ValueError("Le fichier a changé, ferme et relance l'app.")
        url = movies[index].get("image_url", "")
        source = repo() / ("public" + url)
        if not url.startswith("/img/posters/") or not source.is_file():
            raise ValueError("Ce film n'a pas d'image à renommer.")
        wanted = re.sub(r"\.(jpe?g|png)$", "", title.strip(), flags=re.I)
        if poster_file(wanted, "") .lower() == source.stem.lower():
            raise ValueError("L'image porte déjà ce nom.")
        file = poster_file(wanted, source.suffix)
        # copie : l'ancienne reste là jusqu'au Push, pour pouvoir revenir en arrière
        (source.parent / file).write_bytes(source.read_bytes())
        movies[index]["image_url"] = "/img/posters/" + file
        write_movies(movies)
        drop_if_new(url, movies)
    return {"movie": movies[index]}

def remove_replaced():
    """Au Push : retire les anciennes images que plus aucune fiche n'utilise."""
    old = json.loads(git("show", base_ref() + ":public/data/movies.json"))
    used = movies_path().read_text(encoding="utf-8")
    missing = repo() / "public/data/manquants.json"
    if missing.exists():
        used += missing.read_text(encoding="utf-8")
    for m in old:
        url = m.get("image_url", "")
        if url.startswith("/img/posters/") and url not in used:
            (repo() / ("public" + url)).unlink(missing_ok=True)

def add(movie, poster):
    if not movie.get("name", "").strip() or not movie.get("platforms"):
        raise ValueError("Il faut un titre et au moins une plateforme.")
    with LOCK:
        movies = load_movies()
        old = find(movies, movie)
        if old:
            new = [p for p in movie["platforms"] if p not in old.get("platforms", [])]
            if not new:
                raise ValueError(f"Tu possèdes déjà « {old['name']} » sur : {', '.join(movie['platforms'])}.")
            old["platforms"] = old.get("platforms", []) + new
            write_movies(movies)
            return {"message": f"« {old['name']} » : plateforme ajoutée ({', '.join(new)})."}
        # un numéro supprimé mais pas encore envoyé n'est pas redonné (sinon l'aperçu confondrait les deux films)
        published = json.loads(git("show", base_ref() + ":public/data/movies.json", check=False) or "[]")
        movie["id"] = max((m.get("id", 0) for m in movies + published), default=0) + 1
        if poster and re.fullmatch(r"/[\w-]+\.(jpg|png)", poster):
            file = poster_file(movie["name"], Path(poster).suffix)
            (repo() / "public/img/posters" / file).write_bytes(http_get("https://image.tmdb.org/t/p/w500" + poster))
            movie["image_url"] = "/img/posters/" + file
        movies.append(movie)
        write_movies(movies)
    return {"message": f"« {movie['name']} » ajouté."}

def update(index, name, changes):
    if not changes.get("name") or not changes.get("platforms"):
        raise ValueError("Il faut un titre et au moins une plateforme.")
    with LOCK:
        movies = load_movies()
        if not 0 <= index < len(movies) or movies[index].get("name") != name:
            raise ValueError("Le fichier a changé, ferme et relance l'app.")
        allowed = ("name", "length", "type", "genre", "platforms", "trailer_url", "intrigue", "title_en", "nicknames", "dvd_look", "annee")
        movies[index].update({k: v for k, v in changes.items() if k in allowed})
        write_movies(movies)
    return {}

def delete(index, name):
    with LOCK:
        movies = load_movies()
        if not 0 <= index < len(movies) or movies[index].get("name") != name:
            raise ValueError("Le fichier a changé, ferme et relance l'app.")
        url = movies.pop(index).get("image_url", "")
        write_movies(movies)
        drop_if_new(url, movies)   # une affiche déjà en ligne reste là jusqu'au Push
    return {}

def add_nicknames(items, nicks, remove=False):
    with LOCK:
        movies = load_movies()
        for item in items:
            i = int(item["index"])
            if not 0 <= i < len(movies) or movies[i].get("name") != item["name"]:
                raise ValueError("Le fichier a changé, ferme et relance l'app.")
            old = movies[i].get("nicknames", [])
            if remove:
                gone = {n.lower() for n in nicks}
                movies[i]["nicknames"] = [n for n in old if n.lower() not in gone]
            else:
                known = {n.lower() for n in old}
                movies[i]["nicknames"] = old + [n for n in nicks if n.lower() not in known]
        write_movies(movies)
    return {}

# ---------- Ménage dans les fiches ----------
def menage_path():
    return CONFIG.with_name(".cineclub-menage.json")   # ce qui a déjà été vérifié, hors du dépôt

def menage_state():
    try:
        return json.loads(menage_path().read_text())
    except (OSError, ValueError):
        return {"scores": {}, "ok": {}}

def images(media, ident):
    res = tmdb(f"/{'tv' if media == 'tv' else 'movie'}/{int(ident)}/images").get("posters", [])
    res.sort(key=lambda p: ({"fr": 0, "en": 1}.get(p.get("iso_639_1"), 2), -p.get("vote_count", 0)))
    return {"posters": [p["file_path"] for p in res[:40]]}

def repair(index, name, poster, hit=None, title=None, keep=()):
    """Remplace l'affiche ; avec hit, rattache aussi la fiche à un autre film de TMDB.
    keep : ce qu'on garde de la fiche actuelle ("image", "intrigue")."""
    found = details("tv" if hit["media"] == "tv" else "movie", hit["id"]) if hit else None
    if found:
        poster = found["poster"]
    with LOCK:
        movies = load_movies()
        if not 0 <= index < len(movies) or movies[index].get("name") != name:
            raise ValueError("Le fichier a changé, ferme et relance l'app.")
        m = movies[index]
        if "image" in keep and m.get("image_url"):
            poster = None
        if found:   # titre, plateformes, surnoms et boîtier restent les tiens
            new = found["movie"]
            for k in ("annee", "tmdb_id", "tmdb_media", "cast", "title_en", "title_orig", "intrigue", "trailer_url", "length", "genre"):
                if k == "intrigue" and k in keep and m.get(k):
                    continue
                if new.get(k):
                    m[k] = new[k]
                elif k == "title_orig":
                    m.pop(k, None)
        if poster:
            if not re.fullmatch(r"/[\w-]+\.(jpg|png)", poster):
                raise ValueError("Affiche inconnue.")
            file = poster_file((title or "").strip() or name, Path(poster).suffix)
            (repo() / "public/img/posters" / file).write_bytes(http_get("https://image.tmdb.org/t/p/w500" + poster))
            m["image_url"] = "/img/posters/" + file
        write_movies(movies)
    return {"movie": m}

def upload(index, name, data, title):
    """Affiche choisie dans un fichier du Mac."""
    import base64
    raw = base64.b64decode(data)
    ext = ".jpg" if raw[:3] == b"\xff\xd8\xff" else ".png" if raw[:8] == b"\x89PNG\r\n\x1a\n" else None
    if not ext or len(raw) > 5_000_000:
        raise ValueError("Choisis une image JPG ou PNG de moins de 5 Mo.")
    with LOCK:
        movies = load_movies()
        if not 0 <= index < len(movies) or movies[index].get("name") != name:
            raise ValueError("Le fichier a changé, ferme et relance l'app.")
        file = poster_file(title.strip() or name, ext)
        (repo() / "public/img/posters" / file).write_bytes(raw)
        movies[index]["image_url"] = "/img/posters/" + file
        write_movies(movies)
    return {"movie": movies[index]}

def scripts():
    """Les outils de bandes-annonces du dépôt."""
    if str(repo()) not in sys.path:
        sys.path.insert(0, str(repo()))
    import check_trailers, fix_trailers
    return check_trailers, fix_trailers

def check_trailer(url):
    check, _ = scripts()
    state, why = check.analyser(check.telecharger(url))
    return {"state": state, "why": why}

def suggest_trailer(name, exclude):
    check, fix = scripts()
    query = urllib.parse.quote_plus(name + " bande annonce VF")
    page = check.telecharger("https://www.youtube.com/results?search_query=" + query)
    tried = 0
    for video, title in fix.resultats(page):
        url = "https://www.youtube.com/watch?v=" + video
        if url in exclude or not fix.titre_ok(name, title):
            continue
        tried += 1
        if check.analyser(check.telecharger(url))[0] == "ok":
            return {"url": url, "id": video, "title": title}
        if tried == 6:
            break
    return {}

def git(*args, check=True):
    p = subprocess.run(["git", "-C", str(repo()), *args], capture_output=True, text=True, timeout=120,
                       env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})
    if check and p.returncode:
        raise ValueError(f"git {args[0]} a échoué : {(p.stderr or p.stdout).strip()[-500:]}")
    return p.stdout.strip()

def fingerprint():
    return hashlib.sha256(movies_path().read_bytes()).hexdigest()

def movie_key(m):
    return m.get("id") or m["name"]

def base_ref():
    return git("merge-base", "HEAD", "@{u}", check=False) or "HEAD"

def restore(key, expected):
    """Remet un film comme dans la dernière version envoyée sur GitHub."""
    with LOCK:
        if expected != fingerprint():
            raise ValueError("La liste a changé depuis l'aperçu : ferme et clique à nouveau sur Push.")
        base = base_ref()
        old = json.loads(git("show", base + ":public/data/movies.json"))
        movies = load_movies()
        before = next((m for m in old if movie_key(m) == key), None)
        i = next((n for n, m in enumerate(movies) if movie_key(m) == key), None)
        current = movies[i] if i is not None else None
        if before is None and current is None:
            raise ValueError("Film introuvable.")
        if before is None:            # ajout annulé
            movies.pop(i)
        elif current is None:         # suppression annulée
            movies.insert(min(old.index(before), len(movies)), before)
        else:
            movies[i] = before
        write_movies(movies)
        # la nouvelle affiche, jamais envoyée et devenue inutile, est retirée
        url = (current or {}).get("image_url", "")
        if url.startswith("/img/posters/") and all(m.get("image_url") != url for m in movies):
            file = "public" + url
            if git("ls-files", "--others", "--", file):
                (repo() / file).unlink(missing_ok=True)
    return {}

def preview():
    """Ce que le prochain Push enverra, comparé à la dernière version connue de GitHub."""
    with LOCK:
        base = base_ref()
        old = {movie_key(m): m for m in json.loads(git("show", base + ":public/data/movies.json"))}
        added, changed = [], []
        for i, m in enumerate(load_movies()):
            before = old.pop(movie_key(m), None)
            if before is None:
                added.append({"index": i, "movie": m, "key": movie_key(m)})
            elif before != m:
                new = [p for p in m.get("platforms", []) if p not in before.get("platforms", [])]
                note = "+ " + ", ".join(new) if new else "fiche modifiée"
                changed.append({"index": i, "movie": m, "note": note, "key": movie_key(m), "before": before})
        commits = git("log", "--format=%s", "@{u}..HEAD", check=False).splitlines()
        return {"added": added, "changed": changed, "removed": [{"name": m["name"], "key": k} for k, m in old.items()],
                "commits": commits, "fingerprint": fingerprint()}

def push(expected):
    with LOCK:
        if expected != fingerprint():
            raise ValueError("La liste a changé depuis l'aperçu : ferme et clique à nouveau sur Push.")
        remove_replaced()
        paths = ["public/data/movies.json", "public/img/posters"]
        if git("status", "--porcelain", "--", *paths):
            git("add", "--", *paths)
            git("commit", "-m", "Mise à jour depuis l'app", "--", *paths)
        try:
            git("pull", "--rebase", "--autostash")
        except ValueError:
            git("rebase", "--abort", check=False)
            raise
        git("push")
    return {"message": "Envoyé sur GitHub. Le site se met à jour dans une minute ou deux."}

class Handler(SimpleHTTPRequestHandler):
    def comments(self, method):
        """Relaie les commentaires vers le site en ligne, où ils sont stockés."""
        try:
            site = config().get("site", "").rstrip("/")
            if not site:
                raise ValueError("Adresse du site inconnue : relance la commande de mise à jour.")
            body, headers = None, {"Content-Type": "application/json", "User-Agent": "CineClub"}
            if method == "POST":
                if self.headers.get("Content-Type") != "application/json":
                    return self.send_error(403)
                body = self.rfile.read(int(self.headers["Content-Length"]))
            if method == "DELETE":
                if self.headers.get("X-Token") != TOKEN:
                    return self.send_error(403)
                headers["X-Admin"] = config().get("key", "")
            if self.path.startswith("/.netlify/functions/admin"):
                if self.headers.get("X-Token") != TOKEN:
                    return self.send_error(403)
                headers["X-Admin"] = config().get("key", "")
            url = site + self.path
            self.reply(http_get(url, headers, body, method))
        except Exception as e:
            try:
                message = json.loads(e.read())["error"]
            except Exception:
                message = "Commentaires indisponibles (as-tu fait Push, et l'adresse du site est-elle bonne ?)."
            self.reply(json.dumps({"error": message}).encode(), code=400)

    def do_DELETE(self):
        if not self.local() or not self.path.startswith("/.netlify/functions/commentaires"):
            return self.send_error(403)
        self.comments("DELETE")

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(repo() / "public"), **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, body, kind="application/json", code=200):
        self.send_response(code)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def local(self):
        return self.headers.get("Host") == "127.0.0.1:%d" % self.server.server_port

    def do_GET(self):
        if not self.local():
            return self.send_error(403)
        path = urllib.parse.urlsplit(self.path).path
        if path in ("/.netlify/functions/commentaires", "/.netlify/functions/profils", "/.netlify/functions/admin", "/.netlify/functions/emplacements"):
            return self.comments("GET")
        if path == "/.netlify/functions/tmdb":   # même adresse que sur le site en ligne
            q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(self.path).query))
            try:
                out = external(q["film"]) if "film" in q else filmography(q["acteur"], q.get("photo"))
                return self.reply(json.dumps(out).encode())
            except Exception as e:
                return self.reply(json.dumps({"error": str(e)}).encode(), code=400)
        thumb = re.fullmatch(r"/_app/thumb/([\w-]+\.(?:jpg|png))", path)
        if thumb:   # vignette TMDB servie par l'app, pour pouvoir la comparer dans la page
            try:
                return self.reply(http_get("https://image.tmdb.org/t/p/w92/" + thumb[1]), "image/jpeg")
            except Exception:
                return self.send_error(404)
        if path == "/_app/app.js":
            local = repo() / "app/add.js"   # version du dossier : pas besoin de réinstaller
            return self.reply((local if local.exists() else HERE / "add.js").read_bytes(), "text/javascript")
        if path in ("/", "/index.html"):
            tag = f'<script src="/_app/app.js" data-token="{TOKEN}" data-profile="{html.escape(config().get("profile", ""))}"></script>'
            page = (repo() / "public/index.html").read_text(encoding="utf-8").replace('<script src="/js/nav.js">', tag + '<script src="/js/nav.js">')
            return self.reply(page.encode(), "text/html")
        super().do_GET()

    def do_POST(self):
        if self.local() and self.path.startswith(("/.netlify/functions/commentaires", "/.netlify/functions/profils", "/.netlify/functions/admin", "/.netlify/functions/emplacements")):
            return self.comments("POST")
        if not self.local() or self.headers.get("X-Token") != TOKEN:
            return self.send_error(403)
        try:
            data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            action = self.path.rsplit("/", 1)[-1]
            if action == "profile":
                CONFIG.write_text(json.dumps({**config(), "profile": str(data.get("name", ""))[:20]}))
                CONFIG.chmod(0o600)
                out = {}
            elif action == "key":
                CONFIG.write_text(json.dumps({**config(), "key": data["key"].strip()}))
                CONFIG.chmod(0o600)
                out = {}
            elif action == "search":
                out = {"results": search(data["q"]), "types": TYPES}
            elif action == "details":
                out = details("tv" if data["media"] == "tv" else "movie", data["id"])
            elif action == "add":
                out = add(data["movie"], data.get("poster"))
            elif action == "update":
                out = update(int(data["index"]), data["name"], data["changes"])
            elif action == "delete":
                out = delete(int(data["index"]), data["name"])
            elif action == "nicknames":
                out = add_nicknames(data["items"], data["nicks"], data.get("remove"))
            elif action == "images":
                out = images(data["media"], data["id"])
            elif action == "menage":
                if "state" in data:
                    with LOCK:
                        menage_path().write_text(json.dumps(data["state"]))
                out = menage_state()
            elif action == "repair":
                out = repair(int(data["index"]), data["name"], data.get("poster"), data.get("hit"), data.get("title"), data.get("keep") or ())
            elif action == "restore":
                out = restore(data["key"], data.get("fingerprint"))
            elif action == "upload":
                out = upload(int(data["index"]), data["name"], data["data"], data.get("title", ""))
            elif action == "rename":
                out = rename(int(data["index"]), data["name"], data["title"])
            elif action == "check_trailer":
                out = check_trailer(data["url"])
            elif action == "suggest_trailer":
                out = suggest_trailer(data["name"], data["exclude"])
            elif action == "preview":
                out = preview()
            elif action == "push":
                out = push(data.get("fingerprint"))
            else:
                raise ValueError("Action inconnue.")
            self.reply(json.dumps(out).encode())
        except Exception as e:
            self.reply(json.dumps({"error": str(e)}).encode(), code=400)

def serve():
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_port}/"

if __name__ == "__main__":
    import webview
    newer = repo() / "app/app.py"
    if getattr(sys, "frozen", False) and newer.exists() and Path(__file__).resolve() != newer.resolve():
        import runpy
        runpy.run_path(str(newer), run_name="__main__")
        sys.exit()
    if not movies_path().exists():
        def choose(window):
            chosen = window.create_file_dialog(webview.FOLDER_DIALOG)
            if chosen:
                CONFIG.write_text(json.dumps({**config(), "repo": chosen[0]}))
            window.destroy()
        webview.start(choose, webview.create_window("Choisis le dossier film-stocker", html="<p>Dossier film-stocker introuvable. Choisis-le, puis relance l'app.</p>"))
    else:
        server, url = serve()
        webview.create_window("CinéClub", url, width=1200, height=820)
        webview.start()
