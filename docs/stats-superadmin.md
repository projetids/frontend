# Stats / Tableau de bord - Intégration API (IDS API)

Base URL : `/api/v1` (préfixe global). Réponses enveloppe IDS (`ok/fail`, `signature: "IDS"`). Auth : Bearer JWT (`JwtAuthGuard` + `RolesGuard`). Tag Swagger : `Stats / Tableau de bord`. Contrôleur : `StatsController`, préfixe `/stats`.

## Scoping & rôles

| Rôle | Accès |
|---|---|
| `SUPERADMIN` | global (tous les points de vente) ; peut filtrer par `point_of_sale_id` optionnel |
| `ADMIN` | limité à son propre `point_of_sale_id` (du JWT) - `403` si aucun PO associé |
| `CASHIER` | **aucun accès** au tableau de bord : tous les endpoints `/stats/*` → `403`. Effectif depuis le correctif `@Roles` du 2026-11-27 (avant, les `@Roles` de méthode n'étaient pas appliqués et le caissier recevait `200`). Le caissier suit ses ventes via `GET /caisses/session-courante`. |

Le paramètre `point_of_sale_id` est ignoré (ou forcé à `null` = tous) pour un `SUPERADMIN` qui ne le précise pas ; pour un `ADMIN`, il est toujours forcé à son propre PO.

## Endpoints

| Méthode | Path | Description | Rôles |
|---|---|---|---|
| `GET` | `/stats/dashboard` | KPIs du tableau de bord : ventes (CA HT/TTC, nb), stock (nb articles, valeur stock achat, stock bas), utilisateurs (total + répartition par rôle) | `SUPERADMIN`, `ADMIN` |
| `GET` | `/stats/ventes` | Statistiques des ventes par période : CA, nombre de ventes, répartition par mode de paiement, ventes récentes | `SUPERADMIN`, `ADMIN` |
| `GET` | `/stats/stock` | État du stock : nb articles, valeur stock (achat & vente HT), nb articles stock bas | `SUPERADMIN`, `ADMIN` |
| `GET` | `/stats/utilisateurs` | Répartition des utilisateurs par rôle (total + détail) | `SUPERADMIN`, `ADMIN` |
| `GET` | `/stats/superadmin` | **Tableau de bord central du superadmin**, toute la plateforme en un seul appel : résumé, utilisateurs, activité et réactivité, points de vente, évolution du CA, caisses et alertes. Voir la section dédiée. | `SUPERADMIN` uniquement |

## Query params (tous les endpoints)

| Param | Type | Requis | Description |
|---|---|---|---|
| `date_from` | string (ISO 8601) | non | Date de début de période (filtre `created_at >=`) |
| `date_to` | string (ISO 8601) | non | Date de fin de période (filtre `created_at <=`) |
| `point_of_sale_id` | uuid | non | PO à filtrer (SUPERADMIN : optionnel, tous si omis ; ADMIN : forcé à son PO) |

> Si `date_to < date_from` → `400 BAD_REQUEST`. Si date invalide → `400 BAD_REQUEST`.

## Exemples

### `GET /stats/dashboard`

```http
GET /api/v1/stats/dashboard?date_from=2026-01-01T00:00:00Z&date_to=2026-01-31T23:59:59Z
Authorization: Bearer <access_token>
```

Réponse `200` :

```json
{
  "data": {
    "ventes": { "total_ht": 1250000, "total_ttc": 1500000, "nb_ventes": 45 },
    "stock": { "nb_articles": 120, "valeur_stock_achat": 620000, "stock_bas": 8 },
    "utilisateurs": { "total": 6, "par_role": [ { "role": "superadmin", "count": 1 }, { "role": "admin", "count": 2 }, { "role": "cashier", "count": 3 } ] },
    "period": { "date_from": "2026-01-01T00:00:00.000Z", "date_to": "2026-01-31T23:59:59.000Z" }
  },
  "message": "KPIs du tableau de bord",
  "status": 200,
  "error": null,
  "signature": "IDS"
}
```

### `GET /stats/ventes`

```http
GET /api/v1/stats/ventes?date_from=2026-01-01T00:00:00Z&date_to=2026-01-31T23:59:59Z&point_of_sale_id=<uuid>
Authorization: Bearer <access_token>
```

Réponse `200` :

```json
{
  "data": {
    "total_ht": 1250000,
    "total_ttc": 1500000,
    "nb_ventes": 45,
    "par_moyen_paiement": [
      { "mode_paiement": "ESPECES", "total_ht": 750000, "count": 30 },
      { "mode_paiement": "MOBILE_MONEY", "total_ht": 350000, "count": 10 },
      { "mode_paiement": "CARTE", "total_ht": 150000, "count": 5 }
    ],
    "ventes_recentes": [
      { "vente_id": "<uuid>", "vente_code": "VCP-00001-20260131", "montant_ttc": 45000, "created_at": "2026-01-31T14:30:00.000Z" }
    ],
    "period": { "date_from": "2026-01-01T00:00:00.000Z", "date_to": "2026-01-31T23:59:59.000Z" }
  },
  "message": "Statistiques des ventes",
  "status": 200,
  "error": null,
  "signature": "IDS"
}
```

### `GET /stats/stock`

```http
GET /api/v1/stats/stock?point_of_sale_id=<uuid>
Authorization: Bearer <access_token>
```

Réponse `200` :

```json
{
  "data": { "nb_articles": 120, "valeur_stock_achat": 620000, "valeur_stock_vente": 900000, "stock_bas": 8, "point_of_sale_id": "<uuid>" },
  "message": "État du stock",
  "status": 200,
  "error": null,
  "signature": "IDS"
}
```

### `GET /stats/utilisateurs`

```http
GET /api/v1/stats/utilisateurs?point_of_sale_id=<uuid>
Authorization: Bearer <access_token>
```

Réponse `200` :

```json
{
  "data": { "total": 6, "par_role": [ { "role": "superadmin", "count": 1 }, { "role": "admin", "count": 2 }, { "role": "cashier", "count": 3 } ], "point_of_sale_id": "<uuid>" },
  "message": "Répartition des utilisateurs",
  "status": 200,
  "error": null,
  "signature": "IDS"
}
```

## Tableau de bord superadmin - `GET /stats/superadmin` (2026-11-30)

**Accès :** rôle `SUPERADMIN` uniquement (`ADMIN` et `CASHIER` → `403`). C'est un seul appel en lecture seule, pour l'écran d'accueil du superadmin.

**Contenu :** service `SuperadminDashboardService` (`src/stats/superadmin-dashboard.service.ts`) et migration `1762900000000-SuiviConnexions`.

### Paramètres (query)

| Param | Format | Défaut | Description |
|---|---|---|---|
| `date_from` | `AAAA-MM-JJ` | `date_to` − 29 jours | Début de période |
| `date_to` | `AAAA-MM-JJ` | aujourd'hui | Fin de période (incluse) |
| `granularite` | `jour` \| `semaine` \| `mois` | `jour` si ≤ 62 j, `semaine` si ≤ 400 j, sinon `mois` | Découpage des courbes (semaine ISO, du lundi au dimanche) |
| `point_of_sale_id` | uuid | tous | Restreint **tout** le tableau de bord à un point de vente. Les superadmins, qui n'ont pas de PV, sortent alors des comptes. |

**Période précédente :** même durée, juste avant `date_from`. Elle sert aux comparaisons (`evolution_pct`).

**Erreurs :**
- `400` : date mal formée, `date_from` > `date_to`, ou trop de périodes (au plus 400 jours, 160 semaines ou 60 mois) ;
- `404` : `point_of_sale_id` inconnu.

### Réponse : `data`

Les montants sont des **nombres** arrondis à 2 décimales. Le **CA** additionne les ventes au comptant `VALIDEE` et les BL `VALIDE` : c'est le même calcul que `/ventes/report/*`. Les ventes annulées n'y entrent pas.

| Clé | Contenu |
|---|---|
| `period` | `{ date_from, date_to, jours, granularite, point_of_sale_id }` |
| `resume` | Cartes d'accueil : `points_de_vente { total, avec_ventes }`, `ca_ttc`, `ca_ht`, `nb_ventes`, `panier_moyen_ttc`, `ca_ttc_precedent`, `evolution_pct` (`null` si la période précédente est à 0), `utilisateurs`, `utilisateurs_actifs_7j`, `demandes_admin_en_attente`, `caisses_ouvertes`, `alertes { critique, attention, info }` (nombre d'alertes par niveau) |
| `utilisateurs` | Voir le détail ci-dessous |
| `activite` | Voir le détail ci-dessous |
| `points_de_vente[]` | Classés par CA décroissant. Champs : `rang`, `point_of_sale_id`, `point_of_sale_code`, `name`, `ca_ttc`, `ca_ht`, `nb_ventes`, `panier_moyen_ttc`, `part_ca_pct`, `ca_ttc_precedent`, `evolution_pct`, `caissiers` (actifs), `caissiers_actifs_7j`, `caisses_ouvertes`, `articles`, `articles_en_rupture` (stock ≤ 0), `valeur_stock_achat_ht`, `ventes_annulees`, `ventes_annulees_ttc` |
| `evolution` | `granularite`, `precedent { date_from, date_to, ca_ttc }`, `evolution_pct`, `series[] { periode, ca_ttc, ca_ht, nb_ventes }` (**périodes vides incluses**, `periode` = premier jour de la période), et `par_point_de_vente[] { point_of_sale_id, point_of_sale_code, name, series[] { periode, ca_ttc, nb_ventes } }` |
| `caisses_et_alertes` | Voir le détail ci-dessous |

