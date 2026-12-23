#!/usr/bin/env python3
"""Corrige les affiches douteuses vérifiées avec les photos des DVD (lots 1 à 5 sur 5).
Utilise la clé TMDB de l'app. Peut être relancé sans risque : une fiche modifiée depuis dans l'app
n'est pas retouchée."""
import json, os, re, subprocess, unicodedata, urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PATH = ROOT / "public/data/movies.json"
POSTERS = ROOT / "public/img/posters"
CONFIG = Path.home() / ".cineclub.json"
MENAGE = Path.home() / ".cineclub-menage.json"

# Image déjà bonne : on ne la signale plus.
BONNES = ["Dirty Dancing", "Le Soldat (Laser Mission)", "Le temps d'un automne", "Friends", "E.T.",
          "Astérix et Obélix, les 12 travaux d'Astérix", "Au Risque de te Perdre", "17 ans encore",
          "Les 3 prochains jours", "Rémi sans famille"]

# Image bonne, mais fiche reliée au mauvais film : (mauvais id, année, titre TMDB attendu)
LIENS = {
    "One Piece - Le Film": (44725, 2000, ["One Piece: The Movie", "ONE PIECE"]),
    "L'âge de glace": (158307, 2002, ["Ice Age"]),
    "Pan": (10601, 2015, ["Pan"]),
    "Madagascar": (7869, 2005, ["Madagascar"]),
    "Le Substitut": (10393, 1996, ["The Substitute"]),
    "Spirit": (637693, 2002, ["Spirit: Stallion of the Cimarron"]),
    "Angry Birds": (1300926, 2016, ["The Angry Birds Movie"]),
    "Hulk": (1724, 2003, ["Hulk"]),
    "Barbie - Fairytopia": (13285, 2005, ["Barbie: Fairytopia", "Barbie Fairytopia"]),
}
# Mauvais film ET mauvaise image
LIENS_ET_IMAGE = {
    "Cars": (2379, 2006, ["Cars"]),
    "Le Coeur Des Hommes": (215303, 2003, ["Le Cœur des hommes", "Frenchmen"]),
    "Bad Boys": (13633, 1995, ["Bad Boys"]),
}
# Bon film, mauvaise image (ou image en largeur) : nom -> image actuelle à remplacer
IMAGES = {
    "Charlie et ses drôles de dames": "CharlieEtSesDrolesDeDames.png",
    "Barbie A fashion fairytale": "Barbie_A_fashion_fairytale.png",
    "Grease": "Grease.png",
    "Safe House": "Safe_House.png",
    "Barbie princesse charm school 2011": "Barbie_princesse_charm_school_2011.png",
    "Moi moche et méchant": "Moi_moche_et_mechant.png",
    "Les mondes de Ralph": "Les_mondes_de_Ralph.png",
    "Merlin L'enchanteur": "Merlin_L_enchanteur.png",
    "Fast & Furious 3 - Tokyo Drift": "Fast_Furious_3_Tokyo_Drift.png",
    "La Petite Sirene 2": "La_Petite_Sirene_2.png",
    "Balto": "Balto.png",
    "Astérix Et Obélix - Asterix Et La Surprise de César": "Astérix Et Obélix - Asterix Et La Surprise de César.png",
    "Barbie la princesse et la popstar": "Barbie_la_princesse_et_la_popstar.png",
    "Ben-Hur": "Ben_Hur.png",
    "Monstre and Cie": "Monstre_and_Cie.png",
    "Barbie et les chiots": "Barbie_et_les_chiots.png",
    "Gruffalo": "Gruffalo.png",
}

# Lot 2/5
BONNES += ["Braquage à l'Italien", "Incontrôlable", "Shrek 3", "Dauphins - Les Danseurs de l'Océan", "Fast & Furious 8", "Alias", "Les Fautes d'Orthographe", "Le Profiler", "Les Choristes", "Mulan 2", "Révélations", "Road House", "Jeanne et Serge", "Rio", "Star Wars 2 L'attaque des clones"]
LIENS.update({
    "Belle Et Sebastien": (893364, 2013, ["Belle et Sébastien", "Belle & Sebastian", "Belle and Sebastian"]),
    "Aux Yeux de Tous": (290751, 2012, ["Aux yeux de tous", "Paris Under Watch"]),
    "Hancock": (35995, 2008, ["Hancock"]),
    "Norman": (50590, 2012, ["ParaNorman"]),
})
IMAGES.update({
    "Poucelina": "Poucelina.png",
    "S.W.A.T.": "S_W_A_T.png",
    "Barbie Au Bal Des 12 Princesses": "Barbie_Au_Bal_Des_12_Princesses.png",
    "Ghostbusters 3": "Ghostbusters_3.png",
    "Mickey et les méchants": "Mickey_et_les_mechants.png",
    "Barbie et le secret des Sirenes": "Barbie_et_le_secret_des_Sirenes.png",
    "Les Indestructibles 2": "Les_Indestructibles_2.png",
    "Picsou": "Picsou.png",
    "Star Wars 6 Le retour du Jedi": "Star_Wars_6_Le_retour_du_Jedi.png",
    "Golden Eyes": "Golden_Eyes.png",
    "Les mystérieuses cités d'or": "Les mystérieuses cités d'or.png",
})

