# Wish Pool

The Wish Pool is a public co-creation surface at `/wishpool/`. The landing page
keeps a short invitation section and footer link that lead to the dedicated
page, rather than embedding the full interface in the home story. A wish posted
in one browser is stored in PostgreSQL and appears in every other browser on the
same page.

## Product behavior

- Posting is anonymous to the public. A signed, HttpOnly device cookie is used
  only for rate limits and support toggles.
- Each wish card has a direct `+1` action, so people can show support without
  opening a detail view.
- Each open card shows an automatically updated relative creation time.
- The board has an in-page **願望池 / 已實現** (Wishes / Fulfilled) tab control.
  It stays on `/wishpool/` (no extra URL, so no sitemap or nginx change). The
  fulfilled tab lists wishes the team has completed, newest first, with their
  `+1` count and fulfilled date. A team reply is shown as a
  "NYCU LIFE 團隊回覆" bubble on both fulfilled and open cards.
- New wishes and `+1` counts are pushed to other open browsers immediately over
  a same-origin Server-Sent Events stream. The page does not poll while that
  stream is connected. It refreshes once when the stream reconnects, and falls
  back to a 10-second refresh (only while the page is visible) when a proxy or
  temporary network cannot keep the stream open.
- The board shows the newest 24 wishes and a **看更多願望** (Show more wishes)
  button that loads 24 older ones at a time, with a "shown / total" count, so
  new wishes never push older ones out of reach. Live refreshes keep every
  loaded page up to date.
- A **排序** (Sort by) control switches both tabs between **最新** (Newest, the
  default) and **最多共鳴** (Most supported), so a well-supported older wish is
  not buried under newer ones. The API does the sorting, across every page.
- Search and category filters appear once a tab has more than six wishes. The API has
  no search, so using them first loads every page of that tab; "no match" therefore
  means none of the published wishes match. An empty result offers the query as a new wish.
- While someone types a wish, the form lists up to two similar open wishes with a
  `+1` button (`src/lib/wish-search.ts`, compared in the browser; nothing is sent).
- After posting, the form becomes a receipt with the review steps. Rate limits and other
  failures are explained in the page language and keep the text.
- A `+1` shows at once. If the request fails, the count goes back and the message
  appears on that card.
- On wide screens the form stays beside the board; phones start with one field.
- Every new wish is stored as `pending` and never appears publicly until an
  administrator approves it from `/wishpool/admin/`. The submitter sees a
  confirmation that the wish is waiting for review; the public list and the
  SSE stream only change when an administrator publishes, hides, or restores a
  wish, or when someone adds a `+1`.
- New wishes use a short entrance transition, while the list and its clickable
  cards stay still and predictable. Reduced-motion preferences disable the
  optional transition.

## Runtime architecture

The SvelteKit site remains fully static. `/api/wishes` is routed by Traefik to a
small Go service on the same origin; every other path continues to nginx. The
API owns its PostgreSQL tables and a migration hook runs before the deployment
rolls out. `GET /api/wishes/events` is the long-lived SSE endpoint used only as
an invalidation signal; browsers still fetch the canonical list from
`GET /api/wishes`, so the event stream never carries wish content.

Required environment variables:

