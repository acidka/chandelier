# Chandelier: Fonctionnalités

[← README](../../../README.fr.md) · [Version anglaise](../../features.md)

- **Rapide.** Un processus passerelle qui reste ouvert et un runtime d'aide chargé une fois dans Illustrator ; chaque
  appel n'envoie qu'une commande et ses arguments. `batch` exécute jusqu'à 1 000 étapes en un aller-retour.
- **Boucle courte.** Créer le document, un lot de nuances et de styles, un lot de contenu, une vérification
  (`preview {reference, preflight: true}`), une finition (`documents save {export: [...]}`) : environ huit appels à
  Illustrator par page.
- **Toute la puissance quand les outils ne suffisent pas.** `run_script` exécute de l'ExtendScript avec une bibliothèque
  d'aides (`AIA.text`, `AIA.swatch`, `AIA.at(artboard, …)` …), des constructeurs `.jsx` réexécutables avec arguments et
  des recettes prêtes (mois de calendrier, planche d'étiquettes, carte de visite, charte graphique, pastilles de couleur, codes EAN-13 / QR lisibles).
- **Il regarde son travail.** `preview` renvoie l'image d'un plan de travail, d'objets ou d'une zone. Avec une image de
  référence, il indique de combien le contenu est décalé ou mis à l'échelle et liste chaque différence (déplacé et de
  combien, manquant, en trop ou modifié) avec les objets concernés. Il examine aussi lui-même images et PDF (taille,
  zoom avec grille de coordonnées, échantillons de couleur) : pas besoin d'installer des bibliothèques d'image Python. Dans les clients qui affichent les MCP
  Apps, l'aperçu apparaît aussi à côté du chat, avec des boutons preflight et export.
