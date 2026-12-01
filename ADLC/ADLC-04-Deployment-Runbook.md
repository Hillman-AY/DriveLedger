# ADLC-04: DriveLedger — Deployment Runbook

> **Status:** Draft v0.1 (the app code does not exist yet; steps marked *planned* will be tested in M1) · **Date:** 2026-12-01
> **ADLC phase:** 6 — Deploy
> **Related:** [ADLC-03 Architecture](ADLC-03-DriveLedger-Architecture-Plan.md) section 13

This runbook is for anyone who takes over the project, including AI agents. It explains how to publish DriveLedger to GitHub Pages and set up Google sign-in.

## 1. What you need

- A GitHub account and a copy (fork or clone) of this repository
- Node.js (LTS version) and npm
- A Google account to create a Google Cloud project

## 2. Create your own Google OAuth Client ID

The original Client ID works only for the original web address. **You must make your own.**

1. Open the Google Cloud Console and create a new project.
2. Enable the **Google Drive API**. (Also enable the **Google Calendar API** if you want reminders.)
3. Open **OAuth consent screen**. Choose *External*. Fill in the app name and your email.
4. Add the scope `.../auth/drive.file`. (Add `.../auth/calendar.events` only for Calendar reminders. It is a *sensitive* scope.)
5. Keep the app in **Testing** mode. Add every person who will sign in as a **test user**. Check Google's current limits and token rules.
6. Open **Credentials** → **Create credentials** → **OAuth client ID** → type **Web application**.
7. Under **Authorized JavaScript origins**, add:
   - `https://<your-github-name>.github.io`
   - `http://localhost:5173` (for local development)
8. Copy the **Client ID**. There is no client secret for this app. **Never put a secret in the code.**

## 3. Set the Client ID

The app reads the Client ID from an environment variable (*planned*):

```
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

- **Local:** put it in a `.env.local` file. This file must not be committed.
- **GitHub Actions:** add it as a repository **variable** (Settings → Secrets and variables → Actions → Variables). A Client ID is public, so a variable is fine.

## 4. Set the base path

GitHub Pages serves a project site under `/<repo-name>/`. In `vite.config.ts` (*planned*):

```ts
export default defineConfig({
  base: '/DriveLedger/', // use your repository name
});
```

If you use a custom domain, set `base` to `'/'`.

## 5. GitHub Actions workflow (planned)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: lts/*
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
        env:
          VITE_GOOGLE_CLIENT_ID: ${{ vars.VITE_GOOGLE_CLIENT_ID }}
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Action versions change over time. Check the latest versions when you set this up.

In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.

## 6. Content Security Policy

GitHub Pages cannot set HTTP headers. Add a CSP as a `<meta http-equiv="Content-Security-Policy">` tag in `index.html` (*planned*). Rules:

- No inline scripts.
- Allow scripts only from your own site and the Google sign-in script.
- Allow connections only to your own site, `googleapis.com` and (if enabled) the optional AI provider.
- A meta tag cannot cover every case. If you need stronger protection, host on a service that can set headers (for example Cloudflare Pages).

## 7. PWA files

- `manifest.webmanifest` with the app name, icons (192 and 512 px) and `display: standalone`
- A service worker that caches the app files for offline use
- Test the **install** button on desktop Chrome or Edge and on Android
- On iOS, there is no install button. Users choose **Share → Add to Home Screen**. Show a short help message in the app.

## 8. Check after each deploy

- [ ] The site opens over HTTPS at the expected address
- [ ] Google sign-in works for a test user
- [ ] The app creates or finds the `DriveLedger` folder in Drive
- [ ] A new transaction is saved and appears in Drive after sync
- [ ] The app works offline after the first load
- [ ] The app can be installed as a PWA
- [ ] No errors in the browser console
- [ ] No amounts, descriptions or file names appear in logs

## 9. Roll back

1. Open the repository **Actions** tab.
2. Find the last good deploy.
3. Re-run that workflow, or revert the bad commit on `main` and push.
4. Users' data is not affected, because it lives in their own Drive and browser.

## 10. Moving the project to someone else

1. Give them the repository (fork or transfer).
2. Ask them to read `AGENTS.md`, `ADLC/README.md` and `ADLC/STATUS.md`.
3. They create their own OAuth Client ID (section 2) and set the variable (section 3).
4. They update the base path (section 4) and enable GitHub Pages (section 5).
5. Run the checks in section 8.

## 11. Security reminders

- Never commit secrets, tokens, real bank statements or real Drive data.
- Use synthetic (fake) sample files in `tests/fixtures/synthetic/`. Real statements stay in `private-samples/`, which git ignores.
- Keep OAuth in Testing mode for personal use. Public use needs Google verification.
