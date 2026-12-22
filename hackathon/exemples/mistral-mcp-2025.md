# Exemple : hackathon MCP de Mistral (13 et 14 septembre 2025)

Énoncé : [règles copiées par un participant](https://glama.ai/mcp/servers/@bparpette/MistralHackathonMCP/blob/1964845ce7216da4a75ddff02fac6c85aeee25df/doc/regleHackathon.md). Il fallait créer un ou plusieurs outils branchés sur Le Chat, l'assistant de Mistral (serveurs MCP). Thème libre, du samedi 9 h au dimanche 12 h, 5 personnes au plus, rien de préparé avant. À rendre : une vidéo d'une minute, pas de présentation.

Jury : démo 50 %, impact 25 %, créativité 15 %, pitch 10 %.

**Hypothèse :** équipe de 2 personnes.

## Les 3 idées

Les notes sur 5 sont mon jugement.

| | Chasse au trésor | Courrier clair | État des lieux |
|---|---|---|---|
| Problème | Un parent veut occuper des enfants chez lui, sans rien préparer | On ne comprend pas une lettre officielle ni sa date limite | Locataire et propriétaire ne sont pas d'accord sur les dégâts |
| Ce qu'on voit | On scanne un objet dans la salle, l'histoire avance | Une lettre devient une liste d'actions datées | Deux photos, les différences entourées |
| Démo (50 %) | 5 | 4 | 3 |
| Impact (25 %) | 2 | 4 | 4 |
| Créativité (15 %) | 3 | 2 | 3 |
| Pitch (10 %) | 5 | 4 | 4 |
| **Total pondéré** | **3,95** | **3,70** | **3,35** |
| Projet proche | [Scavenge.rs](https://mcpservers.org/servers/scavenge-rs-create-free-scavenger-hunt) crée des chasses au trésor (page non ouverte) | [French Admin MCP](https://mcpservers.org/fr/servers/thomasgorisse/french-admin-mcp), 16 outils pour l'administration française | [Edouard](https://www.appvizer.fr/construction/agence-immobiliere/edouard) produit déjà un rapport comparatif |
| Risque | Utilité jugée faible | Idée attendue | La doc de Mistral ne dit pas si les images passent |

**Je recommande la chasse au trésor.** La démo compte pour la moitié de la note, et le jury peut y jouer lui-même.

# Cadrage : la chasse au trésor

**L'idée en une phrase.** Tu décris ta maison et l'âge des enfants, et Le Chat invente une chasse au trésor puis la fait vivre en direct.

**L'utilisateur et son problème.** Un parent qui veut une activité tout de suite, avec ce qu'il a chez lui. Je n'ai pas cherché de chiffre sur ce besoin.

**La démo**
1. On dit à Le Chat : « 4 enfants de 7 ans, un salon, une cuisine, thème pirates. »
2. Il invente l'histoire et prépare 4 étiquettes à scanner.
3. On colle les étiquettes sur des objets de la salle.
4. **Moment fort :** un membre du jury scanne une étiquette et reçoit son énigme.
5. Il se trompe, et on demande à Le Chat un indice adapté.
6. Il trouve le trésor.

**Ce qu'on code**
- Un outil relié à Le Chat, avec trois actions : créer la chasse, voir où en sont les joueurs, donner un indice.
- Une page mobile ouverte par l'étiquette, qui affiche l'énigme et vérifie la réponse.
- Une petite base qui retient la progression.

**Ce qu'on laisse de côté.** Les comptes, le paiement, plusieurs parties à la fois, la reconnaissance d'objets en photo.

**Le plan (27 h)**

| Quand | Résultat |
|---|---|
| Samedi 9 h - 11 h | Le Chat appelle un outil vide en ligne. Sinon, on simplifie tout de suite |
| 11 h - 16 h | Une chasse complète, sans décor |
| 16 h - 22 h | Indices, page mobile soignée. **À 22 h, on n'ajoute plus rien** |
| Dimanche 8 h - 10 h | 5 parties d'essai et corrections |
| 10 h - 12 h | Vidéo d'une minute, rendu |

En cas de retard, on coupe le suivi des joueurs, puis les indices adaptés. On garde le scan en direct.

**Le pitch.** « Il pleut, quatre enfants tournent en rond. Je décris mon salon à Le Chat, et dix minutes plus tard ils cherchent un trésor. Scannez l'étiquette devant vous : vous êtes le prochain joueur. »

**À vérifier**
- Le serveur doit être en ligne en HTTPS et répondre correctement à Le Chat ([documentation](https://docs.mistral.ai/vibe/work/connectors/mcp-connectors)).
- Ce que Scavenge.rs fait exactement.
- Je n'ai pas trouvé la liste des gagnants de cette édition.
