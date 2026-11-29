# Statut d'implémentation des API — Frontend IDS

> Croisement entre le catalogue OpenAPI (`docs/docs-json.json`) et le code frontend (`src/`).
> Un endpoint est considéré **Implémenté** si son chemin (avec paramètre `{id}`) est présent dans le code source (via `apiRequest`, `apiFetchBinary`, `buildUrl` ou `fetch`).

**Date :** 2026-11-30
**Total endpoints OpenAPI :** 137
**Implémentés :** 125
**Non implémentés :** 12

---

## Endpoints NON implémentés (12)

| Méthode | Endpoint | Note |
|---------|----------|------|
| GET | `/health` | Monitoring backend — non nécessaire au frontend |
| GET | `/point-of-sales/me/settings/logo` | Logo du ticket du PO de l'utilisateur connecté (seule la variante `/{id}` est implémentée) |
| GET | `/suppliers/select` | Liste select fournisseurs — le frontend utilise `/suppliers` |
| POST | `/ventes/factures/{id}/email` | Envoi de la facture par email (non implémenté côté UI) |
| GET | `/ventes/factures/{id}/envois` | Historique des envois email d'une facture (non implémenté) |
| POST | `/ventes/proformas` | Création de facture proforma (non implémenté) |
| GET | `/ventes/proformas` | Liste des proformas (non implémenté) |
| GET | `/ventes/proformas/{id}` | Détail d'une proforma (non implémenté) |
| GET | `/ventes/proformas/{id}/pdf` | PDF proforma (non implémenté) |
| POST | `/ventes/proformas/{id}/email` | Envoi proforma par email (non implémenté) |
| GET | `/ventes/proformas/{id}/envois` | Historique envois proforma (non implémenté) |
| POST | `/ventes/proformas/{id}/annulation` | Annulation proforma (non implémenté) |

> Recommandation : les proformas et l'envoi d'email de facture sont les gros chantiers manquants. Le reste est optionnel/monitoring.

---

## Tableau complet (137 endpoints)

Légende : ✅ Implémenté · ❌ Non implémenté

### Achats (11)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/achats/commandes` |
| ✅ | GET | `/achats/commandes` |
| ✅ | GET | `/achats/commandes/{id}` |
| ✅ | POST | `/achats/receptions` |
| ✅ | GET | `/achats/receptions` |
| ✅ | GET | `/achats/receptions/{id}` |
| ✅ | POST | `/achats/factures` |
| ✅ | GET | `/achats/factures` |
| ✅ | GET | `/achats/factures/{id}` |
| ✅ | GET | `/achats/report/par-article` |
| ✅ | GET | `/achats/report/par-famille` |

### Articles (8)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/articles` |
| ✅ | GET | `/articles` |
| ✅ | POST | `/articles/pricing/preview` |
| ✅ | POST | `/articles/import` |
| ✅ | GET | `/articles/select` |
| ✅ | GET | `/articles/{id}` |
| ✅ | PATCH | `/articles/{id}` |
| ✅ | DELETE | `/articles/{id}` |

### Auth (23)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/auth/register` |
| ✅ | POST | `/auth/login` |
| ✅ | POST | `/auth/forgot-password` |
| ✅ | POST | `/auth/reset-password` |
| ✅ | POST | `/auth/refresh` |
| ✅ | GET | `/auth/session` |
| ✅ | POST | `/auth/logout` |
| ✅ | POST | `/auth/logout-session` |
| ✅ | GET | `/auth/profile` |
| ✅ | PATCH | `/auth/profile` |
| ✅ | DELETE | `/auth/profile` |
| ✅ | POST | `/auth/caisiers` |
| ✅ | POST | `/auth/change-password` |
| ✅ | GET | `/auth/admins` |
| ✅ | GET | `/auth/admins/pending` |
| ✅ | GET | `/auth/caisiers/pending` |
| ✅ | PUT | `/auth/admins/{id}/validate` |
| ✅ | PUT | `/auth/caisiers/{id}/validate` |
| ✅ | PUT | `/auth/caisiers/{id}/reactivate` |
| ✅ | PUT | `/auth/admins/{id}/reject` |
| ✅ | PUT | `/auth/admins/{id}/reactivate` |
| ✅ | PUT | `/auth/caisiers/{id}/reject` |
| ✅ | GET | `/auth/users` |

### Caisses (7)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/caisses/ouverture` |
| ✅ | GET | `/caisses/session-courante` |
| ✅ | POST | `/caisses/fermeture` |
| ✅ | GET | `/caisses/rapport-journalier` |
| ✅ | GET | `/caisses` |
| ✅ | GET | `/caisses/{id}` |
| ✅ | POST | `/caisses/{id}/fermeture` |

### Clients (6)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/clients` |
| ✅ | GET | `/clients` |
| ✅ | GET | `/clients/select` |
| ✅ | GET | `/clients/{id}` |
| ✅ | PATCH | `/clients/{id}` |
| ✅ | DELETE | `/clients/{id}` |

