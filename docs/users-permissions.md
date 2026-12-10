# Guide d'intégration Frontend - Permissions utilisateur POS (catalogue dynamique) (IDS API)

> Module `user-permissions`. Flags POS/caisse **par utilisateur** (EAV) + **catalogue de permissions CRUD** (DB, dynamique). Attributs JSON/DB en **anglais, snake_case**. Enveloppe IDS `{ data, message, status, error, meta?, signature: "IDS" }`.

## 1. Base

- URL : `http://localhost:5000/api/v1`
- Auth : `Authorization: Bearer <access_token>`
- Swagger : `GET /docs` (tag `Permissions utilisateur (POS)`).

## 2. Modèle

- `permission_catalog` (dynamique, CRUD) : `code` (PK varchar, ex. `A01`, `A61`), `label_fr`, `reserved` (bool), `default_enabled` (bool), `is_active` (bool), `created_at`, `updated_at`.
- `user_permission_flags` (EAV) : `user_id` (uuid, FK `users.user_id` ON DELETE CASCADE) + `code` + `enabled` (bool). PK/unique `(user_id,code)`. Suppression d’une permission catalogue → suppression de ses flags (cohérence).
- Baseline seed : **A01–A60**. NC (grille) réservés/éditables, défaut `false`, label `NC` : `A20,A26,A27,A28,A29,A30,A31,A32,A34,A35,A36,A37,A38,A39,A40,A41,A43,A44,A45,A46,A47,A48,A49,A50,A51,A52,A53,A54,A55,A56,A57,A58,A59,A60` (`A50` ajouté le 2026-11-28). Config baseline : `src/config/user-permissions.config.ts`.
- **Libellés** (migration `1762600000000-PermissionCatalogLabels`, 2026-11-28, repris de l'écran « Outils – Gestion des utilisateurs » de l'application IDS) :

| Code | Libellé | Code | Libellé |
|---|---|---|---|
| A01 | Impression du ticket commande | A14 | Paiement par chèque activé |
| A02 | Impression du ticket livraison | A15 | Paiement en devises activé |
| A03 | Impression du ticket serveur | A16 | Paiement en compte activé |
| A04 | Impression de la facture | A17 | Paiement VISA activé |
| A05 | Gestion des stocks | A18 | Maintenance Base de données |
| A06 | Bouton `<Annulation>` activé | A19 | Validation Licence |
| A07 | Bouton `<Moitié/moitié>` activé | A21 | Shutdown après fermeture Log. |
| A08 | Bouton `<Supprimer>` activé | A22 | Impression récapitulatif |
| A09 | Gestion de compte client | A23 | RAZ inventaire |
| A10 | Saisie de la monnaie du client | A24 | Activation appro. interne |
| A11 | Saisie des ventes | A25 | Visualisation situation stock |
| A12 | Aperçu avant impression | A33 | Importation des données |
| A13 | Paiement via Mobile activé | A42 | Vente avec stock négatif |

  Tous les autres codes : `NC` (`reserved = true`). Seuls `label_fr` et `reserved` changent ; `default_enabled`, `is_active` et les flags des comptes sont inchangés. `down` : libellés du seed (« À définir (grille POS) » / « NC »).

## 3. Endpoints

| Méthode | Path | Rôles | Description |
|---|---|---|---|
| `GET` | `/permissions/catalog` | `SUPERADMIN, ADMIN, CASHIER` | Lister le catalogue (dynamique) |
| `POST` | `/permissions/catalog` | `SUPERADMIN` | Créer une permission (+ flags défaut pour tous les users) |
| `PATCH` | `/permissions/catalog/:code` | `SUPERADMIN` | Modifier une permission (libellé, reserved, default_enabled, is_active) |
| `DELETE` | `/permissions/catalog/:code` | `SUPERADMIN` | Supprimer une permission (+ flags utilisateurs associés) |
| `GET` | `/auth/profile/permissions` | authentifié | Flags effectifs de l’utilisateur connecté |
| `GET` | `/users/:id/permissions` | `SUPERADMIN, ADMIN` | Flags effectifs d’un utilisateur cible |
| `PUT` | `/users/:id/permissions` | `SUPERADMIN, ADMIN` | Merge partiel des flags (retourne flags effectifs complets) |

