# Catalogue des permissions - Frontend IDS

> Document destiné à l'équipe backend. Recense l'intégralité des permissions du catalogue API (`A01` → `A60`), leur gestion au niveau API et leur exploitation réelle dans le frontend.

**Date de génération :** 2026-11-30
**Source frontend :** `D:\Zoky Alain\Works\Devs\IDS\frontend`
**Source API :** `http://192.168.0.160:5000/api/v1` (catalogue + flags utilisateur)

---

## 1. Vue d'ensemble

Le frontend IDS consomme un catalogue dynamique de permissions POS/caisse exposé par l'API. Chaque permission est identifiée par un code (`A01`…`A60`), possède un libellé, un drapeau `reserved`, un drapeau `default_enabled` et un drapeau `is_active`. Les permissions sont assignées par utilisateur sous forme de flags booléens (`true`/`false`).

Deux niveaux de gestion coexistent :

1. **Niveau API** - le catalogue (`/permissions/catalog`) est la source de vérité. L'API expose la création, la modification, la suppression d'entrées de catalogue ainsi que l'assignation des flags à un utilisateur (`/users/:id/permissions`). L'API doit valider les codes connus, fusionner partiellement et rejeter les codes inconnus.
2. **Niveau frontend** - une page d'administration (`/user-permissions`) permet au superadmin/admin de gérer le catalogue et d'assigner les flags. Le frontend applique ensuite un sous-ensemble de ces flags pour gater la navigation, les routes et les boutons. Les permissions non référencées dans le code frontend sont assignables mais n'ont **aucun effet UI** dans cette version.

### Totaux

| Catégorie | Nombre |
|-----------|--------|
| Permissions présentes dans le catalogue API | 60 (`A01` → `A60`) |
| Permissions exploitées dans le frontend (gating UI) | 18 |
| Permissions présentes uniquement dans le catalogue API (sans effet UI) | 42 |
| Permissions réservées (`reserved = true`) | 34 (dont `A20`, `A26`–`A32`, `A34`–`A41`, `A43`–`A60`) |
| Permissions activées par défaut (`default_enabled = true`) | 3 (`A01`, `A31`, `A40`) |

---

## 2. Endpoints concernés (contrat frontend ↔ API)

| Méthode | Endpoint | Rôle | Description |
|---------|----------|------|-------------|
| `GET` | `/permissions/catalog` | tous | Liste complète du catalogue (lecture pour tous les rôles). |
| `POST` | `/permissions/catalog` | superadmin (et admin ?) | Crée une nouvelle permission. `is_active` démarre à `true` côté API. |
| `PATCH` | `/permissions/catalog/:code` | superadmin | Met à jour une permission (le `code` est immuable). |
| `DELETE` | `/permissions/catalog/:code` | superadmin | Supprime la permission et les flags de tous les utilisateurs associés (irréversible). |
| `GET` | `/users/:id/permissions` | admin/superadmin | Récupère les flags POS/caisse d'un utilisateur. |
| `PUT` | `/users/:id/permissions` | admin/superadmin | Fusion partielle stricte (codes connus uniquement). |
| `GET` | `/auth/profile/permissions` | caissier connecté | Flags effectifs du compte connecté. |

### Règles de validation attendues côté API

- Le `code` est immuable après création.
- `PUT /users/:id/permissions` : **merge partiel strict** - seuls les codes présents dans le catalogue sont acceptés ; les codes inconnus doivent être rejetés.
- `DELETE /permissions/catalog/:code` : doit purger le flag correspondant chez tous les utilisateurs.
- `reserved = true` : les entrées réservées sont créées par défaut et ne devraient pas être supprimables par l'admin (à confirmer avec le backend).
- `default_enabled` : valeur appliquée à la création d'un nouvel utilisateur pour cette permission (à confirmer).

---

## 3. Structure d'une entrée de catalogue

```json
{
  "code": "A01",
  "label_fr": "Impression du ticket commande",
  "reserved": false,
  "default_enabled": true,
  "is_active": true,
  "created_at": "2026-11-07T17:49:07.123Z",
  "updated_at": "2026-11-27T23:27:17.686Z"
}
```

### Structure des flags utilisateur

```json
{
  "user_id": "2abee24d-c2b8-40f1-9570-2b9a4099dc44",
  "flags": {
    "A01": true,
    "A02": false,
    "...": "..."
  }
}
```

---

## 4. Permissions exploitées dans le frontend (gating UI)

Ces 18 codes sont réellement consommés par le frontend pour conditionner l'affichage de la navigation, l'accès aux routes et l'activation des boutons/actions.

