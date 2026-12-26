# Multi-tenant publishing, roles, and domains

## Decision

Keep the existing FastAPI resource pattern (`/tenants`, `/roles`, `/cms`) and add three services behind it:

1. `TenantDomainService` resolves a tenant from the request host and manages verified custom domains.
2. `AuthorizationService` authorizes actions from permissions granted through tenant memberships and roles.
3. `ContentPublishingService` owns post state changes, scheduled publishing, audit events, and cache invalidation.

The server, not the client, is the source of the tenant and of authorization. A public request gets its tenant from its verified host name. An authenticated management request gets its tenant from the caller's selected membership. Clients must never select another tenant by sending a `tenant_id` header or request field.

This preserves the current API shape:

- `/tenants/me` remains the current member's tenant-management entry point.
- `/roles` remains the role-management entry point.
- `/cms/posts/{post_id}/publish` and `/cms/posts/{post_id}/schedule` remain the publishing entry points.
- Existing `modules` on a tenant remain feature switches, not authorization.

## Current contract and required changes

The generated API contract already exposes tenant activation/modules, role permissions, role assignment, CMS publishing, and CMS scheduling. The contract does not expose domains. It also documents newly created roles as platform-wide. Add tenant-scoped custom roles without changing system roles.

| Existing capability | Keep | Change |
| --- | --- | --- |
| `/tenants/me` and `/tenants/{tenant_id}` | Tenant administration | Add nested domain routes. |
| `TenantOut.modules` | Per-tenant feature availability | Do not use modules as permissions. |
| `RoleOut.permissions` | Permission bundle | Add `scope` and optional `tenant_id` to role responses. |
| `/roles` | System-role management | Allow a tenant admin to create only tenant-scoped roles. |
| CMS publish/schedule routes | Content actions | Enforce named permissions and create an audit/outbox record transactionally. |

## Data model

Every tenant-owned record must have `tenant_id`. This includes CMS posts, menus, categories, media, invitations, devices, schedules, and domain records. Repository methods must filter it in every read, update, and delete.

```text
users
tenants
memberships              user_id, tenant_id, status
roles                    tenant_id nullable, scope, permissions, is_system_role
membership_roles         membership_id, role_id
tenant_domains           tenant_id, hostname, status, verification_token, is_primary
posts                    tenant_id, status, slug, scheduled_at, published_at
content_events           tenant_id, post_id, event_type, actor_membership_id, metadata
outbox_events            tenant_id, type, payload, processed_at
```

Use these constraints and indexes:

```sql
ALTER TABLE tenant_domains
  ADD CONSTRAINT tenant_domains_hostname_key UNIQUE (hostname);

CREATE UNIQUE INDEX posts_tenant_slug_key
  ON posts (tenant_id, slug);

CREATE INDEX posts_public_feed_idx
  ON posts (tenant_id, status, published_at DESC);

CREATE UNIQUE INDEX tenant_domains_one_primary_idx
  ON tenant_domains (tenant_id) WHERE is_primary AND status = 'active';
```

Normalize hostnames before storing or looking them up: lowercase, strip a final dot, and remove the port. Reject IP addresses, wildcard names, reserved platform domains, and domains that are already assigned.

### Roles and memberships

Users may belong to more than one tenant. Roles belong to a membership, not directly to a user. A role can be one of two scopes:

| Scope | `tenant_id` | Creator | Purpose |
| --- | --- | --- | --- |
| `system` | `NULL` | Platform super admin | Fixed platform role, such as `super_admin`. |
| `tenant` | Current tenant | Tenant admin with `tenant.role.manage` | Custom role usable only in that tenant. |

System roles cannot be edited or deleted by tenant admins. Tenant roles cannot contain any permission beginning with `platform.`.

Use permissions in application code, not role names:

```text
cms.post.create
cms.post.edit_own
cms.post.edit_any
cms.post.publish
cms.post.schedule
cms.menu.manage
tenant.member.manage
tenant.role.manage
tenant.domain.manage
platform.tenant.manage
```

The current frontend role-name checks are presentation-only. Replace them with the existing `GET /roles/my/permissions` response. The backend must enforce the same permission checks independently.

## Tenant resolution

Resolve public tenant context once, before routing to a service:

```python
@dataclass(frozen=True)
class TenantContext:
    tenant_id: UUID
    membership_id: int | None
    user_id: int | None
    permissions: frozenset[str]
    hostname: str | None

async def get_public_tenant_context(request: Request, db: Session = Depends(get_db)) -> TenantContext:
    hostname = normalize_host(request.headers.get("host", ""))
    domain = domain_repository.get_active_by_hostname(db, hostname)
    if domain is None:
        raise HTTPException(status_code=404, detail="Unknown domain")
    return TenantContext(domain.tenant_id, None, None, frozenset(), hostname)
```

