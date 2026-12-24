# Le relevé de la nuit sur le serveur

Depuis le 19 novembre 2026, le relevé des annonces tourne sans la routine Claude, dans un conteneur Docker du serveur de la maison (Debian, `debian.home.arpa`), chaque nuit à 5 h 30, en mode publier. La routine Claude (version 9 de `tools/routine-releve.md`) ne fait plus que lire les descriptions et écrire les messages.

## Ce qui tourne

- `tools/releve.mjs` lit le plan du relevé (`tools/releve_plan.py`), ouvre les pages de résultats de Bien'ici une par une et lance sur chacune le script de lecture de la routine (`tools/extraction-bienici.js`). Il relève ensuite les ventes des notaires (`tools/notaires.mjs`), dans un second onglet, au rythme que leur site demande (10 s au moins entre deux demandes) : une vingtaine de départements, filtrés par le site lui-même (prix, surface, pièces), une quarantaine de demandes. Puis il lit les fiches des annonces nouvelles, chacune sur son site (`tools/fiches-bienici.js`, `fichesNotaires`). Un refus des notaires n'arrête pas le relevé de Bien'ici (`--sans-notaires` pour s'en passer).
- **Le rythme est celui d'un visiteur** : 8 à 14 secondes entre deux pages, tirées au hasard, et 1,5 seconde entre deux fiches. Le 19 novembre, une page toutes les 3 à 4 secondes avait fait cesser l'affichage des annonces au bout de 213 pages.
- **Au premier refus du site** (403, 429), le relevé s'arrête. Une page restée vide (écran de chargement de Bien'ici) est relue une fois, puis rechargée une seule fois après une minute ; si elle reste vide, le relevé s'arrête aussi. Il n'écrit rien et ne publie rien, et il garde une capture de la page (`data/arret.png`, hors de git). On ne contourne pas un blocage.
- **Dans le conteneur, le navigateur tourne sans fenêtre.** C'est le Chromium de l'image Playwright. En fenêtre, sur un écran virtuel, il abandonnait les pages de Bien'ici (`ERR_ABORTED`).
- **Sur le Mac**, le même script ouvre Chrome dans une fenêtre : `node tools/releve.mjs --essai DOSSIER`.

Avec `MODE=publier`, le conteneur fait ensuite ce que faisait la routine :
1. `maj_annonces.py` met à jour les annonces et leur historique ;
2. `fiches.py merge` range les fiches ;
3. `build.py` construit la page ;
4. `supabase_annonces.py push` envoie les annonces dans Supabase ;
5. `sync.sh` vérifie, lance les tests rapides, enregistre dans git et pousse sur GitHub.

La lecture des descriptions (vendu loué, loyer, travaux…) demande un modèle de langue : elle reste à une routine Claude, qui n'a plus que cela à faire (`fiches.py a-lire`, puis `lu`).

## Incidents

- **1er–10 décembre 2026** : l'envoi des fiches de Nantes (6,7 Mo) dans Supabase a dépassé le temps accordé à une requête (`statement timeout`). Le relevé s'est arrêté avant `sync.sh`, en laissant `index.html` et `sw.js` modifiés ; `git pull --rebase` a ensuite refusé de tourner chaque nuit. Depuis : fiches en morceaux de 2,5 Mo au plus (`tools/supabase_annonces.py`), et `releve-docker.sh` remet ces deux fichiers en état avant `git pull`. Le même jour, le certificat du proxy de la maison était refusé par Cloudflare (erreur 526), ce qui coupait aussi le VPN.

## Les fichiers sur le serveur

| Où | Quoi |
|---|---|
| `~/insula` | le clone du dépôt, mis à jour avant chaque relevé |
| `~/insula/docker/releve` | l'image (`Dockerfile`), sa configuration (`compose.yaml`) et son lancement (`releve-docker.sh`) |
| `~/.local/share/insula-releve/config` | le code du groupe (`groupe`, lisible par le compte seulement), le profil du navigateur, le journal (`releve.log`) et, en essai, le relevé (`releve-essai/`) |
| `~/insula/data/prive` | le résumé de la nuit (`resume-du-jour.json`, ignoré par git), envoyé dans Supabase avec les annonces |
| `~/.local/share/insula-releve/ssh` | la clé de déploiement GitHub, en mode publier |

Rien de cela n'est dans le dépôt, et rien n'est publié.

## Commandes

```bash
cd ~/insula/docker/releve
docker compose build                              # après un changement du Dockerfile (le script releve-docker.sh est lu dans le dépôt)
LISTES=3 docker compose run --rm releve           # essai court : les 3 premières listes
docker compose run --rm releve                    # essai complet (environ 1 h 30)
MODE=publier docker compose run --rm releve       # pour de bon
MODE=publier FICHES=300 docker compose run --rm releve   # pour de bon, 300 fiches au plus (150 sans rien)
tail -f ~/.local/share/insula-releve/config/releve.log
```

Le cron du compte lance le relevé chaque nuit à 5 h 30, en mode publier (`crontab -l`). Du 26 novembre au 1er décembre 2026, il lit 300 fiches au plus (du 20 au 25, le réglage restait sans effet : le conteneur lançait la copie du script gardée dans l'image) (`FICHES=300`) pour rattraper le retard (un millier de fiches manquantes le 19 novembre) ; ensuite, retirer `FICHES=300` du cron. Le clone pousse sur GitHub par `git@github.com:LM28000/insula.git`, avec la clé de déploiement de `~/.local/share/insula-releve/ssh` (`GIT_SSH_COMMAND` dans l'image).

## Passage pour de bon au serveur (fait le 19 novembre 2026)

1. **Comparer** une nuit le relevé du serveur (`releve-essai/releve-du-jour.json`) avec celui de la routine.
2. **Donner au serveur le droit de pousser** : créer une clé dans `~/.local/share/insula-releve/ssh`, l'ajouter comme clé de déploiement en écriture du dépôt `LM28000/insula`, et faire pointer `origin` du clone vers `git@github.com:LM28000/insula.git`.
3. **Passer le cron en `MODE=publier`.**
4. **Le même jour, réduire la routine Claude** à la lecture des descriptions et aux messages. Une routine qui relèverait encore Bien'ici seule ferait disparaître les annonces des notaires de ses relevés : au bout de deux jours, `maj_annonces.py` les compterait vendues.
5. **Sur le Mac**, avant de construire la page, reprendre les annonces du serveur : `python3 tools/supabase_annonces.py pull --force`.
6. **Sur le Mac, installer la tâche du matin** pour la routine version 9 : `./install-resume.sh`. Chaque matin à 7 h 45 (au démarrage, puis toutes les heures tant que le résumé du jour n'est pas arrivé : le 25 novembre 2026, le Mac était hors ligne à 7 h 45), `tools/matin-mac.sh` reprend dans Supabase les annonces de la nuit et le résumé que le serveur y a envoyé avec elles (`data/prive/resume-du-jour.json`, ignoré par git) ; il suffit d'internet. Journal : `~/.config/immobilier-tool/matin.log`. La routine lit des textes écrits par des tiers avec un accès au Mac (audit F6/F7) : elle ne reçoit ni accès au serveur ni code de groupe. Elle ne voit d'ailleurs que le dossier du projet (pas `~/.config`) : du 20 au 22 novembre 2026, faute d'y trouver le résumé, elle s'est arrêtée sans rien lire. Ses lectures partent dans Supabase par la synchronisation du Mac (`sync.sh`).
