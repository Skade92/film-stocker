#!/usr/bin/env python3
"""Deuxième série de descriptions de boîtiers DVD (champ dvd_look).
Ne remplit que les fiches sans ce champ : ce que tu as écrit ou vidé dans l'app n'est pas touché."""
import json, os
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / "public/data/movies.json"
BOITIERS = {
"Dangereusement vôtre":"Tranche noire à dessin gris (collection James Bond), titre blanc",
"Permis de tuer":"Tranche noire à dessin gris (collection James Bond), titre blanc",
"1976 - L'aile ou la cuisse":"Tranche jaune pâle, titre rouge",
"24 heures chrono":"Coffrets noirs, « 24 » et écriture blanc/gris avec touches rouges",
"Alexandre":"Tranche gris-brun, titre blanc en lettres espacées",
"American Gangster":"Tranche noire, titre blanc",
"Angles d'attaque":"Tranche noire, titre blanc et rouge",
"Australia":"Tranche noire et bordeaux, titre blanc",
"Aviator":"Tranche sombre, titre clair",
"Bloodsport":"Tranche noire, titre rouge écrit à la main",
"Dany Boon : À s'baraque et en ch'ti":"Tranche noire, titre blanc",
"Démineurs":"Tranche blanc-beige, titre sombre",
"Éclipse Totale":"Tranche bordeaux, titre blanc",
"Franklin":"Plusieurs boîtiers (bleu, vert, orange), « Franklin » sur une étiquette blanche",
"Friends":"Coffrets de plusieurs couleurs (blanc, rouge, bleu, orange, violet, rose), titre « F·R·I·E·N·D·S »",
"L'Associé du diable":"Tranche noire, titre blanc",
"L'Homme qui murmurait à l'oreille des chevaux":"Tranche noire, titre blanc",
"La Guerre des Mondes":"Tranche noire, titre blanc",
"Le Fils du Français":"Tranche illustrée beige et verte, titre jaune",
"Le Gendarme à New York":"Tranche bleu clair, photo à gauche, titre bleu foncé",
"Le Gendarme et les Gendarmettes":"Tranche bleu clair, photo à gauche, titre bleu foncé",
"Le monde de Narnia - Ch1":"Tranche vert sombre Disney, titre doré-vert",
"Le monde de Narnia - Ch2":"Tranche bleu nuit Disney, titre blanc",
"Le monde de Narnia - Ch3":"Tranche bleue (logo Fox), titre blanc",
"Le Seigneur des Anneaux - Les Deux Tours":"Tranche brun-beige, titre clair",
"Le Substitut 2 : La Vengeance":"Tranche noire, titre blanc style tag",
"Les 4 Fantastiques et le Surfer d'argent":"Tranche noire, titre blanc en petit, Surfer d'argent dessiné",
"Les Larmes du Soleil":"Tranche brune, titre blanc",
"Madagascar 3":"Tranche violette, titre jaune",
"Matrix":"Tranche bleu nuit, titre blanc",
"Ne le dis à personne":"Tranche rouge et blanche, titre blanc",
"Never Say Die":"Tranche noire, titre blanc",
"Pan":"Tranche bleu foncé, titre gris clair",
"Pirates des Caraïbes - Le Secret du coffre maudit":"Tranche noire, titre blanc, grand « 2 » rouge",
"Pirates des Caraïbes : Jusqu'au bout du monde":"Tranche noire, titre blanc, grand « 3 » rouge",
"Pirates des Caraïbes\xa0: La Malédiction du Black Pearl":"Tranche noire, titre blanc",
"Pour Cible":"Tranche noire, titre blanc et jaune (« Taxis pour cible »)",
"Pretty Woman":"Tranche blanche, titre rose-rouge",
"Séisme":"Tranche brun-noir, gros titre gris clair",
"Spider-Man 2":"Tranche rouge sombre, titre argenté",
"Spider-Man 3":"Tranche noire, titre argenté, motif toile d'araignée",
"Spy kids 2":"Tranche noire, titre blanc et rouge",
"Star Wars 1 La menace fantôme":"Tranche noire, titre doré",
"Taxi 2":"Tranche noire, titre doré, grand « 2 »",
"Taxi 3":"Tranche bleue, titre doré",
"Tel Père Telle Fille":"Tranche noire, titre blanc",
"Voyage au centre de la Terre 2 : L'île mystérieuse":"Tranche noire, titre doré",
"Wanted":"Tranche noire, titre rouge sombre",
"World War Z":"Tranche noire, titre blanc en petites lettres espacées",
"X-Men - L'Affrontement Final":"Tranche noire, titre gris argenté",
"X-Men 2":"Tranche gris foncé, titre blanc-gris",
"Le monde perdu : Jurassic Park":"Tranche noire, titre gris, logo rouge",
"Inspecteur Gadget 2":"Tranche noire Disney, titre gris-bleu",
"Les Nuits avec mon ennemi":"Tranche noire, titre gris clair en petit",
"Transformers":"Tranche noire, titre argenté",
"Transformers 2 : La Revanche":"Tranche noire, titre argenté",
"Edge of Tomorrow":"Tranche noire, titre rouge sombre",
"Lara Croft : Tomb Raider, le berceau de la vie":"Tranche noire, titre doré",
"Sur la Terre des Dinosaures":"Tranche vert très sombre, titre blanc",
"Goal II - La consécration":"Tranche noire, titre blanc",
"Camping 2":"Tranche bleu ciel et blanche, titre bleu",
"Panique chez les Crandell":"Tranche brun-rouge et verte, titre jaune",
"Scooby-Doo 2 : Les Monstres se déchaînent":"Tranche bleue, titre doré",
}

movies = json.loads(PATH.read_text(encoding="utf-8"))
count = 0
for m in movies:
    look = BOITIERS.get(m["name"])
    if look and "DVD" in m.get("platforms", []) and "dvd_look" not in m:
        m["dvd_look"] = look
        count += 1
if count:
    tmp = PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(movies, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, PATH)
print(f"Boîtiers décrits : {count} films.")
