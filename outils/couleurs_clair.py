#!/usr/bin/env python3
"""Écrit theme/clair.css : le mode clair (html[data-mode="clair"]).
Chaque thème garde sa teinte, en pâle : mousse en vert-de-gris, rouille en rose fané, ocre en paille.
Les couleurs écrites en dur dans les feuilles sont enveloppées dans des variables
(var(--h-1E1B15, #1E1B15), rgba(var(--r-14-13-10, 14, 13, 10), .4)) ; ce script
leur donne leur équivalent clair : les fonds sombres prennent la teinte pâle du thème,
les textes clairs deviennent foncés, les couleurs vives sont assombries.
Usage : python3 outils/couleurs_clair.py (depuis la racine du dépôt), puis outils/assembler.py."""
import colorsys, pathlib, re

racine = pathlib.Path(__file__).resolve().parent.parent / 'theme'
fichiers = ['base', 'entete', 'index', 'sujet', 'liste', 'lettres', 'membres', 'formulaires', 'secondaires', 'codes', 'lecture', 'profil', 'rencontre', 'comptoir']
hexes, rgbs = set(), set()
for f in fichiers:
    t = (racine / (f + '.css')).read_text(encoding='utf-8')
    hexes |= set(re.findall(r'var\(--h-([0-9A-F]{6}),', t))
    rgbs |= set(re.findall(r'var\(--r-(\d+)-(\d+)-(\d+),', t))

# Palette de chaque thème en mode clair
THEMES = {
    'mousse': {
        'boite': (224, 229, 210), 'page': (194, 203, 174), 'voile': (182, 193, 160),
        'vars': {
            '--fond': '#C2CBAE', '--fond-nuit': '#CED5BC', '--surface': 'rgba(225, 230, 212, 0.96)', '--surface-pleine': '#E0E5D2',
            '--ligne': '#A7B28F', '--ligne-forte': '#8C9975', '--ligne-douce': '#7D8A66',
            '--texte': '#273021', '--texte-clair': '#1A2113', '--texte-doux': '#555F48', '--texte-murmure': '#3A4332', '--ocre-doux': '#7A673A',
            '--accent': '#5A6940', '--accent-clair': '#4B5932', '--accent-lien': '#414F2A', '--accent-vif': '#364422',
            '--accent-rgb': '90, 105, 64', '--accent-vif-rgb': '54, 68, 34'}},
    'rouille': {
        'boite': (234, 222, 216), 'page': (212, 194, 186), 'voile': (202, 182, 173),
        'vars': {
            '--fond': '#D4C2BA', '--fond-nuit': '#DDCEC7', '--surface': 'rgba(236, 225, 219, 0.96)', '--surface-pleine': '#EADED8',
            '--ligne': '#BFA79C', '--ligne-forte': '#A68C80', '--ligne-douce': '#957A6E',
            '--texte': '#33241F', '--texte-clair': '#231814', '--texte-doux': '#6A5249', '--texte-murmure': '#4A3630', '--ocre-doux': '#80583A',
            '--accent': '#8E4A3A', '--accent-clair': '#7A3E30', '--accent-lien': '#70372A', '--accent-vif': '#5C2C21',
            '--accent-rgb': '142, 74, 58', '--accent-vif-rgb': '92, 44, 33'}},
    'ocre': {
        'boite': (234, 227, 208), 'page': (214, 202, 174), 'voile': (204, 190, 160),
        'vars': {
            '--fond': '#D6CAAE', '--fond-nuit': '#DFD5BD', '--surface': 'rgba(236, 229, 211, 0.96)', '--surface-pleine': '#EAE3D0',
            '--ligne': '#C2B28D', '--ligne-forte': '#A99872', '--ligne-douce': '#978562',
            '--texte': '#30291C', '--texte-clair': '#211C12', '--texte-doux': '#655A44', '--texte-murmure': '#463E2E', '--ocre-doux': '#80602F',
            '--accent': '#8A6A3C', '--accent-clair': '#75592F', '--accent-lien': '#6B5028', '--accent-vif': '#574020',
            '--accent-rgb': '138, 106, 60', '--accent-vif-rgb': '87, 64, 32'}},
}

def hls(c):
    return colorsys.rgb_to_hls(*[x / 255 for x in c])

def clair(r, g, b, theme):
    p = THEMES[theme]
    if (r, g, b) in ((14, 13, 10), (10, 9, 7)):
        return p['voile']                 # voiles sombres -> teinte pâle un peu plus foncée
    if (r, g, b) in ((22, 20, 15), (31, 28, 22)):
        return p['boite']                 # boîtes et panneaux -> teinte pâle claire
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if s < 0.22 or l < 0.2:
        # Gris et noirs : on garde la clarté inversée, avec la teinte du thème
        th, tl, ts = hls(p['boite'])
        l2 = 0.93 - l * 0.85
        h2, s2 = th, ts * (0.9 if l < 0.5 else 0.6)
    else:
        # Couleurs vives : assombries pour rester lisibles sur le pâle
        l2 = min(max(l * 0.72, 0.22), 0.42)
        h2, s2 = h, min(1.0, s * 1.05)
    r2, g2, b2 = colorsys.hls_to_rgb(h2, l2, s2)
    return round(r2 * 255), round(g2 * 255), round(b2 * 255)

def bloc(theme, avec_images=True):
    p = THEMES[theme]
    l = ['\t%s: %s;' % kv for kv in p['vars'].items()]
    if avec_images:
        for var, nom in [('--img-fond', 'fond.jpg'), ('--img-cadre', 'cadre.png'), ('--img-entete', 'gravure-entete.jpg'),
                         ('--img-panneau-1', 'gravure-panneau-1.jpg'), ('--img-panneau-2', 'gravure-panneau-2.jpg'), ('--img-bandeau', 'gravure-bandeau.jpg')]:
            l.append('\t%s: url("img/%s/clair/%s");' % (var, theme, nom))
    l.append('')
    l.append('\t/* Couleurs écrites en dur dans les feuilles */')
    for hx in sorted(hexes):
        c = clair(int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16), theme)
        l.append('\t--h-%s: #%02X%02X%02X;' % ((hx,) + c))
    for (r, g, b) in sorted(rgbs, key=lambda x: tuple(map(int, x))):
        c = clair(int(r), int(g), int(b), theme)
        l.append('\t--r-%s-%s-%s: %d, %d, %d;' % ((r, g, b) + c))
    return '\n'.join(l)

css = """/* ==========================================================================
   FORUM 1740 — MODE CLAIR (© Elym)
   Posé sur <html data-mode="clair"> par le bouton de la barre d'outils.
   Chaque thème garde sa teinte, en pâle.
   Généré par outils/couleurs_clair.py : ne pas modifier à la main.
   ========================================================================== */

html[data-mode="clair"] {
	color-scheme: light;
""" + bloc('mousse') + """
}

html[data-mode="clair"][data-theme="rouille"] {
""" + bloc('rouille') + """
}

html[data-mode="clair"][data-theme="ocre"] {
""" + bloc('ocre') + """
}
"""
(racine / 'clair.css').write_text(css, encoding='utf-8')
print('clair.css :', len(hexes), 'couleurs hex,', len(rgbs), 'rgba')