### Dépôts (6)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/depots` |
| ✅ | GET | `/depots` |
| ✅ | GET | `/depots/select` |
| ✅ | GET | `/depots/{id}` |
| ✅ | PATCH | `/depots/{id}` |
| ✅ | DELETE | `/depots/{id}` |

### Familles d'articles (7)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/article-families` |
| ✅ | GET | `/article-families` |
| ✅ | GET | `/article-families/select` |
| ✅ | GET | `/article-families/{id}` |
| ✅ | PATCH | `/article-families/{id}` |
| ✅ | DELETE | `/article-families/{id}` |
| ✅ | POST | `/article-families/import` |

### Fournisseurs (6)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/suppliers` |
| ✅ | GET | `/suppliers` |
| ❌ | GET | `/suppliers/select` |
| ✅ | GET | `/suppliers/{id}` |
| ✅ | PATCH | `/suppliers/{id}` |
| ✅ | DELETE | `/suppliers/{id}` |

### Health (1)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ❌ | GET | `/health` |

### Inventaires (3)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/inventaires` |
| ✅ | GET | `/inventaires` |
| ✅ | GET | `/inventaires/{id}` |

### Permissions utilisateur (POS) (7)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | GET | `/permissions/catalog` |
| ✅ | POST | `/permissions/catalog` |
| ✅ | PATCH | `/permissions/catalog/{code}` |
| ✅ | DELETE | `/permissions/catalog/{code}` |
| ✅ | GET | `/auth/profile/permissions` |
| ✅ | GET | `/users/{id}/permissions` |
| ✅ | PUT | `/users/{id}/permissions` |

### Point de vente (13)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/point-of-sales` |
| ✅ | GET | `/point-of-sales` |
| ✅ | GET | `/point-of-sales/select` |
| ✅ | GET | `/point-of-sales/export` |
| ✅ | GET | `/point-of-sales/me/settings` |
| ❌ | GET | `/point-of-sales/me/settings/logo` |
| ✅ | GET | `/point-of-sales/{id}/settings/logo` |
| ✅ | PUT | `/point-of-sales/{id}/settings/logo` |
| ✅ | DELETE | `/point-of-sales/{id}/settings/logo` |
| ✅ | PATCH | `/point-of-sales/{id}/settings` |
| ✅ | GET | `/point-of-sales/{id}` |
| ✅ | PATCH | `/point-of-sales/{id}` |
| ✅ | DELETE | `/point-of-sales/{id}` |

### Stats / Tableau de bord (4)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | GET | `/stats/dashboard` |
| ✅ | GET | `/stats/ventes` |
| ✅ | GET | `/stats/stock` |
| ✅ | GET | `/stats/utilisateurs` |

### Stock (4)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/stock/bons-entree` |
| ✅ | POST | `/stock/bons-sortie` |
| ✅ | GET | `/stock/mouvements` |
| ✅ | GET | `/stock/etat` |

### Transferts (3)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/transferts` |
| ✅ | GET | `/transferts` |
| ✅ | GET | `/transferts/{id}` |

### Ventes (15)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/ventes/commandes` |
| ✅ | GET | `/ventes/commandes` |
| ✅ | GET | `/ventes/commandes/{id}` |
| ✅ | POST | `/ventes/livraisons` |
| ✅ | GET | `/ventes/livraisons` |
| ✅ | GET | `/ventes/livraisons/{id}` |
| ✅ | POST | `/ventes/comptant` |
| ✅ | GET | `/ventes/comptant` |
| ✅ | GET | `/ventes/comptant/{id}` |
| ✅ | GET | `/ventes/comptant/{id}/ticket` |
| ✅ | POST | `/ventes/comptant/{id}/annulation` |
| ✅ | GET | `/ventes/report/ca-par-article` |
| ✅ | GET | `/ventes/report/ca-par-famille` |
| ✅ | GET | `/ventes/report/periodes` |
| ✅ | GET | `/ventes/report/par-caissier` |

### Ventes — Factures (6)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ✅ | POST | `/ventes/factures` |
| ✅ | GET | `/ventes/factures` |
| ✅ | GET | `/ventes/factures/{id}` |
| ✅ | GET | `/ventes/factures/{id}/pdf` |
| ❌ | POST | `/ventes/factures/{id}/email` |
| ❌ | GET | `/ventes/factures/{id}/envois` |

### Ventes — Factures proforma (7)

| Statut | Méthode | Endpoint |
|--------|---------|----------|
| ❌ | POST | `/ventes/proformas` |
| ❌ | GET | `/ventes/proformas` |
| ❌ | GET | `/ventes/proformas/{id}` |
| ❌ | GET | `/ventes/proformas/{id}/pdf` |
| ❌ | POST | `/ventes/proformas/{id}/email` |
| ❌ | GET | `/ventes/proformas/{id}/envois` |
| ❌ | POST | `/ventes/proformas/{id}/annulation` |

---

*Généré par croisement OpenAPI ↔ code source frontend.*