# Lot 3/5
BONNES += ["La mission de chien Noël", "Men in Black II", "Monsieur Popper et ses Pingouins", "Coraline", "La belle au bois dormant", "Alex Rider - Stormbreaker", "Die Hard 4 - Retour en Enfer", "La chute du faucon noir", "Balto 3", "Barbapapa - De fabuleuses barbaventures", "Die Hard - Piège de Cristal", "La Belle et la Bête 2", "Mee-Shee : Le Secret des profondeurs", "Prison Break", "San Andreas", "Sniper 2", "Goal", "Alpha et Omega", "Jack Reacher", "Les enfants de Timpelbach", "Mission Impossible 2", "Out of Time"]
IMAGES.update({
    "Peter Pan": "Peter_Pan.png",
    "Jumanji": "Jumanji.png",
    "Jurassic World": "Jurassic_World.png",
    "Encanto": "Encanto.png",
    "Jumanji 2": "Jumanji_2.png",
    "La fée Clochette et le secret des fées": "La_fee_Clochette_et_le_secret_des_fees.png",
    "Le Royaume de Ga'Hoole": "Le_Royaume_de_Ga_Hoole.png",
    "Asterix et le domaine des Dieux": "Asterix et le domaine des Dieux.png",
    "La fée clochette et les pirates": "La_fee_clochette_et_les_pirates.png",
})

# Lot 4/5
BONNES += ["Scooby Doo et le monstre de Mexico", "Divergente 3", "La ligne Rouge", "Couvre feu", "Fuchsia, l'apprentie sorcière", "Out of Africa", "Salt", "Snatch", "Basic", "Confessions d'une accro du shopping", "L'Homme du président", "SOS Fantômes", "Balto 2", "Dragon 2", "Hotel Transylvanie 2", "La Mort dans la Peau", "Pluie d'Enfer", "La mémoire dans la peau", "Les aventures de Bernard et Bianca", "Piège en Eaux Troubles", "Annie", "Effraction"]
IMAGES.update({
    "Coup de foudre à Notting Hill": "Coup_de_foudre_a_Notting_Hill.png",
    "la fee clochette": "la_fee_clochette.png",
    "Star Wars 4 Un nouvel espoir": "Star_Wars_4_Un_nouvel_espoir.png",
    "1001 Pattes": "1001 Pattes.png",
    "Destination finale 2": "Destination_finale_2.png",
    "Les Minions": "Les_Minions.png",
    "Snake Eyes": "Snake_Eyes.png",
    "Destination finale 3": "Destination_finale_3.png",
    "Brice de Nice": "Brice_de_Nice.png",
})

# Lot 5/5
BONNES += ["Mission Impossible - Rogue Nation", "Planet 51", "Princesse malgré elle", "Asterix et Obelix au service de sa majesté", "Die Hard 2 - 58 Minutes pour Vivre", "Jackie Chan à Hong Kong", "L'histoire sans fin 3", "La planète aux 20 trésors", "La Princesse Au Petit Pois", "Mary Poppins", "Mickey de cristal", "Barbie danseuse étoile", "Fast & Furious 6", "La fée clochette et le Tournoi des Fées", "Bling", "Identité Secrète", "Les cinq légendes", "Mission Impossible 1", "Rex Chien Pompier", "Scooby Doo au pays des pharaons", "Scooby Doo Music Of The Vampire", "Scooby-Doo et les Boo Brothers", "Smile", "Anastasia", "Justin", "La Nuit au musée 2"]
IMAGES.update({
    "Le discours d'un roi": "Le_discours_d_un_roi.png",
    "Ne le dis à personne": "Ne_le_dis_a_personne.png",
    "Les figures de l'ombre": "Les_figures_de_l_ombre.png",
    "Camping": "Camping.png",
    "Coach Carter": "Coach_Carter.png",
})
# Fiche marquée « Série » avec l'affiche du 1er film : nom -> (id du bon film, image à remplacer)
FILMS = {"Pirates des Caraïbes - Le Secret du coffre maudit": (58, "Pirates_des_Caraibes.png")}