| Code | Libellé (API) | Réservé | Défaut | Usage frontend (fichier) |
|------|---------------|---------|--------|--------------------------|
| A01 | Impression du ticket commande | non | oui | Impression ticket commande - `caisse-page.tsx`, `ventes-page.tsx` (`canPrintTicket`) |
| A05 | Gestion des stocks | non | non | Accès modules Stocks/Inventaires/Transferts + gestion stock - `navigation.ts`, `router/index.tsx`, `stocks-page.tsx` (`canManageStock`) |
| A06 | Bouton <Annulation> activé | non | non | Annulation de vente - `ventes-page.tsx` (`canAnnulerVente`) |
| A08 | Bouton <Supprimer> activé | non | non | Boutons Supprimer - tables (`o-*-table.tsx`), pages (`canDelete`) |
| A09 | Gestion de compte client | non | non | Accès module Clients - `navigation.ts`, `router/index.tsx`, `clients-page.tsx` |
| A10 | Saisie de la monnaie du client | non | non | Saisie monnaie client - `caisse-page.tsx`, `ventes-page.tsx` (`canInputAmount`) |
| A11 | Saisie des ventes | non | non | Création de vente - `ventes-page.tsx` (`canCreateSales`) |
| A13 | Paiement via Mobile activé | non | non | Mode paiement Mobile - `caisse-page.tsx`, `ventes-page.tsx` |
| A14 | Paiement par chèque activé | non | non | Mode paiement Chèque - `caisse-page.tsx`, `ventes-page.tsx` |
| A15 | Paiement en devises activé | non | non | Mode paiement Devises - `caisse-page.tsx`, `ventes-page.tsx` |
| A16 | Paiement en compte activé | non | non | Mode paiement Compte - `caisse-page.tsx`, `ventes-page.tsx` |
| A17 | Paiement VISA activé | non | non | Mode paiement VISA - `caisse-page.tsx`, `ventes-page.tsx` |
| A24 | Activation appro. interne | non | non | Accès module Achats - `navigation.ts`, `router/index.tsx` |
| A25 | Visualisation situation stock | non | non | Visualisation situation stock (avec A05) - `navigation.ts`, `router/index.tsx` |
| A31 | NC | **oui** | **oui** | Annulation réservée aux admins disposant de A40 + A31 - `caisse-page.tsx`, `ventes-page.tsx` |
| A33 | Importation des données | non | non | Import/séparation Articles.xls - `navigation.ts`, `router/index.tsx`, tables (`canImport`) |
| A40 | NC | **oui** | **oui** | Ventes/caisse : impression autorisée par l'API, facture - `caisse-page.tsx`, `ventes-page.tsx` (`canInvoice`, `canDownloadInvoice`) |
| A42 | Vente avec stock négatif | non | non | Autorise les ventes au-delà du disponible sur le compte activé; pas de bypass SUPERADMIN ni de dérogation pour les sorties manuelles/transferts |

### Détail de l'enforcement frontend

- **Navigation latérale** (`src/lib/navigation.ts`) : masque les entrées selon `roles` et `permissions` (au moins une permission requise).
- **Garde de routes** (`src/router/protected-route.tsx`) : redirige vers `/profile` si l'utilisateur n'a aucune des permissions requises pour la route (`hasAnyPermission`).
- **Niveau page** : `hasPermission(code)` / `hasAllPermissions([...])` pour activer/désactiver boutons (supprimer, importer, annuler, modes de paiement, saisie monnaie, impression, etc.).
- **Caisse** : `missingPermissions = ["A40", "A31"]` - la caisse requiert A40 + A31 pour certaines actions ; `canPrintTicket = hasAllPermissions(["A40", "A01"])`. Le flag A42 est lu explicitement, y compris pour SUPERADMIN.

---

## 5. Permissions présentes uniquement dans le catalogue API (sans effet UI)

Ces 42 codes sont gérables/assignables via l'API et la page frontend `/user-permissions`, mais **aucun code frontend ne les consomme** dans cette version. Ils sont réservés à l'API ou à de futures fonctionnalités.

| Code | Libellé (API) | Réservé | Défaut activé |
|------|---------------|---------|---------------|
| A02 | Impression du ticket livraison | non | non |
| A03 | Impression du ticket serveur | non | non |
| A04 | Impression de la facture | non | non |
| A07 | Bouton <Moitié/moitié> activé | non | non |
| A12 | Aperçu avant impression | non | non |
| A18 | Maintenance Base de données | non | non |
| A19 | Validation Licence | non | non |
| A20 | NC | oui | non |
| A21 | Shutdown après fermeture Log. | non | non |
| A22 | Impression récapitulatif | non | non |
| A23 | RAZ inventaire | non | non |
| A26 | NC | oui | non |
| A27 | NC | oui | non |
| A28 | NC | oui | non |
| A29 | NC | oui | non |
| A30 | NC | oui | non |
| A32 | NC | oui | non |
| A34 | NC | oui | non |
| A35 | NC | oui | non |
| A36 | NC | oui | non |
| A37 | NC | oui | non |
| A38 | NC | oui | non |
| A39 | NC | oui | non |
| A41 | NC | oui | non |
| A43 | NC | oui | non |
| A44 | NC | oui | non |
| A45 | NC | oui | non |
| A46 | NC | oui | non |
| A47 | NC | oui | non |
| A48 | NC | oui | non |
| A49 | NC | oui | non |
| A50 | NC | oui | non |
| A51 | NC | oui | non |
| A52 | NC | oui | non |
| A53 | NC | oui | non |
| A54 | NC | oui | non |
| A55 | NC | oui | non |
| A56 | NC | oui | non |
| A57 | NC | oui | non |
| A58 | NC | oui | non |
| A59 | NC | oui | non |
| A60 | NC | oui | non |

