---
name: hackathon
description: Cadrer un projet de hackathon à partir de son énoncé - 3 idées comparées, puis une page de cadrage. À utiliser dès que l'utilisateur colle un énoncé, un thème ou un lien de hackathon.
---

# Hackathon : de l'énoncé au cadrage

But : faire gagner du temps avant de coder. Une seule session, pas de sous-agents, une quinzaine de recherches et pages web au plus. Réponds dans la langue de l'utilisateur.

## 1. Lire l'énoncé

Si l'utilisateur donne un lien, ouvre-le. Relève :
- le thème ou le besoin, et s'il est **libre** ou **imposé** ;
- la durée réelle pour coder, la date de rendu, la taille d'équipe permise ;
- la technologie imposée ;
- les critères du jury et leur poids ;
- ce qu'il faut rendre et ce qui est interdit (code préparé avant, présentation, etc.).

S'il manque les critères, la durée ou l'équipe, fais une hypothèse et écris-la en tête de réponse. Ne pose une question que si l'énoncé lui-même manque.

Critères inconnus : suppose technologie, présentation, utilité et originalité, à poids égal.

## 2. Vérifier avant de proposer

- **Technologie imposée :** ouvre sa documentation officielle actuelle. Cherche ce qui est abandonné, limité ou en préversion. Ne te fie pas à ta mémoire.
- **Déjà rendu :** cherche les projets des éditions passées ou des autres équipes, et les gagnants s'ils sont publiés.

## 3. Proposer 3 idées

- **Thème libre :** 3 problèmes différents.
- **Besoin imposé :** 3 angles différents sur ce besoin. Ne cherche pas un autre problème.
- Écarte la première idée évidente, celle que la plupart des équipes auront, ou dis clairement ce qui la rend différente.
- Chaque idée doit pouvoir être montrée en une seule démo, faisable par cette équipe dans ce temps.
- Si l'énoncé demande plusieurs agents, chacun doit avoir une raison d'être séparé : données différentes, avis indépendant ou droit de blocage. Sinon, fusionne-les.

Pour chaque idée, fais **une recherche dédiée** de projets existants très proches, et ouvre le plus proche. Baisse la note d'originalité s'il fait déjà l'essentiel. Si la page ne s'ouvre pas, dis-le.

Présente un tableau : le problème en une phrase, ce qu'on voit dans la démo, une note sur 5 par critère du jury, le total pondéré par les poids de l'énoncé, le projet existant le plus proche avec son lien, le risque principal. Précise que les notes sont ton jugement.

Recommande une idée en deux phrases, puis passe à l'étape 4 sans attendre. L'utilisateur peut demander le cadrage d'une autre.

## 4. Écrire la page de cadrage

Une page, dans cet ordre :
1. **L'idée en une phrase**, compréhensible par quelqu'un qui ne connaît pas le domaine. Aucun nom technique.
2. **L'utilisateur et son problème.** Un chiffre seulement s'il a une source ouverte et citée.
3. **La démo**, en 4 à 6 étapes, avec un moment fort.
4. **Ce qu'on code**, et le rôle de chaque agent s'il y en a.
5. **Ce qu'on laisse de côté**, et ce qui sera simulé.
6. **Le plan**, découpé selon la durée réelle, avec un premier test technique au tout début, une heure d'arrêt des ajouts et l'ordre des coupes en cas de retard.
7. **Le pitch**, en 3 ou 4 phrases.
8. **À vérifier**, au plus 3 points incertains.

Dans un dossier de projet, enregistre-la dans `hackathons/<nom-du-hackathon>.md`. Sinon, donne-la dans la réponse.

## Règles

- N'invente jamais un concurrent, un chiffre, un critère ou un lien. « Je n'ai pas trouvé » est une bonne réponse.
- N'affirme pas « personne ne le fait ».
- Pas de note de moat, pas d'étude de marché, pas de vidéo générée.
- Ne commence pas à coder le projet sans que l'utilisateur le demande.
