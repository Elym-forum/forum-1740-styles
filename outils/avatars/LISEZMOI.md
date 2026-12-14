# Avatars et visuels des comptes (200 × 320 et 200 × 100)

Règle : ne jamais redessiner le gabarit.

- **Avatar** : partir de `base-ancien-vide.png` (l'avatar exact de L'Ancien, rosette effacée,
  grain remis). On y superpose seulement le nouveau motif central, dans la couleur des traits
  (#C9CCB0), à l'intérieur du cercle de points (rayon d'environ 62 px autour de 100, 150).
  Exemples : `apothicaire.py`, `source.py`.
- **Visuel** : reprendre `visuel_ancien.py` (le script exact du visuel de L'Ancien) et remplacer
  seulement la rosette par le motif. Exemples : `apothicaire.py`, `source.py`, `veilleur_visuel.py`.

Dépendances : Python 3, cairosvg, Pillow, numpy (et OpenCV pour refaire la base).
Les scripts se lancent depuis ce dossier.
