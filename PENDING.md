# Pending work

Last updated: 2026-12-26. Status of each item is stated as it actually is. "Not verified" means it was
never checked, not that it is believed to be fine.

## Blocking for real data

- [ ] **Sign bureau agreements** with TransUnion CIBIL, Experian, CRIF High Mark and Equifax, or with an
      authorised aggregator. See [docs/PROVIDER_INTEGRATION.md](docs/PROVIDER_INTEGRATION.md).
- [ ] **Build the backend** that holds bureau credentials and exposes the four endpoints the app expects.
      The contract is written down in [docs/BACKEND_CONTRACT.md](docs/BACKEND_CONTRACT.md); no backend exists.
- [ ] **User sign-in.** `src/bureaus/auth.ts` is a placeholder that throws `NOT_CONFIGURED`, so a live build
      makes no requests until real authentication and secure token storage exist.
- [ ] **Write one adapter per bureau** on the backend, mapping responses to `BureauReport`.
- [x] App side done: `HttpBureauProvider`, response validators and build-time switches are scaffolded and
      unit-tested against a fake `fetch`. **It has never talked to a real server**, and every bureau still runs
      on the mock. Experian is first in line: notes in [docs/bureaus/experian.md](docs/bureaus/experian.md), all
      to be filled in from the agreement and sandbox docs. Nothing is assumed about Experian's real API.
- [ ] When a backend exists: run the app against it (sandbox) end to end, and adjust the contract if needed.
- [ ] "Erase my details" clears local data but does not tell the user if a server-side revoke failed
      (`eraseAll` returns the failed bureaus; no UI uses it yet). Add a notice or a retry.
- [ ] **Bureau UAT and certification**, then production credentials.
- [ ] **Equifax** is only a mock like the others. No Equifax API was found or assumed.

## Legal and compliance

- [ ] **Trademark clearance** for "QuadCreditScore": IP India (classes 9, 36, 42), Play Store, App Store,
      domains and social handles. Only a limited web search was done, which is not clearance.
- [ ] **Choose a licence.** The Expo template's `LICENSE` (copyright Expo) was removed because it did not
      describe this project. Add the licence you want.
- [ ] **Privacy policy, terms of use, DPDP Act notice, grievance officer.** None written.
- [ ] **Consent and retention periods** must match each bureau contract. 180 days is a placeholder.

## Security hardening (before any live data)

- [ ] TLS certificate pinning for the backend.
- [ ] `android:allowBackup="false"`.
- [ ] Biometric app lock using `BiometricPrompt` bound to a Keystore key, not a presence-only check.
- [ ] Decide on persistence. Today everything is in memory and is lost on reload, by design.
- [ ] Root or integrity attestation (Play Integrity) if the threat model needs it.
- [ ] VAPT of the app and backend.

## Build and release

- [ ] **No APK has been built.** It needs `npx eas-cli login` then
      `npx eas-cli build -p android --profile preview`, or a local Android SDK. Neither was done.
- [ ] Real app icon, adaptive icon and splash screen. These are still the Expo defaults.
- [ ] Play Store listing, screenshots, data-safety form.

## Quality

- [x] Unit tests added (`npm test`, jest-expo): `bandFor` boundaries, mock provider consent/OTP/expiry/revoke,
      report shape and determinism, and the registry (36 tests). A mutation check (removing the consent
      guard) made 5 of them fail, so they do catch regressions.
- [ ] Still untested: React components and screens, `CreditContext` (load/verify/erase/revoke flows), and the
      live provider stub. Add contract tests for each real adapter when it is built.
- [x] Accounts and Settings screens checked in a desktop browser at 375x812 (2026-12-24): cards, enquiries,
      masked PAN/mobile, Withdraw consent and Erase my details all behave. Still not checked on a device.
- [ ] **Not verified on a device.** The app was bundled for Android and exercised in a desktop browser
      only. No emulator or phone run.
- [x] Lint and typecheck pass (`npx @expo/agent-cli lint`, `npx tsc --noEmit`) as of this commit.
- [x] Equifax tab clipping fixed: four equal-width tabs, no horizontal scroll (checked at 375px wide).
- [x] Modal back link now reads "Home, back".
- [x] "Erase my details" now also wipes reports and selection from memory (it previously left a connected
      bureau's report in memory, which reappeared after re-onboarding).
- [ ] Accessibility pass (screen reader order, contrast, touch target sizes).

## Product ideas, not started

- [ ] Hindi and other regional languages.
- [ ] Score change alerts and monthly refresh.
- [ ] Dispute helper that links to each bureau's own dispute process.
- [ ] Score simulator and improvement planner.
