# Commande Directe

Sites de commande à emporter pour les restaurants de quartier, sans commission.
Le client compose sa commande sur le site du restaurant, la commande arrive sur le WhatsApp du restaurant, et il paie au retrait.

Tout est statique : le site tourne gratuitement sur GitHub Pages, sans serveur ni base de données.

## Créer un site (libre-service)

N'importe quel restaurateur ouvre `creer/`, colle le lien de sa page Deliveroo ou Uber Eats, copie-colle sa carte, indique son numéro WhatsApp et obtient son site. La carte est compressée dans l'adresse du site (`site/#d=...`) : aucun serveur ni base de données. Pour modifier son site, il recolle son lien dans `creer/`.

## Organisation

| Chemin | Rôle |
|---|---|
| `index.html` | Page de vente pour les restaurateurs, avec le calculateur d'économies |
| `restaurants/<id>.json` | La fiche d'un restaurant : infos, couleurs, WhatsApp, carte complète |
| `<id>/index.html` | La page publique du restaurant (une copie de `oukla-91/index.html` avec son identifiant) |
| `app/menu.js`, `app/menu.css` | Le gabarit partagé par tous les restaurants : carte, recherche, panier, envoi WhatsApp |
| `creer/index.html` | Création d'un site en libre-service |
| `site/index.html` | Affiche un site à partir de la carte contenue dans son lien |
| `app/codec.js` | Compresse la fiche du restaurant dans le lien et la relit |
| `app/parse.js` | Transforme le texte d'une carte copiée (Deliveroo, Uber Eats) en catégories et plats |
| `outils/import.html` | L'outil pour créer la fiche d'un nouveau restaurant en quelques minutes |
| `test/` | Tests du lecteur de carte : `node test/parse.test.js` |

## Ajouter un restaurant

1. Ouvrir `outils/import.html`, remplir les infos et coller la carte copiée depuis Deliveroo ou Uber Eats.
2. Relire le résultat, puis enregistrer le fichier dans `restaurants/<id>.json`.
3. Copier le dossier `oukla-91/` en `<id>/` et remplacer `oukla-91` par `<id>` dans son `index.html`.
4. Tant que `whatsapp` est vide, le site reste en mode démonstration : la commande s'affiche au lieu d'être envoyée.

## Comptes et base de données (Supabase)

1. Créer un projet sur supabase.com, puis coller `supabase/schema.sql` dans SQL Editor et l'exécuter.
2. Authentication → URL Configuration : Site URL = `https://dihe91.github.io/commande-directe/`, et ajouter `https://dihe91.github.io/commande-directe/**` dans Redirect URLs.
3. Remplir `app/config.js` avec le Project URL et la clé anon (jamais la clé service_role).
4. Se connecter une fois sur `creer/`, puis exécuter la dernière ligne de `schema.sql` avec son e-mail pour devenir administrateur.

Avec la base : chaque restaurateur se connecte par e-mail, son site a une adresse courte (`…/commande-directe/<adresse>`, redirigée par `404.html` vers `site/?r=<adresse>`) et un QR code. Le tableau de bord `admin/` liste tous les sites et permet de les couper.

## Étape 2 (à venir)

- Paiement en ligne avec Stripe Connect (l'argent va directement au restaurant).
- Écran cuisine sur tablette avec sonnerie (nécessite une petite base de données, par exemple Supabase).
- SMS promo et fidélité.
