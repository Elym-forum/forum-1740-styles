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

# Mode clair : la palette « Moss green » ; fond de page en mousse foncée, corps du forum en mousse claire.
def hx(c):
    return '#%02X%02X%02X' % c
def depuis_hex(h):
    h = h.strip().lstrip('#')
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
def hls_vers(h, l, s_):
    r, g, b = colorsys.hls_to_rgb(h, max(0, min(1, l)), max(0, min(1, s_)))
    return round(r * 255), round(g * 255), round(b * 255)

TEINTE = 0.22   # mousse (vert tirant sur le jaune)
# Couleurs de l'essai d'Elym (gradient map) : page #B5BDA8, boîtes #A9B199, bandes #A1AA90, titres de chapitre #919B7C
# Voiles sombres posés sur les boîtes (bandes de titres, derniers écrits, saison…) : ils assombrissent
# aussi en clair, avec une mousse très foncée, pour garder les mêmes différences que le thème foncé
# Boîtes intérieures des codes (carnet, fiches) : plus foncées que le message, comme en foncé
FORCES = {'15130F': '#99A187'}
VOILES = {(14, 13, 10): (153, 163, 135), (10, 9, 7): (146, 156, 128), (22, 20, 15): (169, 177, 153), (31, 28, 22): (177, 185, 162)}
def clair(r, g, b, theme=None):
    if (r, g, b) in VOILES:
        return VOILES[(r, g, b)]
    h, l, s_ = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if l < 0.16:
        # fonds : mousse ; les écarts du thème foncé sont amplifiés pour que chaque bloc se distingue
        return hls_vers(0.23, min(0.6 + l * 0.9, 0.7), 0.13)
    if s_ < 0.3 and l < 0.5:
        return hls_vers(TEINTE, max(0.2, 0.46 - l * 0.5), 0.3)  # filets : mousse foncée
    if s_ < 0.3:
        return hls_vers(TEINTE, 0.06 + (1 - l) * 0.35, 0.3)     # textes clairs : mousse presque noire
    return hls_vers(h, min(l * 0.5, 0.3), s_ * 1.1)             # couleurs vives : même teinte, foncées

BASE = {
    '--fond': '#B5BDA8', '--fond-nuit': '#A1AA90', '--surface': 'rgba(169, 177, 153, 0.97)', '--surface-pleine': '#A9B199',
    '--ligne': '#8A9474', '--ligne-forte': '#6E785A', '--ligne-douce': '#5F694C',
    '--texte': '#1C2410', '--texte-clair': '#121808', '--texte-doux': '#414A33', '--texte-murmure': '#26301A', '--ocre-doux': '#5E4414',
}
ACCENTS = {
    'mousse': {'--accent': '#3E4E22', '--accent-clair': '#34431C', '--accent-lien': '#2F3D18', '--accent-vif': '#263214'},
    'rouille': {'--accent': '#8E4A3A', '--accent-clair': '#7A3E30', '--accent-lien': '#70372A', '--accent-vif': '#5C2C21'},
    'ocre': {'--accent': '#8A6A3C', '--accent-clair': '#75592F', '--accent-lien': '#6B5028', '--accent-vif': '#574020'},
}
def palette(theme):
    v = dict(BASE)
    v.update(ACCENTS[theme])
    v['--accent-rgb'] = '%d, %d, %d' % depuis_hex(v['--accent'])
    v['--accent-vif-rgb'] = '%d, %d, %d' % depuis_hex(v['--accent-vif'])
    return {'vars': v}

THEMES = {t: palette(t) for t in ['mousse', 'rouille', 'ocre']}

def bloc(theme, avec_images=True):
    p = THEMES[theme]
    l = ['\t%s: %s;' % kv for kv in p['vars'].items()]
    if avec_images:
        for var, nom in [('--img-fond', 'fond.jpg'), ('--img-cadre', 'cadre.png'), ('--img-grain', 'grain.png'), ('--img-entete', 'gravure-entete.jpg'),
                         ('--img-panneau-1', 'gravure-panneau-1.jpg'), ('--img-panneau-2', 'gravure-panneau-2.jpg'), ('--img-bandeau', 'gravure-bandeau.jpg')]:
            l.append('\t%s: url("img/%s/clair/%s");' % (var, theme, nom))
    l.append('')
    l.append('\t/* Couleurs écrites en dur dans les feuilles */')
    for hx in sorted(hexes):
        if hx in FORCES:
            l.append('\t--h-%s: %s;' % (hx, FORCES[hx]))
            continue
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

# Îlot sombre : en mode clair, l'en-tête garde sa gravure sombre et ses textes clairs (logo lisible)
sombre = {}
t = (racine / 'themes.css').read_text(encoding='utf-8')
bloc_sombre = t[t.index('{') + 1:t.index('}')]
for k, v in re.findall(r'(--[a-z0-9-]+)\s*:\s*([^;]+);', bloc_sombre):
    sombre[k] = v.strip()
ilots = []
ilot = ',\n'.join('html[data-mode="clair"] ' + i for i in ilots) + ' {\n' + '\n'.join('\t%s: %s;' % kv for kv in sombre.items() if not kv[0].startswith('--courroux'))
ilot += '\n' + '\n'.join('\t--h-%s: #%s;' % (h, h) for h in sorted(hexes)) + '\n' + '\n'.join('\t--r-%s-%s-%s: %s, %s, %s;' % (r, g, b, r, g, b) for (r, g, b) in sorted(rgbs, key=lambda x: tuple(map(int, x))))
ilot += '\n\tcolor-scheme: dark;\n}'
if not ilots:
    ilot = ''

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

