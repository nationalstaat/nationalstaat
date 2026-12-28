<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/profile-dark.svg">
  <img src="assets/profile-light.svg" width="100%" alt="Bandeau d’Orpheus, développeur web indépendant (nationalstaat) : des applis web et des outils pour le bureau et le terminal qui gardent vos données chez vous. Projets présentés : Paperforge, studio PDF local-first dans le navigateur ; Loopin, éditeur GIF local en React et WebAssembly ; FanCtl, contrôle des ventilateurs en Rust et C++ ; chronos, chronomètre et minuteur en C11 ; Oramail, boîte mail temporaire pour Windows ; Portfolio 2026, sculptures 3D en WebGL. Suivent l’activité GitHub des douze derniers mois, la répartition des langages et la stack.">
</picture>

<p align="center">
  <a href="https://nationalstaat.github.io/Portfolio-2026/"><strong>Portfolio 2026 ↗</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://paperforge.wasmer.app/">Essayer Paperforge ↗</a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://nationalstaat.github.io/Loopin/">Essayer Loopin ↗</a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="#contact">Me contacter ↗</a>
</p>

Je développe des applications web et des outils pour le bureau et le terminal, avec une règle simple : le logiciel tourne sur votre machine et vos données y restent. Dans **Paperforge**, on crée, modifie et exporte des PDF vectoriels sans qu’aucun document ne quitte le navigateur. Dans **Loopin**, on fabrique un GIF et on vérifie son poids avant de l’exporter, en local. Le reste suit la même idée, jusqu’au contrôle des ventilateurs du PC avec **FanCtl** et au chronomètre en ligne de commande **chronos**.

## Projets

| Projet | Ce qu’il fait | Stack | Lien |
| --- | --- | --- | --- |
| **[Paperforge](https://github.com/nationalstaat/paperforge)** | Studio PDF complet dans le navigateur : créer, importer, modifier et exporter des documents vectoriels, sans envoi de fichiers. | React · TypeScript · Konva · pdf-lib · IndexedDB | [Essayer ↗](https://paperforge.wasmer.app/) |
| **[Loopin](https://github.com/nationalstaat/Loopin)** | Éditeur GIF local : découper une vidéo ou assembler des photos, contrôler le poids avant l’export. | React · TypeScript · C++ · WebAssembly · Vite | [Essayer ↗](https://nationalstaat.github.io/Loopin/) |
| **[FanCtl](https://github.com/nationalstaat/FanCtl)** | Pilote les ventilateurs du PC sous Windows et Linux : mode auto, manuel ou courbe sur mesure. | Rust · egui · C++ · Super I/O · NVML · hwmon | [Télécharger ↗](https://github.com/nationalstaat/FanCtl/releases/latest) |
| **[chronos](https://github.com/nationalstaat/chronos)** | Chronomètre, minuteur et historique dans le terminal : un seul binaire C11, zéro dépendance, moins de 100 Ko. | C11 · TUI · Windows · Linux · macOS | [Voir le dépôt ↗](https://github.com/nationalstaat/chronos) |
| **[Oramail](https://github.com/nationalstaat/oramail)** | Boîte de réception temporaire pour Windows, appuyée sur Mail.tm, avec thèmes et comptes multiples. | Electron · TypeScript · SQLite · Mail.tm | [Voir le dépôt ↗](https://github.com/nationalstaat/oramail) |
| **[Portfolio 2026](https://github.com/nationalstaat/Portfolio-2026)** | Vitrine personnelle en français : sculptures de verre interactives rendues en shaders. | Vite · Three.js · GLSL | [Visiter ↗](https://nationalstaat.github.io/Portfolio-2026/) |

## Comment je travaille

- **Local-first** — les documents, les médias et les réglages restent sur votre machine ; quand un traitement peut se faire dans l’onglet, il s’y fait.
- **Open source** — le code des six projets est public ; Paperforge et Loopin sont sous licence MIT et se lisent comme des applications complètes, pas des démos.
- **Du navigateur au métal** — TypeScript et Vite pour le web, C, C++ et Rust quand il faut parler directement au matériel ou tenir dans un binaire minuscule.

## Stack

| | |
| --- | --- |
| **Web** | TypeScript · React · Next.js · Vite · Tailwind CSS · Konva · Three.js · GLSL · Node.js · Express |
| **Données** | PostgreSQL · SQLite · IndexedDB (Dexie) · pdf-lib |
| **Bureau & natif** | Electron · Rust · egui · C11 · C++ · WebAssembly · Python · PySide6 |
| **Outils** | Git · GitHub Actions · Linux · Windows · Bash |

## Activité

Le bloc « Activité GitHub » du bandeau (contributions des douze derniers mois, dépôts publics, langages) est généré à partir de l’API GraphQL et **remis à jour toutes les heures** par GitHub Actions. Le script [`scripts/build-profile.mjs`](scripts/build-profile.mjs) lit les statistiques, compose les deux variantes du bandeau et les publie dans `assets/` ; tout le texte du bandeau est vectorisé en tracés, aucune police externe n’est nécessaire pour l’afficher.

## Contact

Un projet en tête, une question ou une idée de collaboration ? Écrivez-moi à **[webdevorpheus@gmail.com](mailto:webdevorpheus@gmail.com)** ou retrouvez-moi sur Discord sous le pseudo **`nationalstaat`**.

<p align="center"><sub>Conçu et codé en France · bandeau généré avec Node.js, fontkit et 22 logos open source</sub></p>
