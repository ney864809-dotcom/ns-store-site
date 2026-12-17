# NS Store Admin — installation

Ce dossier ajoute un panel d'administration Discord à NS Store. Il utilise Supabase Auth + PostgreSQL avec RLS.

## Fichiers
- `admin.html` : interface du panel.
- `admin.js` : connexion Discord et gestion des ressources / paramètres.
- `supabase.sql` : tables et règles d'accès sécurisées.

## Installation (gratuite au départ)

1. Crée un projet Supabase sur https://supabase.com/.
2. Dans Supabase > SQL Editor, crée une requête, colle `supabase.sql`, puis clique Run.
3. Dans Supabase > Authentication > Providers, active Discord.
4. Configure l'application OAuth Discord dans le Developer Portal Discord. Dans Supabase, copie l'URL de callback affichée par le provider et ajoute-la comme Redirect URI côté Discord.
5. Dans Supabase > Authentication > URL Configuration, ajoute l'URL de ton site Cloudflare dans Site URL et Redirect URLs (ex. `https://TON-SITE.../admin.html`).
6. Dans Project Settings > API, copie Project URL et la clé `anon` / `publishable` (jamais `service_role`).
7. Ouvre `admin.js` et remplace `COLLE_ICI_URL_SUPABASE` et `COLLE_ICI_CLE_ANON_SUPABASE`.
8. Ajoute `admin.html` et `admin.js` à la racine du dépôt GitHub, à côté de `index.html`, puis commit.
9. Déploie. Ouvre `https://TON-SITE/admin.html` et connecte-toi avec Discord.
10. Dans Supabase > Authentication > Users, copie l'UUID du compte connecté. Dans SQL Editor, exécute :
   `insert into public.ns_admin_users(user_id) values ('TON-UUID');`
11. Recharge `/admin.html`. Le panel doit alors autoriser ton compte.

## Sécurité
- La clé `service_role` ne doit jamais être utilisée dans le navigateur.
- La clé `anon` / `publishable` est conçue pour être publique ; les règles RLS protègent les données.
- Ne rends jamais `ns_admin_users` modifiable par les utilisateurs depuis le navigateur.
- Les paramètres sont enregistrés en base, mais la page publique `index.html` devra être connectée à `ns_resources` et `ns_settings` pour refléter les changements. Cette première version du panel ne modifie pas encore automatiquement le rendu public.
- Les téléchargements VIP doivent être protégés côté serveur / stockage avant une mise en production réelle. Masquer un lien dans l'interface ne suffit pas à sécuriser un fichier VIP.
