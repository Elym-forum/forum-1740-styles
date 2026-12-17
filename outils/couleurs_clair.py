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
        'boite': (186, 187, 154), 'page': (160, 162, 127), 'voile': (166, 168, 132),
        'vars': {
            '--fond': '#A0A27F', '--fond-nuit': '#ABAD8A', '--surface': 'rgba(186, 187, 154, 0.96)', '--surface-pleine': '#BABB9A',
            '--ligne': '#888A66', '--ligne-forte': '#727456', '--ligne-douce': '#67694C',
            '--texte': '#1E1F12', '--texte-clair': '#121309', '--texte-doux': '#43442E', '--texte-murmure': '#2C2D1C', '--ocre-doux': '#5C481D',
            '--accent': '#525A2E', '--accent-clair': '#434A24', '--accent-lien': '#393F1D', '--accent-vif': '#2D3316',
            '--accent-rgb': '82, 90, 46', '--accent-vif-rgb': '45, 51, 22'}},
    'rouille': {
        'boite': (204, 187, 179), 'page': (184, 163, 153), 'voile': (186, 166, 156),
        'vars': {
            '--fond': '#B8A399', '--fond-nuit': '#C3B0A6', '--surface': 'rgba(204, 187, 179, 0.96)', '--surface-pleine': '#CCBBB3',
            '--ligne': '#A08479', '--ligne-forte': '#8A6C61', '--ligne-douce': '#7D5F54',
            '--texte': '#2A1A15', '--texte-clair': '#1C100C', '--texte-doux': '#553D35', '--texte-murmure': '#3A2722', '--ocre-doux': '#6A4420',
            '--accent': '#7A3E30', '--accent-clair': '#683328', '--accent-lien': '#5E2D22', '--accent-vif': '#4C231A',
            '--accent-rgb': '122, 62, 48', '--accent-vif-rgb': '76, 35, 26'}},
    'ocre': {
        'boite': (205, 194, 168), 'page': (186, 172, 142), 'voile': (188, 175, 145),
        'vars': {
            '--fond': '#BAAC8E', '--fond-nuit': '#C4B89C', '--surface': 'rgba(205, 194, 168, 0.96)', '--surface-pleine': '#CDC2A8',
            '--ligne': '#A3916B', '--ligne-forte': '#8C7A55', '--ligne-douce': '#7F6E4B',
            '--texte': '#271F12', '--texte-clair': '#1A140A', '--texte-doux': '#51462F', '--texte-murmure': '#382F1F', '--ocre-doux': '#6A4A1C',
            '--accent': '#75592F', '--accent-clair': '#634B26', '--accent-lien': '#5A431F', '--accent-vif': '#483518',
            '--accent-rgb': '117, 89, 47', '--accent-vif-rgb': '72, 53, 24'}},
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
        # Gris et noirs : clarté inversée, ramenée entre l'encre et la teinte des boîtes du thème
        th, tl, ts = hls(p['boite'])
        l2 = tl * (1 - l) + 0.1 * l
        h2, s2 = th, ts * (0.9 if l < 0.5 else 0.6)
    else:
        # Couleurs vives : assombries pour rester lisibles sur le pâle
        l2 = min(max(l * 0.62, 0.2), 0.36)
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
# Variables de couleur définies dans les feuilles (couleurs des groupes, contraste renforcé) : version claire
def fonce(r, g, b):
    # Même teinte, nettement plus foncée : lisible comme texte sur le pâle
    h, l, s_ = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if l > 0.6 and s_ < 0.12:
        return clair(r, g, b, 'mousse')   # textes presque blancs (contraste renforcé) : deviennent encre
    r2, g2, b2 = colorsys.hls_to_rgb(h, min(l * 0.5, 0.32), min(1.0, s_ * 1.15))
    return round(r2 * 255), round(g2 * 255), round(b2 * 255)