### 3.1 GET `/permissions/catalog` - `200`
```json
{ "data": [{ "code":"A01","label_fr":"Impression du ticket commande","reserved":false,"default_enabled":false,"is_active":true,"created_at":"...","updated_at":"..." }], "message":"Catalogue des permissions", "status":200, "error":null, "signature":"IDS" }
```

### 3.2 POST `/permissions/catalog` - `201` (SUPERADMIN)
```json
{ "code": "A61", "label_fr": "Autoriser remise exceptionnelle", "reserved": false, "default_enabled": false }
```
→ crée l’entrée et **matérialise** un flag `default_enabled` pour tous les utilisateurs existants (idempotent). `409 CONFLICT` si code existe, `400` si code invalide.

### 3.3 PATCH `/permissions/catalog/:code` - `200` (SUPERADMIN)
Body partiel : `{"label_fr":"...", "reserved":false, "default_enabled":false, "is_active":true}`.

### 3.4 DELETE `/permissions/catalog/:code` - `200` (SUPERADMIN)
Supprime l’entrée catalogue **et** les `user_permission_flags` du code. `404` si absent.

### 3.5 GET `/auth/profile/permissions` - `200`
```json
{ "data": { "user_id": "<uuid>", "flags": { "A01": false, "A61": true, "...": false } }, "message":"Permissions récupérées", "status":200, "error":null, "signature":"IDS" }
```
> `flags` contient **tous les codes du catalogue** (déterministe ; manquant = `default_enabled`/`false`). `ensureInitialized` matérialise à la volée.

### 3.6 GET `/users/:id/permissions` / PUT `/users/:id/permissions`
GET = flags effectifs complets de la cible. PUT merge partiel strict :
```json
{ "flags": { "A04": true, "A61": false } }
```
Codes inconnus (hors catalogue) ou valeurs non booléennes → `400`. Réponse `200` = flags effectifs complets.

## 4. Rôles & scoping

- `SUPERADMIN` : CRUD catalogue global ; lecture/écriture flags sur tout utilisateur ; bypass `PermissionGuard` (enforcement futur). `404` cible absente.
- `ADMIN` : lecture catalogue + gestion flags limitée à son `point_of_sale_id` (cible même PO, sinon `403` sans fuite cross-POS).
- `CASHIER` : lecture catalogue + ses propres flags via `/auth/profile/permissions`.

## 5. Migrations / init

- `1760100000000-CreateUserPermissionFlags` : table flags + backfill A01–A60. `1760200000000-AddUserCreatedBy` : `users.created_by`.
- `1760300000000-CreatePermissionCatalog` : table `permission_catalog`, seed baseline A01–A60 (NC), matérialisation flags pour tous les users.
- `UsersService.register` + seed : init flags sur le catalogue actif (idempotent).
- `1762400000000-GrantSalesPermissions` (2026-11-28) : `A40` et `A31` passent à `default_enabled = true` (nouveaux comptes) et sont accordées à **tous les admins et caissiers existants**. `down` : rétablit seulement le défaut du catalogue.
- `1762500000000-TicketCaisse` (2026-11-28) : `A01` (« Impression du ticket commande », libellé de la grille inchangé) passe à `default_enabled = true` et est accordée à **tous les admins et caissiers existants** ; elle est désormais vérifiée sur `GET /ventes/comptant/:id/ticket`. `down` : rétablit seulement le défaut du catalogue.