def nfc(s):
    return unicodedata.normalize("NFC", s or "")

def plain(s):
    s = unicodedata.normalize("NFKD", (s or "").lower().replace("œ", "oe"))
    return re.sub(r"[^a-z0-9]+", "", s.encode("ascii", "ignore").decode())

def curl(url, auth=""):
    # curl lit ses réglages sur l'entrée : la clé n'apparaît pas dans la liste des processus
    conf = f'url = "{url}"\n' + (f'header = "Authorization: Bearer {auth}"\n' if auth else "")
    return subprocess.run(["curl", "-sSf", "--retry", "1", "--connect-timeout", "5", "--max-time", "20", "-K", "-"],
                          input=conf.encode(), capture_output=True, check=True).stdout

def tmdb(route, **params):
    if len(key) <= 40:
        params["api_key"] = key
    url = f"https://api.themoviedb.org/3{route}?{urllib.parse.urlencode(params)}"
    return json.loads(curl(url, key if len(key) > 40 else ""))

def search(year, titles):
    """Le seul film TMDB de cette année portant exactement ce titre."""
    wanted, found = {plain(t) for t in titles}, set()
    for t in titles:
        for r in tmdb("/search/movie", query=t, year=year, language="en-US")["results"]:
            if (r.get("release_date") or "")[:4] == str(year) and \
                    {plain(r.get("title")), plain(r.get("original_title"))} & wanted:
                found.add(r["id"])
        if found:
            break
    if len(found) != 1:
        raise ValueError(f"{len(found)} film(s) trouvé(s) pour {titles[0]} ({year})")
    return found.pop()

GENRES = {28: "Action", 12: "Aventure", 16: "Animation", 35: "Comédie", 80: "Policier", 99: "Documentaire",
          18: "Drame", 10751: "Enfantin", 14: "Fantastique", 36: "Histoire", 27: "Horreur",
          10402: "Comédie musicale", 9648: "Thriller", 10749: "Romance", 878: "Science-Fiction",
          53: "Thriller", 10752: "Guerre", 37: "Aventure", 10759: "Action / Aventure", 10762: "Enfantin",
          10765: "Science-Fiction / Fantastique", 10768: "Guerre"}

def relink(m, ident):
    """Comme « C'est un autre film » : titre, plateformes, surnoms et boîtier ne changent pas."""
    d = tmdb(f"/movie/{ident}", language="fr-FR", append_to_response="credits,videos,translations",
             include_video_language="fr,en")
    ids = [g["id"] for g in d.get("genres", [])]
    genres = []
    for i in ids:
        for g in GENRES.get(i, "").split(" / "):
            if g and g not in genres:
                genres.append(g)
    mins = d.get("runtime") or 0
    vids = [v for v in d["videos"]["results"] if v["site"] == "YouTube"]
    vids.sort(key=lambda v: (v["type"] != "Trailer", v["iso_639_1"] != "fr", not v.get("official")))
    en = next((t["data"] for t in d["translations"]["translations"] if t["iso_639_1"] == "en"), {})
    original = d.get("original_title")
    title_en = en.get("title") or (original if d.get("original_language") == "en" else "")
    new = {"annee": (d.get("release_date") or "")[:4], "tmdb_id": d["id"],
           "length": (f"{mins // 60}h{mins % 60:02d}min" if mins >= 60 else f"{mins}min") if mins else "",
           "genre": " / ".join(genres), "intrigue": d.get("overview") or "", "title_en": title_en,
           "trailer_url": "https://www.youtube.com/watch?v=" + vids[0]["key"] if vids else "",
           "cast": [{"a": c["name"], "c": c.get("character") or "", "p": c.get("profile_path") or ""}
                    for c in d["credits"]["cast"][:8]]}
    if 16 in ids:
        new["type"] = "Dessin Animé"
    elif m.get("tmdb_media") == "tv":
        new["type"] = "Film"
    m.update({k: v for k, v in new.items() if v})
    m.update(tmdb_media="movie", tmdb_verifie=True)
    m.pop("title_orig", None)
    if original and original not in (m["name"], title_en):
        m["title_orig"] = original

def new_image(m):
    poster = tmdb(f"/{'tv' if m.get('tmdb_media') == 'tv' else 'movie'}/{int(m['tmdb_id'])}", language="fr-FR").get("poster_path")
    if not poster:
        raise ValueError("TMDB n'a pas d'affiche")
    data = curl("https://image.tmdb.org/t/p/w500" + poster)
    slug = unicodedata.normalize("NFKD", m["name"]).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^A-Za-z0-9]+", "_", slug).strip("_") or "film"
    taken = {f.name.lower() for f in POSTERS.iterdir()}
    file, n = slug + Path(poster).suffix, 2
    while file.lower() in taken:
        file, n = f"{slug}_{n}{Path(poster).suffix}", n + 1
    (POSTERS / file).write_bytes(data)
    m["image_url"] = "/img/posters/" + file

