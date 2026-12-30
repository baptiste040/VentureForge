---
name: hackathon
description: Cadrer un projet de hackathon à partir de son énoncé - 3 idées comparées, puis une page de cadrage. À utiliser dès que l'utilisateur colle un énoncé, un thème ou un lien de hackathon.
---

# Hackathon : de l'énoncé au cadrage

But : faire gagner du temps avant de coder. Une seule session, pas de sous-agents. Réponds dans la langue de l'utilisateur.

La réponse se lit en 5 minutes : **900 mots au plus avant l'annexe, 500 mots au plus dans l'annexe**, code non compté. Les recherches servent à décider, pas à être racontées.

## 1. Chercher, en trois vagues

Budget : une douzaine de recherches et 25 pages environ. Dans chaque vague, lance toutes les recherches et ouvertures de pages **en même temps**, pas une par une. N'ouvre pas deux fois la même page : pose toutes tes questions d'un coup. Ouvre les pages au lieu de te fier aux extraits.

**Vague 1, le concours.** Ouvre la page, puis le règlement, la FAQ, les dates, les ressources, les annonces et la liste des projets déjà déposés, s'ils existent. Relève :
- le thème, **libre** ou **imposé**, et la technologie imposée ;
- la durée réelle pour coder, la date et l'heure de rendu, la taille d'équipe, qui peut participer ;
- les critères du jury et leur poids, et ce que le jury dit vouloir ;
- ce qu'il faut rendre, dans quelle langue, et ce qui est interdit ;
- les accès à demander (comptes, crédits, clés), leur délai réel et les périodes sans réponse.

S'il manque les critères, la durée ou l'équipe, fais une hypothèse et écris-la. Critères inconnus : technologie, présentation, utilité et originalité, à poids égal. Ne pose une question que si l'énoncé lui-même manque.

**Vague 2, les idées.** Trouve d'abord 5 ou 6 idées sans chercher. Cherche ensuite les concurrents **dans ce concours**, même si sa galerie est fermée : beaucoup d'équipes publient leur dépôt GitHub avant la fin. Pour chaque idée, une recherche en anglais qui **décrit le projet comme le ferait son dépôt** (nom du concours, ce que fait le projet, pour qui, « github repository »), en mode de recherche approfondi s'il existe : le nom du concours seul ne ramène que des tutoriels. Élimine les idées déjà prises ; si tu en changes, refais cette recherche pour la nouvelle. Gardes-en 3, puis fais **une recherche dédiée** par idée hors du concours, en mode normal, et ouvre le projet existant le plus proche. S'il fait déjà l'essentiel, change d'idée ou baisse la note d'originalité. Si la page ne s'ouvre pas, dis-le.

**Vague 3, le point technique le plus incertain** de l'idée retenue, et seulement celle-là. Ouvre sa documentation officielle ou son code. Vérifie que ce que tu comptes utiliser existe, sous ce nom, agit au bon moment, et n'est ni abandonné, ni payant sans que tu le dises. Sinon, change le plan ou l'idée.

Arrête-toi dès qu'une page de plus ne changerait ni le choix ni le plan.

## 2. Choisir

- **Thème libre :** 3 problèmes différents. **Besoin imposé :** 3 angles différents sur ce besoin.
- Écarte l'idée que la plupart des équipes auront, ou dis ce qui la rend différente.
- Une idée se montre en une seule démo et tient dans les heures réelles de cette équipe. Son cœur dépend d'un seul point technique incertain. Elle n'attend ni partenaire, ni données, ni accès que l'équipe n'a pas.
- Si l'énoncé demande plusieurs agents, chacun a une raison d'être séparé : données différentes, avis indépendant ou droit de blocage. Sinon, fusionne-les.

## 3. Écrire la réponse

Dans cet ordre. Phrases courtes, chaque information une seule fois.

1. **La recommandation**, en 2 phrases, compréhensible par quelqu'un qui ne connaît pas le domaine. Puis ce qui te ferait changer d'avis, en 1 phrase.
2. **À régler aujourd'hui** : 3 points au plus, seulement ce qui peut bloquer (éligibilité, accès, date).
3. **Les 3 idées**, dans un tableau aux cellules de 15 mots au plus : problème, démo, une note sur 5 par critère du jury, total pondéré, une phrase sur ce qui fait gagner ou perdre l'idée, existant le plus proche avec son lien, faisabilité, risque principal. Précise que les notes sont ton jugement.
4. **L'utilisateur et son problème**, en 2 ou 3 phrases. Un chiffre seulement s'il a une source ouverte et citée.
5. **La démo**, en 4 ou 5 étapes d'une ligne, avec un moment fort.
6. **Ce qu'on code** : un schéma de quelques lignes, les technologies, ce qui est simulé, ce qu'on laisse de côté.
7. **La première séance** : les commandes pour démarrer, puis un seul test, celui du point le plus incertain, avec le résultat chiffré qui dit si on continue et la solution de repli.
8. **Le plan** : 4 à 6 lignes avec un résultat vérifiable, l'heure d'arrêt des ajouts, l'ordre des coupes en cas de retard.
9. **Le pitch**, en 3 phrases, dans la langue du rendu.

**Annexe**, pour coder et vérifier :
- les noms exacts des fonctions, réglages ou messages à utiliser, avec leur documentation ;
- la structure des données et une seule esquisse de code, annoncée comme non exécutée si c'est le cas ;
- les autres règles utiles du concours, une ligne chacune ;
- les idées écartées parce que déjà prises dans ce concours, avec le lien du projet, en disant si tu n'as lu que son résumé ;
- au plus 3 points incertains.

Avant de répondre, relis : enlève ce qui ne change ni une décision ni une ligne de code.

Dans un dossier de projet, enregistre la réponse dans `hackathons/<nom-du-hackathon>.md`. L'utilisateur peut demander le cadrage d'une autre idée.

## Règles

- N'invente jamais un concurrent, un chiffre, un critère ou un lien. « Je n'ai pas trouvé » est une bonne réponse.
- N'affirme pas « personne ne le fait ».
- Pas de note de moat, pas d'étude de marché, pas de vidéo générée.
- Ne commence pas à coder le projet sans que l'utilisateur le demande.
