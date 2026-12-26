# Connecting the four bureau APIs

Today every bureau in QuadCreditScore is a **mock** (`src/bureaus/mockProvider.ts`) returning synthetic
data. This guide lists everything you need to replace a mock with a real, licensed integration for
**TransUnion CIBIL, Experian, CRIF High Mark and Equifax**.

> There is no public, self-serve consumer credit API for any of the four. Access is granted by each bureau
> under a commercial agreement and regulatory approval. Steps 1 to 4 below are paperwork and approvals,
> not code, and they take most of the time. Do not start by looking for endpoints.
>
> Bureau processes and RBI rules change. Treat this as a checklist of what to ask, and confirm each item
> with the bureau and your legal adviser.

## Part A: Business, legal and regulatory (shared by all four)

1. **Set up a legal entity.** A registered company or LLP with PAN, GST and a bank account. Bureaus
   contract with businesses, not individuals.
2. **Understand the regulatory frame.** Credit information companies are regulated under the Credit
   Information Companies (Regulation) Act, 2005, with RBI regulations and directions on top. Ask each
   bureau which access category your app falls into, and confirm the current RBI rules on consumer
   access, consent and data retention.
3. **Pick your access model.** Decide this before you contact anyone:

   | Model | How it works | Trade-off |
   |---|---|---|
   | **Direct with each bureau** | Separate agreement, credentials and certification per bureau. | Most control and lowest per-pull cost. Four contracts and four certifications. |
   | **Through an authorised aggregator** | One contract, one API, several bureaus behind it. | Faster. You depend on them and pay a margin. Verify the aggregator is authorised by each bureau. |
   | **Consumer downloads own report** | The user fetches a report from the bureau and uploads it. | No API access needed, but clunky and not a live score view. |

4. **Comply with the Digital Personal Data Protection Act, 2023.** You will process PAN, mobile number,
   date of birth and full credit history. Prepare a privacy notice, a consent mechanism that records
   purpose and version, a grievance officer, a retention and deletion policy, and a breach process.
5. **Prepare the security evidence bureaus ask for.** Typically a VAPT report, an information security
   policy, hosting and data-residency details, and sometimes ISO 27001 or SOC 2. Expect IP allow-listing
   and signed or mutually authenticated requests.
6. **Agree consent terms in each contract.** Consent scope, how long you may retain a report, and what you
   may and may not show or reuse. The app's 180-day consent expiry is a placeholder. Replace it with the
   figure in each contract.

## Part B: Per bureau

Do these once per bureau. They can run in parallel, and each bureau can go live independently.

| Bureau | Registered entity | Provider id in code |
|---|---|---|
| TransUnion CIBIL | TransUnion CIBIL Limited | `cibil` |
| Experian | Experian Credit Information Company of India | `experian` |
| CRIF High Mark | CRIF High Mark Credit Information Services | `crif` |
| Equifax | Equifax Credit Information Services | `equifax` |

For each one:

1. Contact the bureau's business or fintech partnerships team and ask for the **consumer-facing credit
   report and score API** (sometimes called a consumer or B2B2C product).
2. Complete their KYC, due diligence and security review.
3. Sign the agreement. Check pricing per pull, consent and retention clauses, dispute-handling duties, and
   whether you must show their branding or disclaimers.
4. Ask for the **API documentation and a sandbox or UAT environment**, with test credentials and test
   consumers.
5. Ask which **authentication flow** they require for the consumer. Common patterns are mobile OTP,
   knowledge-based questions, an alternate-mobile fallback, or a consent redirect. Flows differ between
   bureaus, so confirm each one.
6. Complete their **UAT and certification**, then get production credentials.
7. Record the response format, score range, rate limits, timeouts, error codes and any mandatory
   disclaimers in a short note in `docs/bureaus/<id>.md`.

## Part C: Technical build

### 1. Build your own backend first

Never call a bureau from the mobile app. Credentials would ship inside the APK and anyone could extract
them. Build a small server that holds the credentials and talks to the bureaus.

```
App  --HTTPS-->  Your backend  --signed/mTLS-->  Bureau API
```

Suggested endpoints, one set per bureau id:

