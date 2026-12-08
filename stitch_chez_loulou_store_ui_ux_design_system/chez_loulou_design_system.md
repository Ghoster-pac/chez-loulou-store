---
name: "Chez LouLou — Design System"
description: "Système visuel éditorial, chaleureux et accessible pour la boutique e-commerce multi-catégories Chez LouLou (Côte d'Ivoire & International)."
---

## Overview

Chez LouLou est une boutique e-commerce polyvalente, moderne, premium et accueillante, pensée d'abord pour la Côte d'Ivoire (Abidjan et livraison nationale) avec une ambition internationale. Le système visuel marie la chaleur d'un fond crème lumineux à la profondeur d'un vert forêt statutaire, ponctué d'accents rose corail, violet créatif et or solaire.

- **Style directeur :** Éditorial chaleureux & Commerce moderne — typographie serif expressive pour les titres, sans-serif géométrique très lisible pour les prix et fiches produits, surfaces crème aérées et hiérarchie nette.
- **Public cible :** Clientèle urbaine exigeante (mode, beauté, maison, enfance) sur mobile et ordinateur, ainsi que l'équipe d'administration e-commerce.
- **Règles impératives (Do's & Don'ts) :**
  - **À faire :** Utiliser le fond crème (`light-surface`) comme toile principale, réserver le vert profond (`light-primary`) aux actions principales et à l'ancrage de marque, et utiliser le rose, le violet et l'or comme accents mesurés (badges, promotions, états).
  - **À ne pas faire :** Ne jamais utiliser de dégradés violet-bleu génériques, ne jamais placer de texte blanc sur l'or (`#F4B942`) ou le rose clair (`#E86B83`) sans vérifier le contraste (utiliser un texte sombre sur l'or et le crème), et ne jamais utiliser `backdrop-blur` sur des cartes produits contenant du texte dense.

## Colors

La palette conserve les cinq couleurs identitaires de Chez LouLou tout en les complétant par des rôles sémantiques conformes WCAG AA (contraste minimum 4,5:1 pour le texte courant).

- **Vert profond (`vert-profond` / `light-primary`) :** Couleur d'ancrage statutaire, utilisée pour les boutons principaux, la barre d'annonce et les titres forts.
- **Crème (`creme-loulou` / `light-surface`) :** Toile de fond chaleureuse et accueillante, complétée par des cartes blanc pur (`surface-container-lowest`) pour détacher les photographies produits.
- **Rose (`rose-loulou`), Violet (`violet-loulou`) et Or (`or-loulou`) :** Accents de marque pour les catégories, promotions, favoris, badges « Nouveau » ou « Coup de cœur » et notes étoiles.
- **États sémantiques :** Réservés exclusivement aux retours d'interface (succès de commande, alerte de stock faible, erreur de paiement ou rupture).

```yaml
colors:
  vert-profond: "#254B43"
  rose-loulou: "#E86B83"
  violet-loulou: "#8B5CF6"
  or-loulou: "#F4B942"
  creme-loulou: "#FFF4E8"
  success: "#1B6B4A"
  on-success: "#FFFFFF"
  success-container: "#D2F4E3"
  on-success-container: "#0B3B27"
  warning: "#8A5300"
  on-warning: "#FFFFFF"
  warning-container: "#FFE8C2"
  on-warning-container: "#3D2200"
  light:
    primary: "#254B43"
    on-primary: "#FFFFFF"
    primary-container: "#C2EBE0"
    on-primary-container: "#0E372F"
    secondary: "#A43750"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFD9DD"
    on-secondary-container: "#660224"
    tertiary: "#5516BE"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#E9DDFF"
    on-tertiary-container: "#23005C"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#690005"
    background: "#FFF4E8"
    on-background: "#1A1C1B"
    surface: "#FFF4E8"
    surface-dim: "#EBE1D5"
    surface-bright: "#FFF9F2"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FAEFE3"
    surface-container: "#F5E8DA"
    surface-container-high: "#EBE1D5"
    surface-container-highest: "#E2D7CA"
    on-surface: "#1A1C1B"
    surface-variant: "#DCE4E1"
    on-surface-variant: "#414846"
    outline: "#717976"
    outline-variant: "#C0C8C5"
    inverse-surface: "#254B43"
    inverse-on-surface: "#FFF4E8"
    inverse-primary: "#A6CFC4"
  dark:
    primary: "#A6CFC4"
    on-primary: "#0E372F"
    primary-container: "#254B43"
    on-primary-container: "#FFFFFF"
    secondary: "#FFB2BD"
    on-secondary: "#660224"
    secondary-container: "#851F39"
    on-secondary-container: "#FFD9DD"
    tertiary: "#D0BCFF"
    on-tertiary: "#23005C"
    tertiary-container: "#5516BE"
    on-tertiary-container: "#E9DDFF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#121716"
    on-background: "#F1EFEA"
    surface: "#121716"
    surface-dim: "#0E1211"
    surface-bright: "#2A3230"
    surface-container-lowest: "#0C100F"
    surface-container-low: "#181E1C"
    surface-container: "#1E2624"
    surface-container-high: "#27312E"
    surface-container-highest: "#323D3A"
    on-surface: "#F1EFEA"
    surface-variant: "#414846"
    on-surface-variant: "#C0C8C5"
    outline: "#8B928F"
    outline-variant: "#414846"
    inverse-surface: "#FFF4E8"
    inverse-on-surface: "#1A1C1B"
    inverse-primary: "#254B43"
```