MAPPEUR = [None]
def plus_sombre(m):
    f = MAPPEUR[0]
    v = m.group(0)
    if v.startswith('#'):
        h = v[1:]
        if len(h) == 3: h = ''.join(c * 2 for c in h)
        return '#%02X%02X%02X' % f(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    r, g, b = [int(x) for x in re.findall(r'\d+', v)]
    return ' %d, %d, %d' % f(r, g, b)
regles = []
for f in fichiers:
    t = re.sub(r'/\*[\s\S]*?\*/', '', (racine / (f + '.css')).read_text(encoding='utf-8'))
    for m in re.finditer(r'([^{}]+)\{([^{}]*--[a-z-]+\s*:\s*(?:#[0-9A-Fa-f]{3,6}|\d+,\s*\d+,\s*\d+)[^{}]*)\}', t):
        sels = []
        for sel in m.group(1).split(','):
            sel = ' '.join(sel.split())
            if not sel: continue
            if sel.startswith('html['):
                sels.append('html[data-mode="clair"]' + sel[4:])
            else:
                sels.append('html[data-mode="clair"] ' + sel)
        # Contraste renforcé : on inverse comme les couleurs du thème ; couleurs des groupes : même teinte, plus foncée
        MAPPEUR[0] = (lambda r, g, b: clair(r, g, b, 'mousse')) if 'contraste' in m.group(1) else fonce
        decl = re.sub(r'#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b|(?<=:)\s*\d+,\s*\d+,\s*\d+', plus_sombre, m.group(2).strip())
        # :is(...) avec des virgules a été découpé : on garde les sélecteurs tels quels s'ils contiennent :is(
        if ':is(' in m.group(1):
            sels = ['html[data-mode="clair"] ' + ' '.join(m.group(1).split())]
        if 'contraste' in m.group(1):
            # Contraste renforcé en mode clair : encre presque noire, filets marqués, sans grain
            decl = ('--texte: #0E1408; --texte-clair: #070B03; --texte-doux: #2A3320; --texte-murmure: #18200F; '
                    '--ligne: #5F6B47; --ligne-forte: #4C573A; --ligne-douce: #3E4930; --accent-clair: #2A3518; '
                    '--accent-lien: #1F2A10; --accent-vif: #18200A; --surface: #CDD4BA; --surface-pleine: #CDD4BA; --img-grain: none;')
        regles.append(',\n'.join(sels) + ' { ' + ' '.join(decl.split()) + ' }')

# Îlots sombres : en mode clair, les gravures (en-tête, bandeaux, panneaux) restent sombres,
# avec leurs textes clairs, pour garder le logo et les visuels lisibles
sombre = {}
t = (racine / 'themes.css').read_text(encoding='utf-8')
bloc_sombre = t[t.index('{') + 1:t.index('}')]
for k, v in re.findall(r'(--[a-z0-9-]+)\s*:\s*([^;]+);', bloc_sombre):
    sombre[k] = v.strip()
ilots = ['#entete-1740', ':is(.postbody, #preview, .balises-1740) .content .bandeau', '.chapitre-bandeau', '.fiche-tete-1740',
         '.chapitre-1740[data-gabarit="fondements"] .chapitre-panneau', '.chapitre-1740[data-gabarit="feu"] .chapitre-panneau']
ilot = ',\n'.join('html[data-mode="clair"] ' + i for i in ilots) + ' {\n' + '\n'.join('\t%s: %s;' % kv for kv in sombre.items() if not kv[0].startswith('--courroux'))
ilot += '\n' + '\n'.join('\t--h-%s: #%s;' % (h, h) for h in sorted(hexes)) + '\n' + '\n'.join('\t--r-%s-%s-%s: %s, %s, %s;' % (r, g, b, r, g, b) for (r, g, b) in sorted(rgbs, key=lambda x: tuple(map(int, x))))
ilot += '\n\tcolor-scheme: dark;\n}'

css += """
/* Couleurs propres aux codes (groupes, contraste renforcé), assombries pour le mode clair */
""" + '\n'.join(regles) + """

/* Îlots sombres : gravures de l'en-tête, des bandeaux et des panneaux */
""" + ilot + """

/* Portraits et visuels : un passe-partout sombre, pour que les images sombres restent à leur place */
html[data-mode="clair"] :is(.portrait-cadre-1740, .vp-portrait-cadre-1740) { background-color: #16140F; }

/* Couleurs posées par Forumactif ou par le thème dans la page (pseudos des groupes, noms du registre,
   groupes de la légende) : assombries pour rester lisibles sur le pâle */
html[data-mode="clair"] body:not(#x) :is(a, span, strong, b, font)[style^="color"],
html[data-mode="clair"] body:not(#x) :is(a, span, strong, b, font)[style*=";color"],
html[data-mode="clair"] body:not(#x) :is(a, span, strong, b, font)[style*="; color"],
html[data-mode="clair"] .fiche-ame-1740 .nom-1740,
html[data-mode="clair"] .gf-groupe-1740 { filter: brightness(0.55) saturate(1.3); }
html[data-mode="clair"] :is(#entete-1740, .fiche-tete-1740) :is(a, span, strong, b, font)[style] { filter: none; }
"""
(racine / 'clair.css').write_text(css, encoding='utf-8')
print('clair.css :', len(hexes), 'couleurs hex,', len(rgbs), 'rgba')