def archie(m):
    """DVD « Archie – Préhistoire de fous » : tiré de la série Archie, Mystères et Compagnie (1999)."""
    titles = {plain("Archie's Weird Mysteries"), plain("Archie, mystères et compagnie")}
    results = tmdb("/search/tv", query="Archie's Weird Mysteries", language="en-US")["results"]
    found = [r["id"] for r in results if (r.get("first_air_date") or "")[:4] in ("1999", "2000")
             and {plain(r.get("name")), plain(r.get("original_name"))} & titles]
    if len(found) != 1:
        raise ValueError(f"{len(found)} série(s) trouvée(s) pour Archie's Weird Mysteries")
    cast = tmdb(f"/tv/{found[0]}/credits", language="fr-FR").get("cast", [])
    m.update(tmdb_id=found[0], tmdb_media="tv", tmdb_verifie=True, annee="1999", length="1h10min",
             type="Dessin Animé", genre="Animation / Aventure / Enfantin", title_en="Archie's Weird Mysteries",
             intrigue="À Riverdale, l'essai de la nouvelle chaudière géothermique du lycée libère de la glace "
                      "un homme des cavernes. Archie et ses amis se retrouvent avec la préhistoire sur les bras.",
             cast=[{"a": c["name"], "c": c.get("character") or "", "p": c.get("profile_path") or ""}
                   for c in cast[:8]])
    m.pop("trailer_url", None)   # celle de l'autre film
    m.pop("title_orig", None)

def write(path, value, **kw):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, **kw), encoding="utf-8")
    os.replace(tmp, path)

def main():
    global key
    key = json.loads(CONFIG.read_text()).get("key", "") if CONFIG.exists() else ""
    movies = json.loads(PATH.read_text(encoding="utf-8"))
    by_name = {nfc(m["name"]): m for m in movies}
    try:
        state = json.loads(MENAGE.read_text())
    except (OSError, ValueError):
        state = {}
    ok = state.setdefault("ok", {})
    state.setdefault("scores", {})
    todo = []  # (nom, relier ?, nouvelle image ?)
    for name, (bad, year, titles) in {**LIENS, **LIENS_ET_IMAGE}.items():
        m = by_name.get(nfc(name))
        if m and m.get("tmdb_id") == bad:
            todo.append((name, (year, titles), name in LIENS_ET_IMAGE))
    for name, old in IMAGES.items():
        m = by_name.get(nfc(name))
        if m and nfc(urllib.parse.unquote(m.get("image_url", ""))) == nfc("/img/posters/" + old):
            todo.append((name, None, True))
    for name, (ident, old) in FILMS.items():
        m = by_name.get(nfc(name))
        if m and m.get("type") == "Série" and nfc(urllib.parse.unquote(m.get("image_url", ""))) == nfc("/img/posters/" + old):
            todo.append((name, ident, True))
    m = by_name.get("Archie")
    if m and m.get("tmdb_id") == 495157:
        todo.append(("Archie", archie, True))
    for name in BONNES:
        m = by_name.get(nfc(name))
        if m and m.get("image_url"):
            ok[m["image_url"]] = True
    if todo and not key:
        print("Affiches : ajoute ta clé TMDB dans l'app, puis relance maj.sh.")
        todo = []
    done, failed = 0, []
    for name, link, image in todo:
        m = by_name[nfc(name)]
        work = dict(m)   # tout ou rien pour chaque fiche
        try:
            if callable(link):
                link(work)
            elif isinstance(link, int):   # bon identifiant, mais fiche classée en série
                relink(work, link)
                work["type"] = "Film"
            elif link:
                relink(work, search(*link))
            if image:
                new_image(work)
        except (subprocess.CalledProcessError, ValueError, KeyError, OSError) as e:
            failed.append(f"  - {name} : {e}")
            continue
        m.clear()
        m.update(work)
        ok[m["image_url"]] = True
        done += 1
        write(PATH, movies, indent=2)
        print(f"  ✓ {name}", flush=True)
    write(MENAGE, state)
    print(f"Affiches (lots 1 à 5 sur 5) : {done} fiche(s) corrigée(s), {len(failed)} en échec.")
    if failed:
        print("\n".join(failed))

if __name__ == "__main__":
    main()
