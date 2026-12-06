<!-- i18n source=550eca194319 -->

# Dépendances

Le paquet publié n’a aucune dépendance à l’exécution. Tout ce qui figure sur cette page
sert à construire, tester ou mesurer la bibliothèque. Rien de tout cela n’est livré dans
l’archive npm, et `npm run test:package` le vérifie.

## Outils de développement

Le paquet racine a quatorze dépendances de développement : TypeScript et
typescript-eslint, ESLint, Prettier, esbuild, Playwright, Canvas, marked et highlight.js
pour le site, et deux builds de référence figés de SSIM.js pour les tests de régression.

- Canvas décode les images de test JPEG, GIF et BMP versionnées. Garder un seul décodeur
  garantit que les pixels derrière chaque score enregistré restent les mêmes.
- TypeScript reste en 6.0.3. typescript-eslint 8.74.0 prend en charge TypeScript
  avant 6.1.
- `@types/node` reste sur la ligne Node 22, si bien que les déclarations sont vérifiées
  par rapport à la version minimale prise en charge. Les tests tournent aussi sur
  Node 24 et 26.

`npm audit` n’a signalé aucune vulnérabilité connue pour le fichier de verrouillage
racine le 2026-12-05.

## Bibliothèques comparées

Les autres bibliothèques sont installées uniquement dans des paquets privés, avec leurs
propres fichiers de verrouillage.

| Dossier                   | Contenu                                                                                              | Utilisé par                                               |
| ------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `benchmarks/libraries`    | Autres bibliothèques SSIM, ainsi que SSIM.js 3.5.0 et 4.0.1                                          | [Comparaison de vitesse](Comparison.md) et le bac à sable |
| `benchmarks/competitors`  | Bibliothèques SSIM et de différence de pixels pour les rapports enregistrés de précision et de temps | [Fidélité à la référence](Reference-fidelity.md)          |
| `benchmarks/applications` | ODiff 4.5.0, Resemble.js 5.0.0 et looks-same 10.0.1                                                  | [Étude des applications](Applications.md)                 |

`npm audit` n’a signalé aucune vulnérabilité connue pour `benchmarks/libraries` le
2026-12-05. Les deux autres dossiers enregistrent leurs audits à côté de leurs
résultats : [competitors](benchmarks/dependency-audit.json),
[applications](../benchmarks/applications/results/dependency-audit.json).

## Environnements Python facultatifs

Deux environnements Python figés servent aux scripts de recherche. Aucun n’est
nécessaire pour construire, tester ou utiliser la bibliothèque.

- `generate/reference-requirements.txt` : NumPy, SciPy et xlrd, pour exporter les
  fichiers de scores des auteurs et analyser la concordance avec les évaluations
  humaines.
- `benchmarks/competitors/python-requirements.txt` : filtres scientifiques indépendants,
  utilisés comme vérification croisée.

Aucune chaîne d’outils Rust, Go ou WebAssembly n’est nécessaire pour construire ou
utiliser SSIM.js.
