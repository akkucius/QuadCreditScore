# QuadCreditScore

A free, ad-free credit score app for India, built with React Native and Expo Router (TypeScript). It shows
scores from four bureaus in one place: **TransUnion CIBIL, Experian, CRIF High Mark and Equifax**, with
accounts, enquiries, score history and plain-language score factors.

> **Status: demo.** Every bureau currently returns **synthetic sample data**. No real credit data is
> fetched, sent or stored. To show real reports you need your own bureau agreements. See
> [docs/PROVIDER_INTEGRATION.md](docs/PROVIDER_INTEGRATION.md).

## Features

- Onboarding with PAN, mobile and date-of-birth validation
- Explicit, expiring **consent plus OTP** step per bureau, with consent withdrawal
- Score gauge, score history, and a side-by-side view of all four bureaus
- Accounts with 12-month payment history, and recent enquiries
- Graded score factors (payment history, utilisation, credit age, mix, enquiries)
- Privacy controls: reports are held in memory only, and details can be erased

## Run it

Expo SDK 58 needs **Node 22.13 or newer**.

```powershell
npm install
npx expo start            # press "a" for Android, or scan the QR code with Expo Go
npx expo start --web      # quick look in a browser
npx tsc --noEmit          # typecheck
```

Demo flow: **Use demo profile**, choose a bureau, **Verify**, tick consent, enter OTP `123456`.

## Build an installable APK

You need a free Expo account. These commands sign you in and build in Expo's cloud:

```powershell
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

The `preview` profile produces a sideloadable `.apk`. The `production` profile produces a Play Store
`.aab`. See `eas.json`.

## Architecture

```
src/app/                         Expo Router screens (tabs, onboarding, verify)
src/bureaus/types.ts             CreditBureauProvider contract and report types
src/bureaus/mockProvider.ts      Synthetic data provider (current)
src/bureaus/liveProviderStub.ts  Placeholder for a real, licensed integration
src/bureaus/registry.ts          Which provider serves each bureau
src/state/CreditContext.tsx      App state: identity, per-bureau status, consent
src/components/                  Score gauge, bureau tabs, cards, gate
src/theme/theme.ts               Colours, spacing, formatting
docs/PROVIDER_INTEGRATION.md     Steps to connect the four real bureau APIs
```

The UI only talks to `CreditBureauProvider`. Replacing a mock with a live provider means changing one line
in `registry.ts`. No screen changes.

## Project documents

| File | Purpose |
|---|---|
| [docs/PROVIDER_INTEGRATION.md](docs/PROVIDER_INTEGRATION.md) | What you need to call the four real bureau APIs |
| [PENDING.md](PENDING.md) | What is not done yet, and what was not verified |
| [AGENTS.md](AGENTS.md) | Instructions for AI coding agents working in this repo |
| [CLAUDE.md](CLAUDE.md) | Claude Code project notes |

## Before showing real data

1. **Licensing.** Pulling Indian consumer credit data requires your own agreement with each bureau, or
   an authorised aggregator. Without it you must not show real reports.
2. **Backend.** Call bureaus from your own server. Never put bureau credentials in the app.
3. **Consent and retention.** Keep the explicit, expiring consent flow. Do not store PAN, OTPs or full
   reports on the device.
4. **Hardening.** TLS pinning, `android:allowBackup="false"`, and biometric app lock tied to a Keystore key.
5. **Name and claims.** Check trademarks for "QuadCreditScore" before launch, and do not claim four live
   bureaus until all four are connected.

## Origins and independence

This app was designed independently. It uses no code, assets, text, branding or backend from any other
credit app. Study of how existing apps work informed the feature set only.
