@AGENTS.md

# QuadCreditScore: notes for Claude Code

A React Native (Expo Router, TypeScript) credit score app that shows four Indian bureaus in one place.
**Everything is mock data.** Read `README.md` for the overview and `PENDING.md` for what is unfinished.

## Commands

Use Node 22.13 or newer. Follow `AGENTS.md` for Expo tooling.

- Typecheck: `npx tsc --noEmit`
- Tests: `npm test` (jest-expo; tests live in `src/**/__tests__/*.test.ts`)
- Install packages: `npx @expo/agent-cli install <pkg>` (never plain `npm install <pkg>`)
- Run: `npx expo start` or `npx expo start --web`
- Demo OTP is `123456`; the demo profile fills fake details.

## Architecture rules

- Screens never import a specific bureau implementation. They go through `useCredit()` and
  `CreditBureauProvider` (`src/bureaus/types.ts`).
- To add or change a bureau, edit `src/bureaus/registry.ts` only. New providers implement
  `CreditBureauProvider`.
- `BureauGate` is the single place that renders loading, consent-needed and error states. Reuse it.
- Routes live in `src/app/`. Keep components, state and utilities outside that folder.

## Hard rules

- **Never call another company's private API.** This includes the backend of any app we studied. Real
  bureau access must come from our own licensed agreements, through our own backend.
- **Never commit secrets**: bureau credentials, API keys, `.env` files, keystores, tokens.
- **No real personal data** in code, fixtures, tests or logs. Use obviously fake values such as
  `ABCDE1234F` and `9876543210`.
- Do not log or persist PAN, OTPs or full reports.
- Do not claim "four live bureaus" in UI or docs while any provider is still a mock.
- Do not copy code, text, images or branding from other credit apps.

## Before saying a task is done

1. `npx tsc --noEmit` and `npm test` pass.
2. For UI changes, run the app (web is fine) and look at the screen. A passing typecheck is not proof it
   renders correctly.
3. Update `PENDING.md` if you finished or discovered a pending item.

## Environment note

On the original Windows machine, the system Node was v20, which Expo SDK 58 rejects. A Node 24 copy was
used from outside the repo. If `expo start` fails with a Node version error, use a newer Node.
