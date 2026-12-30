---
name: hackathon
description: Mener un hackathon de l'énoncé au rendu - 3 idées comparées et un cadrage, puis un projet de départ qui tourne, puis la soumission, le pitch et la vidéo démo. À utiliser dès que l'utilisateur colle un énoncé ou un lien de hackathon, veut démarrer le code du projet cadré, ou préparer son rendu.
---

# Hackathon : de l'énoncé au rendu

Une seule session, pas de sous-agents. Réponds dans la langue de l'utilisateur. Fais une seule étape à la fois, celle qu'il demande :

- un énoncé, un thème ou un lien : **étape A, cadrer** ;
- « on démarre », « code l'idée 2 » : **étape B, démarrer le code** ;
- « prépare le rendu », « fais la vidéo », « le pitch » : **étape C, préparer le rendu**.

# Étape A : cadrer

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

Dans un dossier de projet, enregistre la réponse dans `hackathons/<nom-du-hackathon>.md`. L'utilisateur peut demander le cadrage d'une autre idée. Termine en disant quand il pourra dire « on démarre ».

# Étape B : démarrer le code

But : un projet qui tourne, avec le point le plus risqué déjà testé. Pars du cadrage ; s'il manque, demande l'idée, le temps restant et les critères, rien d'autre.

1. **Le droit de commencer.** Relis la date de début et la règle sur le code préparé. Si l'épreuve n'a pas commencé et que la règle interdit ou ne dit rien, ne crée pas le projet : propose seulement ce qui est permis (comptes, clés, outils) et donne la date à partir de laquelle relancer. Un essai jetable demande l'accord de l'utilisateur, et son code n'est pas repris.
2. **La machine.** Vérifie les outils, leurs versions et la présence des clés, sans jamais les afficher. Une clé manque : dis où l'obtenir et avance sur le reste.
3. **Le test du point risqué, avant tout le reste.** Un petit programme dans `essai/`, avec le seuil chiffré du cadrage écrit avant de lancer. Prends au moins un cas que tu n'as pas écrit toi-même. Lance-le vraiment.
   - Seuil atteint : continue.
   - Échec : cherche la cause, corrige une fois, relance tout. Encore un échec : applique la solution de repli et dis-le. Ne baisse jamais le seuil.