- `1762800000000-PermissionsGrilleFrontend` (2026-11-30) :
  - `A10`, `A11`, `A13`, `A14`, `A17` passent à `default_enabled = true` et sont accordées à tous les admins et caissiers existants ;
  - modes de paiement `DEVISES` et `COMPTE` ajoutés à `mode_paiement_enum` ;
  - `down` rétablit seulement le défaut du catalogue (les valeurs d'enum restent).

## 6. Enforcement (aligné sur le frontend, 2026-11-30)

L'API applique les **mêmes codes que le frontend** (document « Catalogue des permissions - Frontend IDS » du 2026-11-30). Le front masque les écrans et les boutons, et l'API refuse l'action si le droit manque : le front n'est plus la seule barrière.

**Mécanisme :**
- **Route** : `@RequirePermission(P.X, …)` exige **tous** les codes. `@RequireAnyPermission(P.X, P.Y)` en exige **au moins un**.
  - Le guard est `PermissionGuard`. Le module `UserPermissionsModule` est global.
  - Une méthode qui pose ses codes remplace ceux de la classe.
- **Contenu de la requête** (mode de paiement, monnaie) : `UserPermissionsService.assertAll(actor, codes)`, appelé dans le service.
- **Codes nommés** : `src/user-permissions/permission-codes.ts` (`P.SAISIE_VENTES` = `A11`, etc.). Le code n'écrit jamais `'A11'` en dur.
- **SUPERADMIN** : il passe les permissions de rôle habituelles. L’option A42 reste lue depuis son flag de compte et n’est pas activée par le bypass SUPERADMIN.

### Correspondance action → permission

| Action | Route / contrôle | Permission(s) |
|---|---|---|
| Ventes : consultation (BC, BL, ventes, rapports), factures, proformas | `/ventes/*` (GET), `/ventes/factures/*`, `/ventes/proformas/*` | `A40` |
| Créer une commande vente | `POST /ventes/commandes` | `A40` + `A11` |
| Créer un BL / une vente au comptant | `POST /ventes/livraisons`, `POST /ventes/comptant` | `A40` + `A31` + `A11` |
| Mode de paiement | service vente comptant | `MOBILE_MONEY` → `A13`, `CHEQUE` → `A14`, `DEVISES` → `A15`, `COMPTE` → `A16`, `CARTE` → `A17` ; `ESPECES`, `VIREMENT`, `AUTRE` libres |
| Saisir la monnaie du client (encaissé ≠ TTC) | service vente comptant | `A10` (sans `A10` : ne pas envoyer `montant_encaisse`, ou l'envoyer égal au TTC) |
| Vendre au-delà du stock | garde de stock (BL et vente comptant) | `409 Stock insuffisant`, sauf si A42 est activé sur le compte ; A42 ne s’applique pas aux bons de sortie, ajustements ou transferts |
| Ticket de caisse | `GET /ventes/comptant/:id/ticket` | `A40` + `A01` |
| Annuler une vente / une proforma | `POST /ventes/comptant/:id/annulation`, `POST /ventes/proformas/:id/annulation` | `A40` + `A31` + `A06` (vente) ; `A40` + `A06` (proforma) |
| Situation du stock, mouvements | `GET /stock/etat`, `GET /stock/mouvements` | `A05` **ou** `A25` |
| Bons d'entrée / sortie | `GET /stock/bons`, `POST /stock/bons-entree`, `/bons-sortie` | `A05` |
| Inventaires, transferts (toutes routes) | `/inventaires/*`, `/transferts/*` | `A05` |
| Achats (toutes routes) | `/achats/*` | `A24` |
| Clients (liste, détail, création, modification) | `/clients`, `/clients/:id` | `A09` |
| Supprimer un client | `DELETE /clients/:id` | `A09` + `A08` |
| Supprimer un article, une famille, un dépôt, un fournisseur, un point de vente | `DELETE /articles/:id`, `/article-families/:id`, `/depots/:id`, `/suppliers/:id`, `/point-of-sales/:id` | `A08` |
| Importer (Excel) | `POST /articles/import`, `POST /article-families/import` | `A33` |

**Routes non soumises à permission :**
- `GET /clients/select` (choix du client en caisse) ;
- ouverture et fermeture de caisse ;
- articles, familles, dépôts et fournisseurs hors suppression et import.

Elles restent contrôlées par **rôle**. Les codes non utilisés par le frontend (`A02`, `A03`, `A04`, `A07`, `A12`, `A18`–`A23`, NC) ne sont vérifiés nulle part.

### Refus

`403`, avec un corps lisible par le front :

```json
{ "statusCode": 403, "message": "Permission requise : A13", "error": "Forbidden", "code": "PERMISSION_REQUIRED", "missing": ["A13"] }
```

Avec `@RequireAnyPermission`, le message devient `Permission requise : A05 ou A25`, `missing` est vide et `any_of: ["A05","A25"]`. Les refus métier (`400`, `404`, `409`) gardent leur format.

### Valeurs par défaut (migration `1762800000000-PermissionsGrilleFrontend`)

- **Activés par défaut** (`default_enabled = true`), donc aussi pour tout nouveau compte : `A01`, `A10`, `A11`, `A13`, `A14`, `A17`, `A31`, `A40`.
- **Accordés à tous les admins et caissiers existants** par la migration : `A10`, `A11`, `A13`, `A14`, `A17`. La vente continue donc de fonctionner au déploiement.
- **Restent tels que l'admin les règle** : `A05`, `A06`, `A08`, `A09`, `A15`, `A16`, `A24`, `A25`, `A33`, `A42`. A42 est désactivé par défaut; son activation autorise uniquement les ventes au-delà du stock disponible.
- **`down`** : rétablit seulement le défaut du catalogue.

> ⚠️ **Au déploiement**, un admin sans `A05` / `A25` / `A24` / `A09` reçoit `403` sur le stock, les achats ou les clients, y compris hors interface. Il faut lui accorder ces codes (`PUT /users/:id/permissions`) avant de déployer.

### Réponses aux points du document frontend (§2 et §7)

| Point | Comportement de l'API |
|---|---|
| `POST /permissions/catalog` | **SUPERADMIN uniquement** (l'admin reçoit `403`). |
| `PATCH` / `DELETE` du catalogue | SUPERADMIN uniquement. L'admin ne peut donc modifier ou supprimer aucune entrée, réservée ou non. Le superadmin peut supprimer une entrée `reserved`. |
| Code immuable | `PATCH /permissions/catalog/:code` avec `code` dans le corps → `400` « property code should not exist ». |
| Format du code | `^[A-Z][A-Z0-9_]*\d*$` (insensible à la casse, mis en majuscules), de 2 à 16 caractères. **Le tiret `-` est refusé** (`400`) : le formulaire du front doit l'interdire aussi. |
| `PUT /users/:id/permissions` | Fusion partielle : seuls les codes envoyés changent. Un code inconnu ou une valeur non booléenne → `400`. L'admin est limité aux comptes de son PO. |
| `DELETE /permissions/catalog/:code` | Supprime aussi le flag chez tous les utilisateurs (même transaction). |
| `default_enabled` | Appliqué à la création de chaque compte (flags matérialisés) et à la création d'un code (pour tous les comptes existants). Un flag absent vaut `default_enabled`. |
| `GET /auth/profile/permissions` | Tout rôle connecté, pas seulement le caissier. `GET /auth/profile` renvoie aussi `permissions` et `permissions_bypass`. |

> **Historique.** Le correctif `RequirePermission` → `SetMetadata` date du 2026-11-28 : avant lui, les `@RequirePermission` de méthode n'étaient jamais vérifiés. La migration `1762400000000` accorde `A40`/`A31`.

## 7. Configuration modifiable

`src/config/user-permissions.config.ts` : baseline NC, noms de tables, pattern de code, message 403, bypass `SUPERADMIN`. Le catalogue runtime est **en base** (`permission_catalog`) via CRUD.

## 8. Sécurité & conformité (ISO 27001 / RGPD)

- **Contrôle d’accès** : JWT + rôles ; CRUD catalogue **SUPERADMIN only** ; gestion flags ADMIN scopée PO.
- **Validation stricte** : code format/longueur/unique, booléens, merge strict, `ParseUUIDPipe`.
- **Traçabilité (minimisation)** : `logger.warn` - création/MAJ/suppression catalogue (actor, code) ; merge flags (actor, target, **codes modifiés uniquement**). Aucun corps/secret/PII sensible, aucun dump complet. `AuditInterceptor` global inchangé.
- **RGPD** : minimisation (flags d’habilitation fonctionnels), pas de PII sensible ajoutée ; rétention logs selon politique.
- **NC** : `reserved` informatif/éditable (confirmé). Suppression catalogue supprime les flags associés (intégrité).
## Transaction / atomicité
- Traitements d’écriture (create/update/delete, et flows multi-étapes DB) exécutés dans une transaction TypeORM (DataSource.transaction/QueryRunner ou manager transactionnel). En cas d’erreur/exception, rollback automatique et aucune écriture partielle n’est persistée. Les effets externes non transactionnels (cache Redis, envoi mail, logs) ne sont pas couverts par la transaction DB.
