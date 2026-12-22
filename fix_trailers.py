#!/usr/bin/env python3
"""Remplace les bandes-annonces listées dans trailers_a_changer.txt (et ajoute les manquantes).
À placer à côté de check_trailers.py, puis : python3 fix_trailers.py"""
import json, re, shutil, time, unicodedata, urllib.parse
from check_trailers import ICI, analyser, telecharger

VIDES = {'le','la','les','de','des','du','un','une','et','au','aux','the','of','film'}

def mots(s):
    s = unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()
    return re.findall(r'[a-z0-9]+', s)

def titre_ok(nom, titre):
    n = mots(re.sub(r'^(19|20)\d\d\s*-\s*', '', nom)); t = mots(titre)
    if not {'bande', 'trailer'} & set(t):
        return False
    chiffres = lambda l: {x for x in l if re.fullmatch(r'[2-9]', x)}
    if chiffres(n) != chiffres(t):
        return False
    cles = [x for x in n if x not in VIDES and (len(x) > 1 or x.isdigit())] or n
    return sum(x in t for x in cles) >= 0.7 * len(cles)

def resultats(page):
    m = re.search(r'ytInitialData\s*=\s*(?=\{)', page)
    if not m:
        return []
    data, _ = json.JSONDecoder().raw_decode(page, m.end())
    trouves = []
    def parcourir(x):
        if isinstance(x, dict):
            v = x.get('videoRenderer')
            if v:
                titre = ''.join(r['text'] for r in v.get('title', {}).get('runs', []))
                duree = v.get('lengthText', {}).get('simpleText', '')
                p = duree.split(':')
                if len(p) == 2 and int(p[0]) < 6:
                    trouves.append((v['videoId'], titre))
            for y in x.values(): parcourir(y)
        elif isinstance(x, list):
            for y in x: parcourir(y)
    parcourir(data)
    return trouves

def chercher(nom, ancien):
    q = urllib.parse.quote_plus(f'{nom} bande annonce VF')
    essais = 0
    for vid, titre in resultats(telecharger('https://www.youtube.com/results?search_query=' + q)):
        url = 'https://www.youtube.com/watch?v=' + vid
        if url == ancien or not titre_ok(nom, titre):
            continue
        essais += 1
        if analyser(telecharger(url))[0] == 'ok':
            return url, titre
        if essais == 6:
            break
        time.sleep(0.5)
    return None

def main():
    chemin = ICI / 'public/data/movies.json'
    data = json.loads(chemin.read_text(encoding='utf-8'))
    films = data if isinstance(data, list) else data['movies']
    liste = (ICI / 'trailers_a_changer.txt').read_text(encoding='utf-8').split('NON VÉRIFIÉS')[0]
    mauvais = {l.rsplit('|', 1)[1].strip() for l in liste.splitlines() if '|' in l}
    cibles = [f for f in films if not f.get('trailer_url') or f['trailer_url'] in mauvais]
    faits, rates = [], []
    for i, f in enumerate(cibles, 1):
        try:
            r = chercher(f['name'], f.get('trailer_url'))
        except Exception:
            r = None
        if r:
            f['trailer_url'] = r[0]
            faits.append(f"{f['name']} | {r[1]} | {r[0]}")
        else:
            rates.append(f['name'])
        print(f"{i}/{len(cibles)} {f['name']} : {'ok' if r else 'rien trouvé'}", flush=True)
    sauvegarde = ICI / 'movies_sauvegarde.json'
    if not sauvegarde.exists():
        shutil.copy(chemin, sauvegarde)
    chemin.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    (ICI / 'trailers_remplaces.txt').write_text(
        f"REMPLACÉS ({len(faits)})\n" + '\n'.join(faits) +
        f"\n\nÀ FAIRE À LA MAIN ({len(rates)})\n" + '\n'.join(rates) + '\n', encoding='utf-8')
    print(f"\n{len(faits)} remplacés, {len(rates)} à faire à la main. Voir trailers_remplaces.txt")

if __name__ == '__main__':
    main()