4. **Le chemin de la démo, de bout en bout.** Construis le minimum pour jouer toutes les étapes de la démo, dans l'ordre, une fois. Le cœur est réel ; le reste peut être simulé, et c'est écrit à l'écran ou dans le README. Ni comptes, ni réglages, ni page qui n'est pas dans la démo. Une seule commande pour lancer.
5. **La preuve.** Joue toi-même ce chemin (navigateur ou commande), regarde l'écran, corrige. Ajoute une seule commande de vérification qui rejoue la démo.
6. **La trace.** `README.md` (ce que c'est, lancer, ce qui est simulé), `.env.example`, `.gitignore`, un commit local. Et `PREUVES.md` : chaque résultat mesuré, avec la commande qui le reproduit, les essais ratés compris. L'étape C s'en sert.

Ne publie rien et ne pousse rien sans accord. **Réponds en 200 mots au plus :** la commande pour lancer, le résultat du test avec son chiffre, ce qui marche, ce qui est simulé, la prochaine ligne du plan.

# Étape C : préparer le rendu

But : tout ce qu'il faut déposer, tiré de ce qui existe vraiment. Lance-la à l'arrêt des ajouts, pas à la dernière heure.

1. **Relève les faits.** Relis les critères et leur poids, les champs du formulaire, la durée maximale de la vidéo, la langue. Lis le code, `PREUVES.md` et l'historique, puis lance le projet. Ce qui ne marche pas aujourd'hui n'entre pas dans le rendu.
2. **Relie critères et preuves**, dans `rendu/criteres.md` : pour chaque critère, ce qu'on peut montrer et où (vidéo, texte, code). Un critère lourd sans preuve : dis à l'utilisateur ce qui le comblerait le plus vite.
3. **La vidéo d'abord**, le reste reprend son récit. Voir plus bas.
4. **La soumission**, `rendu/soumission.md`, un titre par champ du formulaire, prête à coller. Première phrase : « X permet à [qui] de [quoi] ». Puis le problème, ce qu'on voit, comment ça marche, ce qui a été dur et comment c'est résolu, les limites, la suite. Pas de superlatif.
5. **Le pitch**, `rendu/pitch.md` : le texte minuté à la durée demandée (environ 140 mots par minute), ce qu'on montre à chaque moment, un plan de secours si la démo en direct tombe, et les 5 questions les plus probables du jury avec une réponse courte et vraie.
6. **La liste avant dépôt** : liens ouverts en navigation privée, dépôt public et sans clé, durée, règles sur l'IA et le code existant. L'utilisateur dépose lui-même.

## La vidéo démo

Elle filme le vrai produit. Quelqu'un qui ne connaît ni le projet ni le domaine doit pouvoir dire, après une seule vue : pour qui c'est, quel est le problème, ce que ça fait. Sans produit qui tourne, pas de vidéo.

**Le récit**, 60 à 90 secondes, moins si le règlement le demande :
1. **Une phrase, 5 secondes :** « X permet à [qui] de [quoi]. »
2. **Le problème, à l'écran**, sur un cas précis : on voit la personne bloquée. Pas une statistique.
3. **Le produit résout ce même cas**, un geste à la fois. La voix dit le geste au moment où il se fait.
4. **Le moment fort**, avec un résultat visible. Laisse-le 2 secondes à l'écran.
5. **La preuve que ce n'est pas un coup de chance** : un deuxième cas, ou un chiffre de `PREUVES.md`. Comment ça marche se dit en une phrase, pendant que le produit tourne.
6. **Une limite honnête, puis la phrase de fin.**

Phrases de 15 mots au plus, mots de tous les jours, aucun nom de technologie sauf si un critère le demande. Un seul exemple du début à la fin. Deux cartons de texte au plus.

**L'outil** : `hackathon/video/film.mjs` dans ce dépôt. S'il n'est pas là, télécharge `https://raw.githubusercontent.com/baptiste040/VentureForge/main/hackathon/video/film.mjs`. Il lui faut Node 18, Chrome ou Edge, et ffmpeg. Écris `rendu/demo.json` :

```json
{ "lang": "en", "max": 120, "url": "http://localhost:5173", "voice": "af_heart",
  "pronounce": { "OneSwitch": "One Switch" },
  "scenes": [
    { "card": { "title": "Nom du produit", "text": "Ce qu'il fait, pour qui." }, "say": "..." },
    { "say": "On écrit la question. La réponse arrive.", "note": "Example data",
      "do": [ { "type": ["#question", "..."] }, { "until": "On écrit la question." }, { "click": "text=Envoyer" },
              { "waitFor": ".reponse" }, { "expect": "text=42 €" }, { "zoom": ".reponse" } ] },
    { "clip": "telephone.mp4", "from": 3, "say": "..." }
  ] }
```

- Actions : `click`, `type`, `press` (avec `times`, `every`), `wait` (ms), `waitFor`, `until` (attend que la voix ait dit ces mots), `expect`, `zoom` (`null` pour revenir), `scroll`, `goto`. Cible : sélecteur CSS, ou `text=...`.
- `expect` vérifie la promesse. S'il échoue, il n'y a pas de vidéo : corrige le produit, pas le scénario.
- `waitFor` raccourcit une attente longue et l'affiche. `note` signale ce qui est simulé. `width` (900 par exemple) grossit une page trop petite. `clip` sert pour un téléphone, un terminal ou du matériel, filmé par l'utilisateur.
- Voix : la sienne est la meilleure, dans `rendu/voice/1.wav`, `2.wav`... à partir de `script.txt`. Sinon une voix de synthèse gratuite (`pip install kokoro-onnx soundfile` ; `ff_siwis` en français), à signaler si le règlement le demande. `"voice": "none"` : sous-titres seuls.

Lance `node film.mjs rendu/demo.json --check`, regarde `sheet.jpg`, puis filme sans `--check`. **Regarde le résultat** : extrais une image toutes les 3 secondes et relis-les avec les sous-titres comme si tu ne connaissais pas le projet. Si une image ne se comprend pas seule, si un texte est trop petit ou si un geste passe trop vite, corrige et refilme. Tu ne peux pas entendre la voix : demande à l'utilisateur de l'écouter, et de montrer la vidéo à une personne qui ne connaît pas le projet.

# Règles

- N'invente jamais un concurrent, un chiffre, un critère ou un lien. « Je n'ai pas trouvé » est une bonne réponse.
- N'affirme pas « personne ne le fait ».
- Pas de note de moat, pas d'étude de marché.
- Pas de vidéo avant que le produit existe, ni d'écran inventé dans la vidéo.
- Chaque affirmation du rendu se retrouve dans le code ou dans `PREUVES.md`. Pas d'utilisateur, de test ou de chiffre inventé.
- Ne commence pas à coder le projet sans que l'utilisateur le demande.
