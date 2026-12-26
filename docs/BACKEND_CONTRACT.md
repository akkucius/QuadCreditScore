# Backend contract (app to our own server)

The app never calls a bureau. It calls **our backend**, which holds the bureau credentials and does the
bureau call. This file is the contract for that backend. The app side is `src/bureaus/httpProvider.ts`;
the response validators are `src/bureaus/contract.ts`. Keep all three in step.

Nothing here describes any bureau's own API. Those details come from your signed agreement and sandbox
docs (see `docs/bureaus/`).

## Conventions

- Base URL is set at build time: `EXPO_PUBLIC_QCS_API_BASE_URL`. HTTPS is required, except `localhost`,
  `127.0.0.1` and `10.0.2.2` (Android emulator) for development. No credentials, query string or fragment
  in the base URL.
- Paths are `/v1/bureaus/{id}/...` where `{id}` is `cibil`, `experian`, `crif` or `equifax`.
- JSON only. Requests with a body send `Content-Type: application/json`.
- **PAN, mobile, date of birth and OTP appear only in POST bodies, never in URLs, headers or logs.**
- The app sends no cookies and does not cache responses.
- The app **does not retry**. A repeated verification could text a second OTP or bill a second pull, so make
  `POST .../verification` safe to call twice if you want, but do not rely on the app repeating it.
- Requests time out after 15 seconds on the app side.

## Authentication

Every request carries `Authorization: Bearer <token>`, a short-lived token that identifies the app user to
our backend. **User sign-in does not exist yet.** `src/bureaus/auth.ts` currently throws `NOT_CONFIGURED`, so a
build that switches a bureau live makes no request until sign-in is built. Build it first (for example phone
OTP login with short-lived tokens and secure storage), then replace `getAuthToken`.

The backend must bind consent and the stored identity to the authenticated user, not to anything the client
sends.

## Endpoints

### `POST /v1/bureaus/{id}/verification`

Start verification (the bureau's OTP or equivalent). Body is the user's identity:

```json
{ "fullName": "Demo User", "pan": "ABCDE1234F", "mobile": "9876543210", "dateOfBirth": "1990-01-01" }
```

`200`: `{ "challengeId": "<opaque string, 1-300 chars>" }`

The backend keeps the identity server-side against this user and challenge. It is not resent later.

### `POST /v1/bureaus/{id}/verification/confirm`

Body: `{ "challengeId": "...", "otp": "123456" }`. On success the backend records consent.

`200`:

```json
{ "bureau": "experian", "grantedAt": "2026-06-15T10:00:00Z", "expiresAt": "2026-12-12T10:00:00Z" }
```

`bureau` must equal `{id}`, both dates must be valid, and `expiresAt` must be after `grantedAt`. Set the
expiry from your bureau contract, not from the app's 180-day placeholder.

### `GET /v1/bureaus/{id}/report`

No body and no identity. Returns the normalised report if consent is active; otherwise `403`.

```json
{
  "bureau": "experian",
  "score": 742,
  "band": "good",
  "fetchedAt": "2026-06-15T10:00:00Z",
  "history":   [{ "month": "2026-05", "score": 735 }],
  "accounts":  [{ "id": "a1", "lender": "Example Bank", "type": "credit_card", "status": "active",
                  "limitOrAmount": 200000, "outstanding": 40000, "openedOn": "2022-01-10",
                  "paymentHistory": [true, true, false] }],
  "enquiries": [{ "lender": "Example Finance", "date": "2026-04-01", "purpose": "Credit card" }],
  "factors":   [{ "id": "payment_history", "label": "Payment history", "impact": "high",
                  "grade": "good", "value": 90, "summary": "..." }]
}
```

The app rejects the whole report (as `UNAVAILABLE`) if any of these fail:

| Field | Rule |
|---|---|
| `bureau` | equals `{id}` |
| `score` | integer inside the bureau's range (300 to 900 for all four today) |
| `band` | `poor`, `fair`, `good`, `very_good`, `excellent` |
| `fetchedAt`, `openedOn`, `date` | parseable date strings |
| `history[].month` | `YYYY-MM` |
| `accounts[].type` | `credit_card`, `home_loan`, `personal_loan`, `auto_loan`, `consumer_loan` |
| `accounts[].status` | `active`, `closed`, `overdue` |
| `accounts[].paymentHistory` | array of booleans, at most 36, `true` is paid on time |
| `factors[].id` | `payment_history`, `utilisation`, `credit_age`, `credit_mix`, `enquiries` |
| `factors[].impact` / `grade` | `high`/`medium`/`low` and `good`/`average`/`poor` |
| `factors[].value` | number from 0 to 100 |
| text fields | non-empty, at most 300 characters |
| each array | at most 200 items |

Unknown extra fields are dropped. Do not send fields the UI does not use, and never send the full PAN.

### `DELETE /v1/bureaus/{id}/consent`

Withdraw consent and delete everything stored for this user and bureau. `204` on success. A `404` is treated
as success (already withdrawn).

## Errors

Any non-2xx response should carry:

```json
{ "error": { "code": "CONSENT_REQUIRED", "message": "for your logs only" } }
```

`code` is one of `CONSENT_REQUIRED`, `NOT_CONFIGURED`, `NO_RECORD`, `OTP_INVALID`, `UNAVAILABLE`. The app
**never displays `message`**; it shows its own fixed text per code. If `code` is missing or unknown the app
falls back to the HTTP status:

| Status | Treated as |
|---|---|
| 403 | `CONSENT_REQUIRED` (the app then asks the user to verify again) |
| 404 | `NO_RECORD` |
| 422 | `OTP_INVALID` |
| 401, 429, 5xx, network failure, timeout, invalid JSON | `UNAVAILABLE` |

## Backend obligations

- Keep bureau credentials, certificates and signing keys in a secrets manager.
- Log consent and access events (who, bureau, time, purpose). **Never log request bodies or report contents.**
- Delete stored reports when consent expires or is withdrawn.
- Rate-limit per user, especially `verification`.
- Return `403` on `report` whenever consent is missing or expired.

## Going live for one bureau

1. Backend deployed over HTTPS with user sign-in, and `getAuthToken` implemented.
2. Build with `EXPO_PUBLIC_QCS_API_BASE_URL=https://...` and `EXPO_PUBLIC_QCS_LIVE_BUREAUS=experian`.
3. The other three bureaus stay on the mock. Settings shows **Live** only for the switched bureau.
4. Do not describe the app as showing four live bureaus until all four are switched.

`EXPO_PUBLIC_*` values are compiled into the app and readable by anyone who has it. Never put a secret in them.