## Typography

L'association typographique repose sur **Playfair Display** pour l'expression éditoriale des titres, **Raleway** pour la clarté géométrique des descriptions, prix et formulaires, et **Source Code Pro** pour les références SKU, numéros de suivi de commande et montants techniques. Tous les montants en FCFA et indicateurs chiffrés utilisent `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Raleway"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Raleway"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Raleway"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Raleway"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Raleway"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Raleway"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

La mise en page s'appuie sur une grille fluide à 4 colonnes sur mobile (`< 640px`), 8 colonnes sur tablette (`768px`) et 12 colonnes centrées (`max-width: 1280px`) sur ordinateur. L'échelle d'espacement suit un multiple strict de `4px` / `8px` afin de garantir l'alignement vertical des cartes produits, des filtres et des tableaux d'administration.

- **Navigation boutique :** Barre d'annonce compacte, en-tête fixe avec logo, recherche centrale, accès compte, favoris et panier avec compteur. Sur mobile, menu tiroir + barre de recherche accessible dès l'ouverture.
- **Navigation administrateur :** Barre latérale persistante (`260px` sur desktop, tiroir sur mobile) séparée visuellement de la boutique publique.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

La profondeur repose d'abord sur les **couches tonales** : le fond crème (`light-surface`) accueille des cartes produits blanc pur (`light-surface-container-lowest`) ou crème doux (`light-surface-container-low`), soulignées par des bordures discrètes (`light-outline-variant`). Les tiroirs (panier latéral, filtres mobiles) et modales utilisent une ombre ambiante douce teintée de vert profond à faible opacité.

## Shapes

Les formes combinent une élégance éditoriale et une douceur accueillante : les cartes produits et visuels adoptent un arrondi moyen (`12px` à `16px`), tandis que les boutons d'action principaux et pastilles de catégories utilisent un arrondi complet (`9999px`) ou généreux (`12px`) pour inviter au toucher sur mobile.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Les animations sont discrètes, fluides et respectent `prefers-reduced-motion`. Seules les propriétés `transform`, `opacity` et `color` sont animées. Les survols de cartes produits appliquent un léger zoom sur l'image (`scale(1.03)`) sans jamais déplacer la grille.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Ton de voix :** Chaleureux, clair, raffiné et serviable — jamais familier ni froidement technique.
- **Casse et libellés :** Casse de phrase (*Sentence case*) pour les titres et boutons. Les actions portent des verbes précis (*« Ajouter au panier »*, *« Finaliser ma commande »*, *« Suivre mon colis »*).
- **États vides, chargement et erreurs :** Chaque état vide propose une sortie utile (*« Votre panier est vide — Découvrir les nouveautés »*). Les ruptures de stock affichent clairement *« Rupture de stock »* avec une option d'alerte de réapprovisionnement.
- **Devises et formats :** Prix affichés en **FCFA** avec séparateur d'espace insécable (`24 500 FCFA`), prêts pour une bascule multi-devises (EUR / USD) à l'international. Moyens de paiement adaptés à la Côte d'Ivoire (Wave, Orange Money, MTN Moov, Carte bancaire).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
