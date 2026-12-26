# Experian: integration notes

Status: **not started with the bureau.** The app side is scaffolded and runs against our own backend contract
(`docs/BACKEND_CONTRACT.md`). Nothing below has been confirmed with Experian. Fill this in from your agreement
and sandbox documentation, and do not guess.

| Item | Value |
|---|---|
| Registered entity | Experian Credit Information Company of India |
| Provider id in code | `experian` |
| Access model chosen (direct or aggregator) | _to decide_ |
| Contract signed | _no_ |
| Sandbox credentials received | _no_ |
| UAT certified | _no_ |
| Production credentials | _no_ |

## To record once you have the documentation

- Base URLs for sandbox and production, and how requests are authenticated or signed (IP allow-listing,
  mutual TLS, API keys).
- The consumer authentication flow they require (mobile OTP, knowledge-based questions, redirect) and how
  it maps onto `verification` and `verification/confirm`.
- Score range and how to derive our `band`.
- How tradelines, enquiries and payment history are represented, and how each maps to `BureauReport`.
- Error codes and how each maps to `CONSENT_REQUIRED`, `NO_RECORD`, `OTP_INVALID` or `UNAVAILABLE`.
- Rate limits, timeouts, retention limits and mandatory disclaimers or branding.
- Sandbox test consumers (synthetic only). Record sanitised fixtures for contract tests, never real data.

## Backend adapter checklist

- [ ] Verification step implemented against the bureau
- [ ] Consent recorded with the contractual expiry
- [ ] Report normalised to the shape in `docs/BACKEND_CONTRACT.md`
- [ ] Bureau errors mapped to our five codes
- [ ] Retention job deletes data on expiry or withdrawal
- [ ] Contract tests built from sanitised sandbox fixtures
