# Pending work

Last updated: 2026-12-24. Status of each item is stated as it actually is. "Not verified" means it was
never checked, not that it is believed to be fine.

## Blocking for real data

- [ ] **Sign bureau agreements** with TransUnion CIBIL, Experian, CRIF High Mark and Equifax, or with an
      authorised aggregator. See [docs/PROVIDER_INTEGRATION.md](docs/PROVIDER_INTEGRATION.md).
- [ ] **Build the backend** that holds bureau credentials and exposes the four endpoints the app expects.
- [ ] **Write one adapter per bureau** on the backend, mapping responses to `BureauReport`.
- [ ] **Add `HttpBureauProvider`** in the app and switch bureaus over in `src/bureaus/registry.ts`.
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

- [ ] **No automated tests exist.** Add unit tests for `bandFor`, the mock provider, and the consent and
      error paths, then contract tests for each real adapter.
- [ ] **Not verified: the Accounts and Settings screens** were never opened in a browser or device. Only
      their types were checked.
- [ ] **Not verified on a device.** The app was bundled for Android and exercised in a desktop browser
      only. No emulator or phone run.
- [x] Lint and typecheck pass (`npx @expo/agent-cli lint`, `npx tsc --noEmit`) as of this commit.
- [ ] Equifax tab is clipped at the right edge on narrow screens (it scrolls). Tighten the tab spacing.
- [ ] Modal back link reads "(tabs), back". Set a proper back title.
- [ ] Accessibility pass (screen reader order, contrast, touch target sizes).

## Product ideas, not started

- [ ] Hindi and other regional languages.
- [ ] Score change alerts and monthly refresh.
- [ ] Dispute helper that links to each bureau's own dispute process.
- [ ] Score simulator and improvement planner.