| Method and path | Purpose |
|---|---|
| `POST /v1/bureaus/:id/verification` | Start the OTP or verification step. Returns `{ challengeId }`. |
| `POST /v1/bureaus/:id/verification/confirm` | Body `{ challengeId, otp }`. Records consent. |
| `GET /v1/bureaus/:id/report` | Returns a normalised `BureauReport`. 403 if consent is missing or expired. |
| `DELETE /v1/bureaus/:id/consent` | Withdraws consent and deletes stored data. |

### 2. Write one adapter per bureau on the server

Each adapter translates between the bureau's request and response formats and the shape the app already
uses (`src/bureaus/types.ts`). Normalise on the server so the app stays unchanged:

| App field | Map from the bureau response |
|---|---|
| `score`, `band` | Score value. Derive `band` with the same thresholds as `bandFor`. |
| `accounts[]` | Tradelines: lender, type, status, limit or sanctioned amount, current balance, opened date, 12-month payment history. |
| `enquiries[]` | Enquiry segment: lender, date, purpose. |
| `history[]` | Score history if provided. If not, store snapshots yourself over time. |
| `factors[]` | Computed by you from accounts and enquiries. Bureaus rarely supply these. |

Map bureau errors onto `BureauErrorCode` (`CONSENT_REQUIRED`, `NO_RECORD`, `OTP_INVALID`,
`UNAVAILABLE`) so the UI handles them already.

### 3. Secure the backend

- Keep bureau credentials, certificates and signing keys in a secrets manager. Rotate them.
- Authenticate app users to your backend, for example with phone OTP login and short-lived tokens.
- Never put PAN, mobile or OTP in URLs or logs.
- Log consent and access events (who, bureau, time, purpose), never report contents.
- Set timeouts, limited retries and per-user rate limits. Make verification calls idempotent.
- Run a retention job that deletes reports when consent expires or is withdrawn.

### 4. The app side is already built

`src/bureaus/httpProvider.ts` implements `CreditBureauProvider` against your backend, and
`src/bureaus/contract.ts` validates every response. The exact request and response shapes are in
[BACKEND_CONTRACT.md](BACKEND_CONTRACT.md). Build the backend to that contract.

To switch one bureau live, set these at build time (see `.env.example`):

```
EXPO_PUBLIC_QCS_API_BASE_URL=https://api.example.com
EXPO_PUBLIC_QCS_LIVE_BUREAUS=experian
```

Every other bureau stays on the mock. If a bureau is switched live without a valid HTTPS backend URL it
shows as not connected instead of falling back to demo data. A live build also needs user sign-in:
`src/bureaus/auth.ts` is a placeholder that refuses to make requests until you implement it.

The Settings screen shows **Live** instead of **Demo data** automatically, because it reads `isLive`.

Also, before you ship live data:
- Store the backend URL in app config (`expo-constants`), not in source.
- Add TLS certificate pinning for your backend.
- Set `android:allowBackup="false"`.
- Keep reports in memory only, or encrypt anything persisted using Keystore-backed storage.
- Protect the app with `BiometricPrompt` tied to a Keystore key, not a plain "unlocked" flag.

### 5. Test

1. Run against each bureau's **sandbox** with their test consumers.
2. Record sanitised, synthetic fixtures and write contract tests for each adapter. The app-side provider and
   validators already have unit tests (`npm test`); backend adapters need their own.
3. Test the failure paths: wrong OTP, no record, consent expired, bureau timeout, bureau down.
4. Complete each bureau's UAT sign-off, then a VAPT of your backend and app.

### 6. Go live, one bureau at a time

1. Keep the others on the mock provider behind a flag so the app always works.
2. Flip one bureau to `HttpBureauProvider` once its production credentials and sign-off are in place.
3. Monitor errors and latency, then repeat for the next bureau.
4. Never label the app "four bureaus live" until all four are connected. While some are mock, the
   Settings chip says so, and your store listing should match.

## Checklist

| # | Step | CIBIL | Experian | CRIF | Equifax |
|---|---|---|---|---|---|
| 1 | Contract signed | | | | |
| 2 | Sandbox credentials received | | | | |
| 3 | Adapter written and tested | | | | |
| 4 | UAT certified | | | | |
| 5 | Production credentials | | | | |
| 6 | Switched to live in `registry.ts` | | | | |

Shared items to tick once: legal entity, DPDP notice and consent flow, grievance officer, VAPT, backend
deployed, retention job, TLS pinning, app lock hardening, trademark clearance.