**`utilisateurs` :**
- `total`, `par_role { superadmin, admin, cashier }`, `par_statut { active, pending, rejected }` ;
- `nouveaux_periode { total, par_role }` : comptes créés sur la période ;
- `mot_de_passe_jamais_change { total, par_role }` : comptes actifs dont le mot de passe n'a jamais été changé ;
- `par_point_de_vente[] { point_of_sale_id, point_of_sale_code, name, admins, caissiers, caissiers_actifs, en_attente }` ;
- `demandes_admin_en_attente { nb, plus_ancienne_jours, items[] }` : au plus 20 demandes, de la plus ancienne à la plus récente. Champs : `user_id`, `user_name`, `user_mail`, `user_phone`, `created_at`, `point_of_sale_code`, `point_of_sale_name`, `attente_jours`.

**`activite` :**
- `suivi_depuis` : date du premier enregistrement ;
- `comptes { actifs, actifs_aujourdhui, actifs_7j, actifs_30j, taux_activite_7j_pct, jamais_connectes, dormants }` et `par_role[]`, avec les mêmes champs par rôle ;
- `connexions { reussies, echouees, utilisateurs_distincts, echecs_par_motif, series[] { periode, reussies, echouees, utilisateurs } }` : sur la période ;
- `reactivite_nouveaux_comptes { comptes_crees, deja_connectes, delai_moyen_premiere_connexion_heures, mot_de_passe_change }` : comptes admin et caissier créés sur la période ;
- `derniers_connectes[]` : 10 comptes, avec `last_login_at` et `last_activity_at` ;
- `comptes_les_plus_inactifs[]` : 10 comptes actifs, avec `jours_inactif`.