- **De l'image au vecteur.** `scene` lit une image (ou une partie), trouve ses encres et ses zones, ajuste une seule fois
  chaque bord partagé et construit des formes modifiables empilées, avec nuances globales, en une seule étape
  d'annulation ; retouches (fusionner, recolorer, supprimer, texte, dégradés) et une passe `refine` qui compare le
  résultat à l'image. Sur le
  [benchmark public de PerfectVector](../../research/benchmarks.md#2k-scene-on-perfectvectors-tracer-benchmark--2026-11-28)
  (8 images, 2026-12-31) : 7 399 points d'ancrage et 99,17 % de pixels identiques en 0.12, contre 98,81 % en 0.8 et 19 118 et 96,82 % en
  0.6 (PerfectVector : 7 751, 99,13 %). Pensé pour l'illustration organique ; mises en page et textes restent construits
  à partir de mesures.
- **Prêt pour l'impression.** Documents CMJN avec vrai fond perdu, nuances globales quadri et tons directs, styles de
  paragraphe et de caractère, export PDF/X-4 avec zones de rognage et de fond perdu exactes et profils de sortie
  (FOGRA39, GRACoL…), grossi/maigri automatiques (Trap d'Illustrator) et noir en surimpression, conversion de couleur. `preflight` vérifie l'essentiel (RVB dans du CMJN, polices
  manquantes, texte en excès, filets trop fins, images basse résolution, blanc en surimpression, noir en défonce, bords sans grossi, encrage total, tracés de découpe et formes de finition, petit texte en réserve, zone de sécurité et plis, tons qui ne s'impriment pas…) et peut contrôler des
  règles de marque.
- **Imprimés bien préparés.** Exigences pour 34 produits — cartes de visite, cartes postales, flyers, papier
  à en-tête, brochures, dépliants trois et deux volets, affiches, roll-ups, bâches, calendriers, autocollants, planches
  d'autocollants, étiquettes en rouleau, accroche-portes, chevalets de table, couvertures dos carré collé : format, fond perdu, zone de sécurité, ppi, plis, nombre de pages — et un appel
  qui prépare tout : plans de travail nommés, repères non imprimables (zone de sécurité, plis, dos, zone wire-o,
  œillets, base masquée) et un tracé de découpe `CutContour`, au besoin en contour autour du visuel.
- **Production en série.** `data_merge` remplit un gabarit depuis un CSV ou un JSON (`{{name}}` dans n'importe quel
  texte, photos et couleurs remplacées, parties facultatives) : un plan de travail par ligne, des planches en
  imposition ou un PDF/PNG par ligne. `batch {files}` applique les mêmes étapes à tout un dossier.
  `swatches {recolor}` aligne chaque couleur sur la palette de la marque, y compris depuis une bibliothèque `.ase`.
  Sans agent : `npx chandelier-mcp run job.json` lance un travail enregistré depuis un script ou la CI, avec des codes de sortie.
- **Effets et plus.** Effets dynamiques modifiables (ombre portée, lueur, angles arrondis, flou, déformation…),
  fondus par masque d'opacité, symboles, vectorisation d'image. Le texte arabe, hébreu et indien est composé correctement tout seul.
- **Mise en page et remise.** Tabulations avec points de suite, texte qui se poursuit dans plusieurs blocs, images à relier
  de nouveau et `documents {action: "package"}` : un dossier pour l'imprimeur avec le fichier, ses liens et un rapport.
  Plusieurs agents peuvent travailler en même temps, chacun dans son document (`doc` à chaque appel).
- **Sûr par conception.** Ne lance jamais Illustrator sans qu'on le demande, ne touche jamais à un document qu'il n'a pas
  créé ou qu'on ne lui a pas demandé de modifier, retire ce qu'un appel raté a créé, relance les erreurs passagères
  d'Illustrator et explique plantages et délais dépassés en termes simples.
- **À vos côtés** *(depuis la 0.5 ; plus expérimental depuis la 0.9)*. Le [panneau Chandelier](panel.md) met un chat dans
  Illustrator : sélectionnez quelque chose, écrivez « mets ça en rouge », et l'agent change exactement cela.
- **Pensé pour les agents.** Réponses compactes, conventions envoyées une fois dans les instructions du serveur, erreurs
  qui disent quoi faire ensuite et dix prompts prêts (commandes slash dans les clients qui les affichent) : refaire un design, produits
  imprimés, calendriers, étiquettes, codes-barres, fusion de données, preflight, grossi-maigri, export. Les erreurs portent un `code` stable, ce qui a déjà
  tourné (une nouvelle tentative est-elle sûre ?) et l’appel suivant ; les outils en lecture seule sont marqués pour que
  le client les autorise sans demander. Pour les pipelines : un id d’appel pour chaque script et batch (`status {call}`
  après un timeout), `key` pour n’exécuter un appel qu’une fois, `batch {expect_doc}` pour vérifier d’abord le document.

<a id="what-you-can-ask"></a>
## Que demander

> Recrée l'affiche de `poster.png` en document CMJN A3 modifiable avec 3 mm de fond perdu, avec des nuances globales et
> des styles de paragraphe, et exporte un PDF/X-4.

> Prépare une brochure A5 de 16 pages et un autocollant rond découpé avec notre logo, prêts pour l'imprimeur.

> Fais un calendrier mural 2027 : 12 pages A4 à l'italienne, semaine commençant le lundi, numéros de semaine ISO,
> week-ends en rouge.

> Vérifie le document ouvert avant impression, corrige toutes les erreurs et dis-moi ce que tu as changé.

> Remplace partout la couleur de la marque par `cmyk(100, 60, 0, 10)` et exporte un aperçu PNG de chaque plan de travail.

> Crée un certificat pour chaque ligne de `attendees.csv` et exporte un PDF par personne, à son nom.

> Ouvre chaque `.ai` de `~/jobs/spring`, aligne toutes les couleurs sur les nuances de `brand.ase` et enregistre des
> copies dans `~/jobs/out`.

<a id="tools"></a>
## Outils

36 outils (37 avec le panneau : `events`) ; chaque outil qui modifie un document peut aussi être une étape de `batch`.

| Groupe | Outils |
|-------|-------|
| Session et documents | `status` · `configure` · `documents` · `document_info` · `history` |
| Inspecter | `find_items` · `get_items` · `get_tree` · `selection` · `fonts` |
| Créer | `create_text` · `create_shape` · `create_path` · `place` · `scene` (image → formes vectorielles) |
| Modifier | `edit_text` · `modify_items` · `transform_items` · `duplicate_items` · `arrange_items` · `align_items` · `path_ops` · `delete_items` |
| Structure, couleur et effets | `layers` · `artboards` · `swatches` · `styles` · `effects` |
| Construire | `batch` (aussi sur de nombreux fichiers) · `run_script` · `data_merge` · `menu_command` · `symbols` |
| Voir, vérifier, exporter | `preview` · `preflight` · `export` |
| Mode panneau uniquement | `events` — ce que vous sélectionnez et écrivez dans le [panneau](panel.md) ; réponses dans le panneau |

Coordonnées dans tous les outils : `[x, y, w, h]` depuis le coin supérieur gauche du plan de travail, y vers le bas,
dans les unités de la session (pt, mm, in ou px). Catalogue complet : [plan § 6](../../plan.md#6-tool-catalogue) ; paramètres, réponses et exemples de requête/réponse de chaque outil : [API reference](../../api/README.md) ;
comment les agents doivent les utiliser : [agent guide](../../agent-guide.md).

<a id="why"></a>
## Pourquoi

Piloter Illustrator depuis un agent imposait un choix : écrire des fichiers ExtendScript (rapide, mais à l'aveugle et
fastidieux) ou appeler un serveur MCP outil par outil (pratique, mais des centaines d'appels lents). Chandelier fait les
deux : outils typés, lots et scripts complets sur une connexion rapide, plus les fonctions d'impression dont les vrais
travaux ont besoin.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="../../assets/readme/speed-light.svg" width="100%">
</picture>

Mesuré avec de nouveaux agents Claude sur les mêmes travaux (2026-11-22, Illustrator 29.1, Apple M1) :

| Travail | Fichiers ExtendScript | [ie3 MCP](https://github.com/ie3jp/illustrator-mcp-server) | **Chandelier** |
|-----|-------------------:|-----------------------:|---------------:|
| **Recréer un design à partir d'une image** — durée | 2,5 min | 5,0 min | **1,2 min** |
| appels · jetons d'entrée | 16 · 0,81 M | 103 · 3,21 M | **11 · 0,42 M** |
| **Calendrier de 12 pages à partir d'une capture** — durée | 2,7 min | 21,4 min | **2,0 min** |
| appels · jetons d'entrée | 17 · 0,94 M | 365 · 13,3 M | **17 · 0,78 M** |
| **Coût par appel** | ~150 ms | ~330 ms | **~5 ms** |

Tous les fichiers Chandelier ont obtenu 9–10 sur 10 aux grilles de qualité, avec nuances globales, styles de
paragraphe et vrai fond perdu. Méthodes, toutes les exécutions et réserves : [benchmarks](../../research/benchmarks.md).