For the authenticated application API, derive the active membership from the signed access token or a server-side session. Verify that the membership is active and that `tenant.is_active` is true. A selected tenant ID may be accepted only after that membership check; it is never an authorization shortcut.

When the API sits behind a proxy, configure trusted proxies and use the proxy's validated host forwarding. Do not blindly trust `X-Forwarded-Host` from the internet.

## Domain API

Add routes below the existing tenant resource:

```http
GET    /tenants/me/domains
POST   /tenants/me/domains
GET    /tenants/me/domains/{domain_id}
POST   /tenants/me/domains/{domain_id}/verify
PATCH  /tenants/me/domains/{domain_id}
DELETE /tenants/me/domains/{domain_id}
```

`POST /tenants/me/domains` accepts `{ "hostname": "farm-a.example.com" }` and returns a `pending` domain with DNS verification instructions. `verify` checks the required TXT/CNAME record and changes the state to `active`. `PATCH` may set an active domain as primary or disable it. All routes require `tenant.domain.manage`.

Suggested response shape:

```json
{
  "id": "uuid",
  "hostname": "farm-a.example.com",
  "status": "pending",
  "is_primary": false,
  "verification": {
    "method": "dns_txt",
    "record_name": "_farmapp-verify.farm-a.example.com",
    "expected_value": "farmapp-verify=..."
  }
}
```

## Role API

Keep the established route naming. Add or extend these operations:

```http
GET    /permissions
GET    /roles                         # system roles + caller tenant roles
POST   /roles                         # creates a tenant role for a tenant admin
PUT    /roles/{role_id}
DELETE /roles/{role_id}
GET    /members/{user_id}/roles
PUT    /members/{user_id}/roles       # atomically replaces tenant role set
GET    /roles/my/permissions
```

For a tenant admin, `POST /roles` must ignore or reject a supplied `tenant_id`; the service assigns `context.tenant_id`. It must validate every requested permission against the permission registry and reject `platform.*` permissions. Assigning a role requires that the target user has an active membership in the same tenant.

## Publishing service

Keep the current endpoint names. The service owns these valid transitions:

```text
draft     -> scheduled, published, archived
scheduled -> draft, published, archived
published -> archived
archived  -> draft
```

`publish` needs `cms.post.publish`; updating another author's post needs `cms.post.edit_any`; editing the caller's post needs `cms.post.edit_own`. Every lookup uses both `post_id` and `context.tenant_id`; return `404`, not another tenant's object or a cross-tenant authorization detail.

Perform a transition, audit event, and outbox record in one database transaction:

```python
def publish(self, context: TenantContext, post_id: int) -> Post:
    require(context, "cms.post.publish")
    with self.unit_of_work.transaction() as tx:
        post = self.posts.get_for_update(tx, post_id=post_id, tenant_id=context.tenant_id)
        if post is None:
            raise HTTPException(404, "Post not found")
        post.publish(now_utc())
        self.events.add(tx, ContentEvent.published(context, post))
        self.outbox.add(tx, OutboxEvent.cache_invalidate(context.tenant_id, post.id))
    return post
```

The scheduler claims due posts in small batches with row locking (`FOR UPDATE SKIP LOCKED` in PostgreSQL). It must re-check status and tenant activity, publish each post through the same service transition, and record the actor as `system`. Store timestamps in UTC; convert to local time only at the UI boundary.

## Modules and service boundaries

Keep modules as tenant product switches. Check the module before entering the feature service, then check permissions inside it:

```text
request -> tenant active -> module enabled -> permission allowed -> tenant-scoped data action
```

For example, CMS requires the `cms` module plus `cms.post.publish`; domain administration does not depend on the CMS module. This prevents a role from enabling a product that the tenant has not purchased and prevents a module from granting a user access.

## Rollout

1. Add the domain, membership-role, audit, and outbox migrations; backfill tenant IDs and role assignments.
2. Add centralized tenant-context dependencies and tenant-scoped repository helpers. Enable them in report-only logging first to find missing tenant filters.
3. Add domain APIs and DNS verification. Keep only verified, active domains in host resolution.
4. Add permission registry and permission enforcement while preserving existing system roles as permission bundles.
5. Change CMS transitions to the transaction/outbox workflow and deploy the scheduler worker.
6. Regenerate OpenAPI types, add frontend domain/role services, and replace UI role-name checks with permission checks.

Do not enable arbitrary customer domains until host resolution, DNS verification, and cross-tenant tests pass.
