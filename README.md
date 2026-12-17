# DESTINEE SERVICES

Application web responsive pour DESTINEE SERVICES : site public, demandes de service, rendez-vous, paiements en flux mock et espace administrateur.

## Stack
- Node.js + Express
- HTML/CSS/JavaScript sans framework côté navigateur
- Stockage JSON local (`data/db.json`)
- Sessions Express et mots de passe bcrypt
- Helmet pour les en-têtes HTTP de sécurité

## Installation sous VS Code
1. Installer Node.js LTS.
2. Ouvrir ce dossier dans VS Code.
3. Ouvrir le terminal intégré : **Terminal > Nouveau terminal**.
4. Exécuter `npm install`.
5. Démarrer avec `npm start` (ou `npm run dev` pour le rechargement Node).
6. Ouvrir `http://localhost:3000`.

## Accès administrateur
- URL : `http://localhost:3000/admin`
- Gestionnaire 1 : `gestionnaire1@destineeservices.ga` / `AdminDestinee1!`
- Gestionnaire 2 : `gestionnaire2@destineeservices.ga` / `AdminDestinee2!`

L'administration permet de modifier l’identité, les coordonnées, les textes publics, les services, actualités, réalisations, documents, rendez-vous, prospects, commandes/paiements et gestionnaires depuis des écrans dédiés.

Ces comptes sont des exemples. Remplacez-les et configurez `SESSION_SECRET` avant toute mise en production.

## Données et API
Les données sont stockées dans `data/db.json`. La première connexion transforme les mots de passe d'exemple en hashes bcrypt dans ce fichier.

- `GET /api/content` : contenus publics.
- `POST /api/leads` : demande de service.
- `POST /api/appointments` : prise de rendez-vous.
- `POST /api/payments/checkout` : initialisation mock de paiement.
- `/api/admin/*` : opérations protégées par session administrateur.

## Paiements
Le point d'intégration est `/api/payments/checkout` dans `server.js`. Pour la production, remplacer l'implémentation mock par la création de session du prestataire choisi (Mobile Money/carte), son webhook de confirmation et une vérification serveur de montant/référence.

## Domaine / hébergement
Notes techniques à conserver en attente du domaine : **Construction et Immobilier**.