/* Boîte de titre des chapitres : #919B7C, le bloc le plus foncé */
html[data-mode="clair"] .chapitre-1740 > .chapitre-tete { background-color: #919B7C; border-bottom: 1px solid var(--ligne-bloc); }

/* Filets un peu plus foncés autour des blocs foncés, pour bien les séparer */
html[data-mode="clair"] { --ligne-bloc: #78825F; }
html[data-mode="clair"] body#modernbb .chapitre-1740 .forum-dernier,
html[data-mode="clair"] body#modernbb .chapitre-1740[data-gabarit="greffe"] .forum-1740,
html[data-mode="clair"] body#modernbb .chapitre-1740[data-gabarit="terres"] .forum-1740::before,
html[data-mode="clair"] body#modernbb .chapitre-1740[data-gabarit="terres"] .forum-1740,
html[data-mode="clair"] body#modernbb .sujet-1740::before,
html[data-mode="clair"] .tuiles-1740 a,
html[data-mode="clair"] #legende-1740,
html[data-mode="clair"] #accueil-1740 .periode,
html[data-mode="clair"] #accueil-1740 .veillee,
html[data-mode="clair"] .fiche-tete-1740,
html[data-mode="clair"] #entete-1740 .entete-nav a { border-color: var(--ligne-bloc) !important; }

/* En-tête en clair : boutons comme les blocs foncés, rosette sans halo noir */
html[data-mode="clair"] #entete-1740 .entete-nav a { background: #919B7C var(--img-grain); }
html[data-mode="clair"] #entete-1740 .entete-nav a:hover { background: #868F71 var(--img-grain); }
html[data-mode="clair"] #entete-1740 .rosette-entete { filter: drop-shadow(0 0 8px rgba(45, 55, 30, 0.35)); }
html[data-mode="clair"] #entete-1740 .rosette-entete .fond-disque { fill: rgba(38, 46, 26, 0.55); }
html[data-mode="clair"] #entete-1740 .rosette-entete .anneau { stroke: #E4E8D6; }
html[data-mode="clair"] #entete-1740 .rosette-entete .trait { stroke: #F2F4EA; }

/* Contours des avatars : pâles, un peu moins que la rosette */
html[data-mode="clair"] :is(.avatar-rond-1740, img.avatar-rond-1740, #barre-1740 .barre-avatar, #panneau-comptes-1740 .pc-avatar, #panneau-journal-1740 .pj-avatar, .dernier-avatar, #presences-1740 .venue-ligne img),
html[data-mode="clair"] body#modernbb .lettre-avatar-1740 img { outline-color: #CBD1BD !important; }
html[data-mode="clair"] :is(.portrait-cadre-1740, .vp-portrait-cadre-1740) { border-color: #CBD1BD; }
html[data-mode="clair"] :is(.postbody, #preview, .balises-1740) .content .medaillon-1740,
html[data-mode="clair"] :is(.postbody, #preview, .balises-1740) .content .medaillon-1740::before,
html[data-mode="clair"] :is(.postbody, #preview, .balises-1740) .content .medaillon-1740::after { border-color: #CBD1BD; }

/* Blocs sombres du thème foncé (derniers écrits, bande des pastilles, tuiles du Grimoire,
   légende des groupes, bande du nom, saison, Veillée) : comme le titre de chapitre, #919B7C */
html[data-mode="clair"] body#modernbb .chapitre-1740[data-gabarit="greffe"] .forum-dernier,
html[data-mode="clair"] body#modernbb .chapitre-1740[data-gabarit="terres"] .forum-1740::before,
html[data-mode="clair"] body#modernbb .sujet-1740::before,
html[data-mode="clair"] #legende-1740,
html[data-mode="clair"] #accueil-1740 .periode,
html[data-mode="clair"] #accueil-1740 .veillee,
html[data-mode="clair"] .fiche-tete-1740 { background: #919B7C var(--img-grain); }
html[data-mode="clair"] .tuiles-1740 a { background: #919B7C var(--img-grain); }
html[data-mode="clair"] #accueil-1740 .periode.almanach-1740:hover { background-color: #868F71; }
html[data-mode="clair"] .tuiles-1740 a:hover { background: #868F71 var(--img-grain); }

/* Fiches du Greffe : même fond que le corps du chapitre */
html[data-mode="clair"] body#modernbb .chapitre-1740[data-gabarit="greffe"] .forum-1740 { background: var(--surface-pleine) var(--img-grain); }
html[data-mode="clair"] .fiche-tete-1740::before { display: none; }

/* Sujets : message #A1AA90, colonne de l'avatar #99A187, bande du nom #919B7C (règle plus haut) */
html[data-mode="clair"] body#modernbb .post.post-1740 { background-color: #A1AA90 !important; }
html[data-mode="clair"] body#modernbb .post-1740 .postprofile.fiche-1740 { background: #99A187 var(--img-grain) !important; background-clip: padding-box !important; }

"""
(racine / 'clair.css').write_text(css, encoding='utf-8')
print('clair.css :', len(hexes), 'couleurs hex,', len(rgbs), 'rgba')