**`caisses_et_alertes` :**
- `alertes[] { type, niveau, nb, message }`, classées `critique`, puis `attention`, puis `info` ;
- `ouvertes[] { session_code, business_date, opened_at, caissier, point_of_sale_code, point_of_sale_name, oubliee }` ;
- `ecarts { caisses_fermees, avec_ecart, total, manques, excedents, plus_importants[] }` : caisses fermées sur la période, avec les 10 plus gros écarts ;
- `stock_negatif { nb, items[] }` : par article et dépôt ;
- `connexions_echouees { dernieres_24h, comptes_inconnus_24h, ips_distinctes_24h, seuil_par_compte, comptes_cibles[] }` ;
- `ventes_annulees { nb, montant_ttc }`.

### Activité et réactivité des comptes : définitions

Le suivi commence à la migration `1762900000000`. Avant elle, aucune connexion n'était enregistrée : juste après le déploiement, presque tous les comptes apparaissent « jamais connectés ». Le front peut afficher « Suivi depuis le … » avec `activite.suivi_depuis`.

| Indicateur | Définition |
|---|---|
| Actif aujourd'hui / 7 j / 30 j | `users.last_activity_at` dans la fenêtre. Ce champ est mis à jour à chaque **login** et à chaque **rafraîchissement du token**, soit environ toutes les 15 minutes tant que l'application est ouverte. Seuls les comptes actifs (`active`) sont comptés. |
| Jamais connecté | compte actif sans `last_login_at` |
| Dormant | compte actif dont la dernière activité date de plus de 30 jours |
| Connexions réussies / échouées | journal `connexions_utilisateurs`, une ligne par `POST /auth/login` |
| Délai moyen de première connexion | entre la création du compte et son premier login réussi, en heures |