---

## 6. Permissions réservées et valeurs par défaut

| Code | Libellé | Réservé | Défaut activé | Exploité frontend |
|------|---------|---------|---------------|-------------------|
| A20 | NC | oui | non | non |
| A26 | NC | oui | non | non |
| A27 | NC | oui | non | non |
| A28 | NC | oui | non | non |
| A29 | NC | oui | non | non |
| A30 | NC | oui | non | non |
| A31 | NC | oui | **oui** | **oui** |
| A32 | NC | oui | non | non |
| A34 | NC | oui | non | non |
| A35 | NC | oui | non | non |
| A36 | NC | oui | non | non |
| A37 | NC | oui | non | non |
| A38 | NC | oui | non | non |
| A39 | NC | oui | non | non |
| A40 | NC | oui | **oui** | **oui** |
| A41 | NC | oui | non | non |
| A43 | NC | oui | non | non |
| A44 | NC | oui | non | non |
| A45 | NC | oui | non | non |
| A46 | NC | oui | non | non |
| A47 | NC | oui | non | non |
| A48 | NC | oui | non | non |
| A49 | NC | oui | non | non |
| A50 | NC | oui | non | non |
| A51 | NC | oui | non | non |
| A52 | NC | oui | non | non |
| A53 | NC | oui | non | non |
| A54 | NC | oui | non | non |
| A55 | NC | oui | non | non |
| A56 | NC | oui | non | non |
| A57 | NC | oui | non | non |
| A58 | NC | oui | non | non |
| A59 | NC | oui | non | non |
| A60 | NC | oui | non | non |
| A01 | Impression du ticket commande | non | **oui** | **oui** |

> Remarque : `A01`, `A31` et `A40` sont les seules permissions activées par défaut (`default_enabled = true`). `A31` et `A40` sont en plus réservées. Le frontend suppose que ces flags sont présents pour les comptes existants ; le backend doit garantir leur initialisation lors de la création d'utilisateur.

---

## 7. Notes pour l'équipe backend

1. **Codes non exploités côté frontend** : les 42 permissions de la section 5 sont créées dans le catalogue et assignables, mais le frontend n'en fait rien. Soit le backend les utilise pour des contrôles serveur (recommandé pour la sécurité), soit elles sont candidates à suppression/renommage.
2. **Sécurité** : le frontend ne fait que du gating UI. Toute permission doit être **ré-vérifiée côté API** pour les actions sensibles (vente, annulation, suppression, impression, import, etc.). Le frontend ne doit pas être la seule barrière.
3. **Codes réservés (`reserved`)** : ils ne devraient pas être supprimables/modifiables par l'admin via l'UI. À confirmer côté API (protection sur `DELETE/PATCH` des entrées réservées).
4. **Merge partiel (`PUT /users/:id/permissions`)** : le frontend n'envoie que les flags modifiés. L'API doit fusionner, pas remplacer l'ensemble.
5. **Suppression d'une permission du catalogue** : doit purger le flag chez tous les utilisateurs (le frontend affiche un avertissement irréversible).
6. **Codes immuables** : le frontend interdit la modification du `code` après création ; l'API doit rejeter toute tentative de changement.
7. **Format du code** : lettres majuscules, chiffres, tiret ou underscore (ex. `A61`). Validation à renforcer côté API si ce n'est pas déjà le cas.

---

## 8. Fichiers frontend de référence

| Fichier | Rôle |
|---------|------|
| `src/lib/navigation.ts` | Masquage des entrées de menu selon `permissions` |
| `src/router/index.tsx` | `POS_PERMISSIONS` + garde de routes par permission |
| `src/router/protected-route.tsx` | Redirection si permissions manquantes |
| `src/context/permissions-context.tsx` | Chargement des flags (`getUserPermissions` / `getProfilePermissions`) |
| `src/lib/permissions.ts` | `diffFlags`, `normalizeFlags` |
| `src/services/permission.service.ts` | Appels API catalogue + flags utilisateur |
| `src/pages/user-permissions-page.tsx` | UI d'administration du catalogue et des flags |
| `src/pages/caisse-page.tsx`, `ventes-page.tsx` | Enforcement fin (boutons, modes de paiement) |
| `src/pages/stocks-page.tsx`, `articles-page.tsx`, `article-families-page.tsx`, `depots-page.tsx`, `clients-page.tsx`, `suppliers-page.tsx`, `point-of-sales-page.tsx` | Enforcement bouton Supprimer/Importer |

---

*Document généré à partir du catalogue API fourni et de l'analyse du code frontend IDS.*