- `DATABASE_URL`
- `WISH_COOKIE_SECRET` (at least 32 characters)
- `WISH_ADMIN_TOKEN`
- `WISH_SERVICE_CLIENTS` (optional; see [Service (BFF) access](#service-bff-access))
- `ENVIRONMENT` (optional: `production`, `development` or `test`; selects the
  trusted BFF, see [Signed BFF requests](#signed-bff-requests))
- `PORT` (optional, defaults to `3001`)

The dev GitOps overlay generates durable database and application credentials
through External Secrets and OpenBao. The database has a retain reclaim policy.

## Moderation API

The API has an unlisted browser workspace at `/wishpool/admin/`. Operators sign
in through the Authentik OIDC provider on `auth.nycu.one`; every identity
successfully authenticated by that provider receives an eight-hour, signed,
`HttpOnly`, `Secure`, `SameSite=Lax` session. The browser never receives an
OAuth access token, client secret, or `WISH_ADMIN_TOKEN`. OIDC identity is keyed
by the stable provider `sub` claim rather than email.

The authorization-code flow uses PKCE S256, a nonce, and a signed ten-minute
state cookie. Admin writes made with the browser session also require a
same-origin request. The public Wish Pool remains available when Authentik is
unavailable because OIDC discovery happens lazily only when an administrator
starts login.

`WISH_ADMIN_TOKEN` remains a CLI-only break-glass credential. Retrieve it
through the cluster's normal secret-access process and use it only over HTTPS:

```sh
curl -H "Authorization: Bearer $WISH_ADMIN_TOKEN" \
  'https://landing.dev.nycu.one/api/wishes/admin?visibility=pending'

curl -X PATCH \
  -H "Authorization: Bearer $WISH_ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"visibility":"published"}' \
  'https://landing.dev.nycu.one/api/wishes/admin/WISH_ID'
```

Valid visibility values are `published`, `pending`, and `hidden`.

### Status and team reply

Moderation visibility and processing status are separate. `status` is `open`
(default) or `fulfilled`; only `published` wishes are ever public, whatever
their status. `PATCH /api/wishes/admin/{id}` accepts any non-empty combination
of these optional fields:

```json
{
	"visibility": "published",
	"status": "fulfilled",
	"reply": "校車即時位置已經在 App 上線！"
}
```

- `status: "fulfilled"` sets `fulfilledAt` the first time; `"open"` clears it.
- `reply` is trimmed, keeps line breaks, and holds at most 1000 characters.
  `""` clears the reply and `repliedAt`; `repliedAt` only moves when the text
  changes.
- An empty body (`{}`), unknown fields, or invalid values return `400`.

`GET /api/wishes/admin` takes `visibility` (default `pending`) and an optional
`status=open|fulfilled`. The browser workspace exposes the same controls:
**標記為已實現 / 重新開啟**, **撰寫回覆 / 編輯回覆 / 清除回覆**, and a progress
filter. Live SSE invalidation fires whenever a published wish changes or a
visibility changes; editing an unpublished wish is silent.

The workspace keeps the last change until the next one, with a **復原** (Undo) button that
sends the previous value back. If the session expires while a reply is being saved, the
text is kept in this browser tab (`sessionStorage`) and reopened after signing in.

Existing databases are migrated by the same idempotent `migrate` hook:
existing rows become `open` wishes with no reply.

OIDC requires the issuer, client ID, and redirect URL together; the API fails
to start on a partial or insecure configuration:

```text
WISH_OIDC_ISSUER=https://auth.nycu.one/application/o/wishpool-admin/
WISH_OIDC_CLIENT_ID=wishpool-admin
WISH_OIDC_REDIRECT_URL=https://nycu.life/api/wishes/auth/callback
```

The provider must register the redirect URL exactly. Dev uses a separate
`wishpool-admin-dev` provider/client
and `https://landing.dev.nycu.one/api/wishes/auth/callback`. Both deployed
clients are public OAuth clients secured with PKCE S256, so they do not use a
client secret. `WISH_OIDC_CLIENT_SECRET` remains optional for a separately
registered confidential client and must never be committed to Git.

### CMS gate

`/api/wishes/auth/gate` is the Traefik forwardAuth target for the Ghost CMS
at `/cms/` (`docs/ghost.md`). It answers `204` for a valid admin session (read
from the `Path=/cms` copy of the session cookie, `nycu_cms_session`). A
signed-out navigation gets `302` to `/api/wishes/auth/login?return=/cms/…`, and
any other signed-out request gets `401`. `return` only accepts local paths under
`/cms/`; the callback falls back to `/wishpool/admin/` for anything else.

After OIDC, the gate includes the NYCU One subject, display name, and email in
the short-lived CMS identity token. Ghost resolves that email to an existing
staff user, so Ghost roles and edit history stay per person. A first sign-in
without a staff account creates a Contributor account (see `docs/ghost.md`).

## Wish JSON

Every public and admin endpoint returns wishes in this shape (`visibility` is
never exposed):

```json
{
	"id": "0fa3a41d-e488-422b-a9ea-730067a2e4d8",
	"title": "希望校車可以看到即時位置",
	"detail": "",
	"category": "transport",
	"status": "fulfilled",
	"reply": "校車即時位置已經在 NYCU LIFE App 上線！",
	"repliedAt": "2026-10-02T04:00:00Z",
	"fulfilledAt": "2026-10-01T08:00:00Z",
	"supportCount": 128,
	"supportedByMe": true,
	"createdAt": "2026-08-12T10:00:00Z"
}
```

`category` is one of `life`, `transport`, `learning`, `space`, `other`.
`reply` is `""` when there is no reply; `repliedAt` and `fulfilledAt` are
`null` when unset.

## Service (BFF) access

The NYCU LIFE Super App reads and posts wishes through its server-side BFF.
Browser rate limits and `+1` de-duplication are keyed by the device cookie,
which a BFF cannot use, so trusted servers authenticate with a service token
and name the end user per request instead.

### Configuration

`WISH_SERVICE_CLIENTS` is a comma-separated list of `name:token` pairs:

```text
WISH_SERVICE_CLIENTS=superapp:<random token, at least 32 characters>
```

- Names use lowercase letters, digits, `-` or `_` (at most 32 characters).
- Tokens are 32–512 visible ASCII characters with no spaces. Generate one with
  `openssl rand -base64 48 | tr -d '\n'`.
- The API refuses to start on a malformed entry, a duplicate name or token, or
  a token equal to `WISH_ADMIN_TOKEN`. Tokens are compared in constant time and
  are never logged; startup logs only the client names.
- An empty or unset value disables service access.

Provision the token the same way as the other Wish API credentials. Store it
in OpenBao next to the API's existing application secrets, and add a
`WISH_SERVICE_CLIENTS` key to the landing overlay's External Secrets mapping
in `nycu-life/k8s-manifests`. Then give the Super App BFF the same token
(without the `superapp:` prefix) through its own ExternalSecret. Never commit
it to Git. To rotate, add a second client name with the new token, switch the
BFF over, then remove the old entry.

### Headers

| Header                                  | Required for              | Notes                                                                                       |
| --------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------- |
| `Authorization: Bearer <token>`         | every service request     | Any bearer credential on a public endpoint must be a valid service token, otherwise `401`.  |
| `X-Wish-Actor: <opaque stable user id>` | writes; optional on reads | 1–128 visible ASCII characters. Use a stable, non-personal id (for example a hashed `sub`). |

The API derives the actor as `HMAC-SHA256(WISH_COOKIE_SECRET, "svc:" + client + ":" + actor)`.
The same app user therefore keeps the same rate-limit bucket and `+1` state.
Different clients that send the same actor id never collide, and a service
actor never matches a browser cookie actor. Service requests never receive
cookies, and they skip the browser same-origin check because they carry no
`Origin`. Cookie-based browser writes still require a same-origin request.

A service token **never** grants admin access. `/api/wishes/admin*` returns
`401` for a service token even alongside an admin session cookie. The admin
token (`WISH_ADMIN_TOKEN`) is not a service token: sending it to a public
endpoint returns `401`.

### Signed BFF requests

The Super App BFF is moving from the shared token to request-bound JWTs signed
with its own RS256 key. Both are accepted during the migration: a request with
the shared token behaves exactly as described above, and the shared token is
removed only after the production BFF signs every request.

`ENVIRONMENT` selects the trusted BFF, using the same names and values as the
other NYCU LIFE services:

| `ENVIRONMENT`         | Trusted issuer                 | JWKS                                                 |
| --------------------- | ------------------------------ | ---------------------------------------------------- |
| `production`          | `https://app-api.nycu.one`     | `https://app-api.nycu.one/.well-known/jwks.json`     |
| `development`, `test` | `https://app-api.dev.nycu.one` | `https://app-api.dev.nycu.one/.well-known/jwks.json` |
| unset or empty        | none: signed requests are off  |                                                      |

Unset keeps signed requests off, so a production pod deployed before
`ENVIRONMENT` is set never trusts the dev BFF: a JWT bearer is rejected with
`401` and only the shared token works, as before. Any other value stops the API
at startup. Keys are cached for ten minutes; an unknown `kid` refetches the JWKS
at most every 30 seconds. If the JWKS has never loaded, signed requests get
`503` while shared-token requests keep working.

Each request carries `Authorization: Bearer <JWT>` with header `alg: RS256` and
`kid`, and these claims:

| Claim               | Value                                                                          |
| ------------------- | ------------------------------------------------------------------------------ |
| `iss`               | the trusted issuer above                                                       |
| `aud`               | `wish-api` (a single audience)                                                 |
| `azp`               | `super-app-bff`                                                                |
| `sub`               | the end-user actor, exactly what `X-Wish-Actor` carries today (see below)      |
| `method`            | the HTTP method, uppercase                                                     |
| `path`              | the request URI with its query exactly as sent, e.g. `/api/wishes?status=open` |
| `body_sha256`       | lowercase hex SHA-256 of the raw body (`e3b0c442…b855` for an empty body)      |
| `jti`               | a fresh UUID; a reused `jti` is rejected until it expires                      |
| `iat`, `nbf`, `exp` | lifetime at most 60 seconds; 10 seconds of clock skew is allowed               |

`sub` replaces `X-Wish-Actor`: it is optional on reads and required wherever the
actor header is required. A signed request's actor is derived exactly like the
shared token's `superapp` client (`HMAC-SHA256(WISH_COOKIE_SECRET, "svc:superapp:" + sub)`),
so an app user keeps their wishes, `+1` state and rate limit when the BFF
switches. The BFF may still send `X-Wish-Actor`, but it must equal `sub`;
otherwise the request is `401`. A token failing any check is `401`, and a
signed request never grants admin access.

### Endpoints

| Method and path                    | Actor header | Success response                                                         |
| ---------------------------------- | ------------ | ------------------------------------------------------------------------ |
| `GET /api/wishes?status=open`      | optional     | `200 {"data": [Wish…], "meta": {…}}` (newest first; see paging below)    |
| `GET /api/wishes?status=fulfilled` | optional     | `200 {"data": [Wish…], "meta": {…}}` (most recently fulfilled first)     |
| `POST /api/wishes`                 | required     | `201 {"data": Wish, "meta": {"pending": true}}`                          |
| `POST /api/wishes/{id}/support`    | required     | `200 {"data": {"supported": true, "supportCount": 43}}` (toggles the +1) |

`status` defaults to `open`. Lists are paged so older wishes stay reachable:
`limit` (1–100, default 24) and `offset` (default 0) select the page, and
`meta` is `{"total": 57, "limit": 24, "offset": 0}`, where `total` counts every
published wish with that status. More pages exist while
`offset + data.length < total`. An invalid `limit` or `offset` returns `400`.
`sort` is `newest` (default) or `popular`, which lists the most supported
wishes first and breaks ties by recency; any other value returns `400`.
The pool can change between requests, so a client that pages should de-duplicate
by `id`. `supportedByMe` needs the actor.

A new wish body is
`{"title": "…", "detail": "…", "category": "life"}`. The title holds 4–120
characters and the detail at most 500. Every new wish is `pending` until an
administrator publishes it, exactly as for browsers. `GET /api/wishes/events`
(SSE) needs no authentication; it only signals that lists changed.

### My wishes

Service clients only. A browser request without a bearer credential gets `401`:
a device cookie is too easily lost to manage wishes by. The end user is the
`X-Wish-Actor` (required) the wishes were posted with, so the BFF must send the
same stable id every time.

| Method and path                | Success response                                                       |
| ------------------------------ | ---------------------------------------------------------------------- |
| `GET /api/wishes/mine`         | `200 {"data": [OwnWish…]}` (newest 100, every review state)            |
| `PATCH /api/wishes/mine/{id}`  | `200 {"data": OwnWish}`; body has any of `title`, `detail`, `category` |
| `DELETE /api/wishes/mine/{id}` | `204` (withdraws the wish)                                             |

`OwnWish` is the [Wish JSON](#wish-json) plus:

- `visibility`: `pending` (awaiting review), `published` (public), or `hidden`
  (not shown publicly).
- `editable`: `true` only while `pending`. Edits after review would bypass
  moderation, so they return `409`.
- `withdrawable`: `false` once the wish is `fulfilled`; withdrawing it returns `409`.

Edits follow the same rules as a new wish (title 4–120 characters, detail at
most 500, a known category). A withdrawn wish disappears from every list,
including this one and the moderation queue, and can no longer be supported,
edited, or moderated. The row stays in the database for abuse review.
Someone else's wish, or a withdrawn one, returns `404`.

### Errors and limits

Errors use `{"error": {"message": "…"}}`.

| Status | When                                                                                           |
| ------ | ---------------------------------------------------------------------------------------------- |
| `400`  | invalid JSON or fields, invalid `status`, missing or invalid `X-Wish-Actor` on a service write |
| `401`  | unknown, malformed, or non-`Bearer` credential (`WWW-Authenticate: Bearer`)                    |
| `404`  | wish not found or not published (support toggle), or not the actor's own wish (my wishes)      |
| `409`  | editing a reviewed wish, or withdrawing a fulfilled one                                        |
| `429`  | more than three new wishes per actor per hour (`Retry-After: 3600`)                            |
| `500`  | `the Wish Pool is temporarily unavailable`                                                     |

Rate limits apply per derived actor, so each app user gets the same allowance
as a browser: three wishes per rolling hour and one `+1` per wish. Reads are
not rate limited by the API. The BFF should cache or throttle its own traffic.

### Examples

```sh
API=https://nycu.life/api/wishes
TOKEN=…   # the superapp token from the secret store

curl -H "Authorization: Bearer $TOKEN" -H 'X-Wish-Actor: user-7f3a9c' \
  "$API?status=fulfilled"

curl -X POST -H "Authorization: Bearer $TOKEN" -H 'X-Wish-Actor: user-7f3a9c' \
  -H 'Content-Type: application/json' \
  -d '{"title":"希望校車能顯示即時擁擠度","detail":"","category":"transport"}' \
  "$API"

curl -X POST -H "Authorization: Bearer $TOKEN" -H 'X-Wish-Actor: user-7f3a9c' \
  "$API/WISH_ID/support"

curl -H "Authorization: Bearer $TOKEN" -H 'X-Wish-Actor: user-7f3a9c' "$API/mine"

curl -X PATCH -H "Authorization: Bearer $TOKEN" -H 'X-Wish-Actor: user-7f3a9c' \
  -H 'Content-Type: application/json' -d '{"detail":"補充：尖峰時段最需要"}' \
  "$API/mine/WISH_ID"

curl -X DELETE -H "Authorization: Bearer $TOKEN" -H 'X-Wish-Actor: user-7f3a9c' \
  "$API/mine/WISH_ID"
```

## Local development

Run PostgreSQL and the API on port 3001, then start the existing Vite dev
server. Vite proxies `/api/wishes` to the Go process.

```sh
cd api
DATABASE_URL='postgres://…' go run ./cmd/wish-api migrate
DATABASE_URL='postgres://…' \
WISH_COOKIE_SECRET='at-least-32-characters-long' \
WISH_ADMIN_TOKEN='local-admin-token' \
go run ./cmd/wish-api
```

For a local OIDC client, use a loopback callback such as
`http://127.0.0.1:3001/api/wishes/auth/callback`; non-loopback HTTP callbacks
are rejected.

For frontend-only visual work, append `?wish-preview=1` while using the Vite
development server. The preview data includes open wishes (one with a team
reply) and fulfilled wishes with replies, so both tabs can be reviewed without
the API. Preview mode never runs in a production build.