**Motifs d'échec** (`echecs_par_motif`) :
- `INVALID_PASSWORD` : compte connu, mauvais mot de passe ;
- `UNKNOWN_ACCOUNT` : email inconnu ;
- `ACCOUNT_PENDING` : compte en attente de validation ;
- `ACCOUNT_REJECTED` : compte refusé ou désactivé ;
- `TOO_MANY_ATTEMPTS` : login bloqué après 5 échecs.

**Données personnelles :** le journal ne stocke **jamais l'email** tapé. Il garde `user_id` (si le compte existe), le rôle, le PV, l'IP et le navigateur (255 caractères au plus). La purge n'est pas encore automatisée : il faut définir une durée de conservation (RGPD).

### Alertes (`caisses_et_alertes.alertes`)

Une alerte n'apparaît que si `nb > 0`.

| `type` | `niveau` | Déclencheur |
|---|---|---|
| `CAISSE_OUBLIEE` | critique | caisse encore ouverte depuis un jour précédent |
| `ECHECS_CONNEXION` | critique | compte avec au moins 3 échecs (mauvais mot de passe ou blocage) en 24 h |
| `ECART_CAISSE` | attention | caisses fermées avec un écart sur la période |
| `STOCK_NEGATIF` | attention | article et dépôt à stock < 0 (peut résulter d'une vente autorisée par A42; vérifier et corriger le solde) |
| `DEMANDES_ADMIN` | attention | demandes d'admin en attente de validation |
| `VENTES_ANNULEES` | info | ventes au comptant annulées sur la période |
| `MOTS_DE_PASSE_TEMPORAIRES` | info | comptes actifs dont le mot de passe n'a jamais été changé |
| `COMPTES_DORMANTS` | info | comptes sans activité depuis plus de 30 jours |

### Exemple

```http
GET /api/v1/stats/superadmin?date_from=2026-11-01&date_to=2026-11-30
Authorization: Bearer <token superadmin>
```

```json
{
  "data": {
    "period": { "date_from": "2026-11-01", "date_to": "2026-11-30", "jours": 30, "granularite": "jour", "point_of_sale_id": null },
    "resume": {
      "points_de_vente": { "total": 2, "avec_ventes": 1 },
      "ca_ttc": 49500, "ca_ht": 44300, "nb_ventes": 15, "panier_moyen_ttc": 3300,
      "ca_ttc_precedent": 0, "evolution_pct": null,
      "utilisateurs": 6, "utilisateurs_actifs_7j": 3, "demandes_admin_en_attente": 0, "caisses_ouvertes": 0,
      "alertes": { "critique": 1, "attention": 1, "info": 2 }
    },
    "points_de_vente": [
      { "rang": 1, "point_of_sale_code": "POS-SEED-001", "name": "Point de vente Principal", "ca_ttc": 49500, "nb_ventes": 15,
        "panier_moyen_ttc": 3300, "part_ca_pct": 100, "evolution_pct": null, "caissiers": 1, "caissiers_actifs_7j": 1,
        "caisses_ouvertes": 0, "articles": 3, "articles_en_rupture": 1, "valeur_stock_achat_ht": 2990000, "ventes_annulees": 2 }
    ],
    "activite": {
      "suivi_depuis": "2026-11-29T21:53:09.917Z",
      "comptes": { "actifs": 6, "actifs_aujourdhui": 3, "actifs_7j": 3, "actifs_30j": 3, "taux_activite_7j_pct": 50, "jamais_connectes": 3, "dormants": 0 },
      "connexions": { "reussies": 3, "echouees": 4, "utilisateurs_distincts": 3, "echecs_par_motif": { "INVALID_PASSWORD": 3, "UNKNOWN_ACCOUNT": 1 }, "series": [ { "periode": "2026-11-30", "reussies": 3, "echouees": 4, "utilisateurs": 3 } ] }
    },
    "caisses_et_alertes": {
      "alertes": [
        { "type": "ECHECS_CONNEXION", "niveau": "critique", "nb": 1, "message": "1 compte(s) avec au moins 3 échecs de connexion en 24 h" },
        { "type": "ECART_CAISSE", "niveau": "attention", "nb": 3, "message": "3 caisse(s) fermée(s) avec un écart sur la période" }
      ]
    }
  },
  "message": "Tableau de bord superadmin", "status": 200, "error": null, "signature": "IDS"
}
```

L'exemple est abrégé. La réponse complète fait environ 25 Ko sur 30 jours et 2 PV.

## Ventes annulées

Depuis le 2026-11-28, les agrégats de ventes (`/stats/dashboard`, `/stats/ventes` : CA, nombre, par mode de paiement, ventes récentes) ne comptent que les ventes au comptant `VALIDEE` ; les ventes annulées (`POST /ventes/comptant/:id/annulation`) sont exclues. Pour l'analyse par jour / semaine / mois et par caissier, voir `GET /ventes/report/periodes` et `GET /ventes/report/par-caissier` (`docs/ventes/integration.md`).

## Erreurs notables

- `401` : non authentifié (token manquant/invalide/expiré).
- `403` : rôle requis (`SUPERADMIN` ou `ADMIN`) ou ADMIN sans `point_of_sale_id` associé.
- `400` : `date_from`/`date_to` invalide, ou `date_to < date_from`.

## Fichiers
- `src/stats/superadmin-dashboard.service.ts`, `src/stats/dto/superadmin-dashboard.dto.ts` (tableau de bord superadmin) ; `src/users/connexion-utilisateur.entity.ts` + migration `1762900000000-SuiviConnexions` (suivi des connexions)

- `src/stats/stats.controller.ts` - contrôleur, endpoints, décorateurs Swagger.
- `src/stats/stats.service.ts` - service d’agrégation (SQL via QueryBuilder, scoping POS).
- `src/stats/dto/stats-query.dto.ts` - DTO de requête (`date_from`, `date_to`, `point_of_sale_id`).
- `src/stats/stats.module.ts` - module, câblé dans `src/app.module.ts`.

## Transaction / atomicité

Lectures seulement (QueryBuilder agrégat), aucune écriture. Pas de transaction requise.

## Swagger (contrat complet à jour)

```
http://localhost:5000/docs
```
