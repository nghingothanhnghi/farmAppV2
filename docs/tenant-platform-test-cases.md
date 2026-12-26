# Test cases: multi-tenant publishing, roles, and domains

## Test data

Use two active tenants and two users in automated tests:

| Identifier | Setup |
| --- | --- |
| Tenant A | Active, `cms` enabled, domain `farm-a.example.test`. |
| Tenant B | Active, `cms` enabled, domain `farm-b.example.test`. |
| Alice | Active member of Tenant A with `tenant.domain.manage`, `tenant.role.manage`, `cms.post.publish`, and `cms.post.edit_any`. |
| Bob | Active member of Tenant B with equivalent permissions. |
| Author A | Active Tenant A member with `cms.post.create` and `cms.post.edit_own` only. |
| Post A | Tenant A draft with slug `weekly-update`. |
| Post B | Tenant B published post with the same slug. |

Use a transaction rollback fixture for repository/service tests and a temporary database or isolated schema for integration tests. Freeze time for publishing/scheduling tests.

## Domain management

| ID | Layer | Scenario | Expected result |
| --- | --- | --- | --- |
| DOM-01 | API | Alice creates `new.farm-a.example.test`. | `201`; domain belongs to Tenant A and is `pending`; verification token is returned. |
| DOM-02 | API | Alice creates an already-normalized hostname using mixed case and a trailing dot. | Host is normalized to lowercase without the trailing dot. |
| DOM-03 | API | Alice creates Tenant B's active hostname. | `409`; existing mapping remains unchanged. |
| DOM-04 | API | User without `tenant.domain.manage` creates a domain. | `403`; no domain row is written. |
| DOM-05 | Service | DNS record is absent during verification. | Domain remains `pending`; response is not `active`. |
| DOM-06 | Service | DNS record exactly matches the verification challenge. | Domain becomes `active`; `verified_at` is set. |
| DOM-07 | API | Alice sets an active Tenant A domain as primary. | `200`; it is the only active primary domain of Tenant A. |
| DOM-08 | API | Alice sets a pending domain as primary. | `422`; current primary remains unchanged. |
| DOM-09 | Middleware | Anonymous `Host: farm-a.example.test` requests a public post. | Tenant A context is used; Tenant A content is returned. |
| DOM-10 | Middleware | Anonymous request uses an unknown host. | `404`; no fallback tenant or content leak. |
| DOM-11 | Security | Request supplies a forged `X-Tenant-ID: tenant-b`. | Tenant selection is unchanged; header is ignored or rejected. |
| DOM-12 | Security | Untrusted client supplies `X-Forwarded-Host`. | Client value is not used to select a tenant. |

## Memberships, roles, and permissions

| ID | Layer | Scenario | Expected result |
| --- | --- | --- | --- |
| ROLE-01 | Service | Alice creates a tenant role with `cms.post.publish`. | Role has `scope=tenant` and `tenant_id=Tenant A`. |
| ROLE-02 | API | Tenant admin sends `tenant_id=Tenant B` when creating a role. | `tenant_id` is ignored or request is `422`; a Tenant B role is never created. |
| ROLE-03 | API | Alice creates a role containing `platform.tenant.manage`. | `422`; role is not created. |
| ROLE-04 | API | Alice changes a system role. | `403`; system role remains unchanged. |
| ROLE-05 | API | Alice assigns a Tenant A role to Bob, who belongs only to Tenant B. | `404` or `422`; no assignment is created. |
| ROLE-06 | Service | Replace Author A's roles with a valid role set. | Previous tenant role assignments are removed and new ones are committed atomically. |
| ROLE-07 | Transaction | One requested role ID is invalid during replacement. | Error response; all prior role assignments remain unchanged. |
| ROLE-08 | API | `GET /roles/my/permissions` for Author A. | Only permissions inherited from Author A's Tenant A roles are returned. |
| ROLE-09 | Security | Alice's token selects Tenant B without a Tenant B membership. | `403`/`401`; no Tenant B context. |
| ROLE-10 | Security | A suspended membership uses any management route. | `403`; no service action occurs. |

## CMS publication

| ID | Layer | Scenario | Expected result |
| --- | --- | --- | --- |
| PUB-01 | API | Alice publishes Post A. | `200`; status is `published`, `published_at` is UTC, audit/outbox records exist. |
| PUB-02 | API | Author A publishes Post A without `cms.post.publish`. | `403`; post and audit state do not change. |
| PUB-03 | API | Author A edits their own draft with `cms.post.edit_own`. | `200`; update succeeds. |
| PUB-04 | API | Author A edits another Tenant A author's post without `cms.post.edit_any`. | `403`; post remains unchanged. |
| PUB-05 | Security | Alice requests `POST /cms/posts/{Post B}/publish`. | `404`; Post B is unchanged and its existence is not disclosed. |
| PUB-06 | API | Alice schedules Post A for a future UTC time. | `200`; status is `scheduled`, `scheduled_at` is stored in UTC. |
| PUB-07 | Worker | Due scheduled post is claimed by one worker. | It changes once to `published`; event/outbox are written once. |
| PUB-08 | Concurrency | Two workers poll the same due post. | Exactly one transition and one publish event; the other worker skips it. |
| PUB-09 | Worker | Scheduled post belongs to a now-suspended tenant. | It is not published; an observable failure/review event is recorded. |
| PUB-10 | Transaction | Outbox insert fails while publishing. | Transaction rolls back; post stays in its previous state. |
| PUB-11 | API | Anonymous request asks for Tenant A's Post A from `farm-a.example.test`. | Published post is returned. |
| PUB-12 | API | Anonymous request asks for draft/scheduled/archived content. | `404` or equivalent non-disclosure response. |
| PUB-13 | API | Tenant A and Tenant B each publish slug `weekly-update`. | Both succeed; each resolves only on its own domain. |

## Module gates and regression checks

| ID | Layer | Scenario | Expected result |
| --- | --- | --- | --- |
| MOD-01 | API | Tenant A has CMS disabled; Alice has publish permission. | `403`; no post transition occurs. |
| MOD-02 | API | CMS enabled; Alice lacks publish permission. | `403`; module availability does not grant access. |
| MOD-03 | API | Tenant B is suspended. | All tenant management and CMS actions return the existing suspended-tenant response. |
| REG-01 | Contract | OpenAPI is regenerated after route/model changes. | Schema contains domain routes, new models, and role scope fields; frontend type generation succeeds. |
| REG-02 | Frontend | UI receives only `cms.post.edit_own`. | It hides/disables publish and edit-any actions, while backend tests still enforce denial. |
| REG-03 | Observability | A successful publish is processed by the outbox worker. | Cache invalidation/webhook is emitted with the correct tenant and post identifiers. |

## FastAPI integration-test outline

The API tests should use the same production dependencies with overrides only for the database, DNS verifier, clock, and outbox transport:

```python
def test_cross_tenant_publish_returns_not_found(client, alice_token, post_b):
    response = client.post(
        f"/cms/posts/{post_b.id}/publish",
        headers={"Authorization": f"Bearer {alice_token}"},
    )

    assert response.status_code == 404
    assert load_post(post_b.id).status == "published"

def test_domain_host_selects_correct_public_tenant(client, post_a):
    response = client.get(
        f"/cms/posts/slug/{post_a.slug}",
        headers={"Host": "farm-a.example.test"},
    )

    assert response.status_code == 200
    assert response.json()["id"] == post_a.id
```

Run repository/service tests on each pull request. Run API, worker-concurrency, and DNS-verification integration tests in CI against PostgreSQL, because SQLite does not validate PostgreSQL row-locking behavior.
