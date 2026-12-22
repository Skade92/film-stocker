#!/usr/bin/env python3
"""Liste les bandes-annonces payantes ou illisibles dans le site.
À placer dans le dossier film-stocker, puis : python3 check_trailers.py"""
import json, re, subprocess, time
from pathlib import Path

ICI = Path(__file__).resolve().parent

def analyser(page):
    """Renvoie (categorie, raison) ; categorie = 'ok', 'probleme' ou 'inconnu'."""
    m = re.search(r'ytInitialPlayerResponse\s*=\s*(?=\{)', page)
    if not m:
        return 'inconnu', 'page YouTube non reconnue'
    data, _ = json.JSONDecoder().raw_decode(page, m.end())
    st = data.get('playabilityStatus', {})
    brut = json.dumps(st)
    statut, raison = st.get('status'), st.get('reason', '')
    if statut == 'LOGIN_REQUIRED' and 'bot' in raison.lower():
        return 'inconnu', 'YouTube bloque la vérification, réessaie plus tard'
    if re.search(r'ypc(Offer|Trailer)', brut, re.I):
        return 'probleme', 'payante'
    if statut != 'OK':
        return 'probleme', raison or statut or 'illisible'
    if st.get('playableInEmbed') is False:
        return 'probleme', 'lecture interdite hors de YouTube'
    return 'ok', ''

def telecharger(url):
    r = subprocess.run(['curl', '-sL', '--max-time', '20', '-A', 'Mozilla/5.0',
                        '-H', 'Accept-Language: fr-FR', '-b', 'SOCS=CAI', url],
                       capture_output=True)
    return r.stdout.decode('utf-8', 'replace')

def main():
    data = json.loads((ICI / 'public/data/movies.json').read_text(encoding='utf-8'))
    films = [f for f in (data if isinstance(data, list) else data['movies']) if f.get('trailer_url')]
    res = {'probleme': [], 'inconnu': []}
    for i, f in enumerate(films, 1):
        try:
            cat, raison = analyser(telecharger(f['trailer_url']))
        except Exception as e:
            cat, raison = 'inconnu', str(e)
        if cat != 'ok':
            res[cat].append(f"{f['name']} | {raison} | {f['trailer_url']}")
        print(f"\r{i}/{len(films)}", end='', flush=True)
        time.sleep(0.5)
    texte = (f"À CHANGER ({len(res['probleme'])})\n" + '\n'.join(res['probleme']) +
             f"\n\nNON VÉRIFIÉS ({len(res['inconnu'])})\n" + '\n'.join(res['inconnu']) + '\n')
    (ICI / 'trailers_a_changer.txt').write_text(texte, encoding='utf-8')
    print('\n\n' + texte)

if __name__ == '__main__':
    main()
