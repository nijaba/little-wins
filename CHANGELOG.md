# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html); each one is a git tag `vX.Y.Z`, which publishes the container image to `ghcr.io/nijaba/little-wins`.

## [Unreleased]

### Fixed

- Tests: CH-05 no longer fails about once in 3,000 runs, when the random push key in a child's state happened to contain the sibling's name.

### Security

- Dev tools: `minimatch` 11.0.10 through `overrides` (was 11.0.9), for a low advisory in its pattern cache (never in the image).
- Dev tools: `glob` 14.0.9 through `overrides` (was 14.0.6), for two advisories (never in the image).

## [0.2.2] - 2026-12-06

A security update for the images; nothing changes for families. No migration.

### Security

- The app and bot images upgrade BusyBox (`busybox`, `busybox-binsh`, `ssl_client`) from Alpine's repository at build, for a high CVE in the base image's 1.37.0-r31 (in BusyBox's HTTP server, which neither image runs).

### Changed

- Dev tools: browser tests run at most 4 at a time locally (CI keeps its own count), so WebKit no longer times out on machines with many cores.

## [0.2.1] - 2026-12-01

Security and dependency updates; nothing changes for families. No migration.

### Security

- The app and bot images upgrade OpenSSL (`libcrypto3`, `libssl3`) from Alpine's repository at build, since the latest `node:24-alpine` still ships a version with a high CVE (Node bundles its own OpenSSL, so the app wasn't using these).
- Dev tools: patched `minimatch`, `glob` and `cross-spawn` through `overrides` (never in the image).

### Changed

- The Telegram bot uses the Anthropic SDK 1.10.0 (was 1.7.0).
- Dev tools: Biome 2.6.8 and Playwright 1.65.1.

## [0.2.0] - 2026-11-28

Penalties and warnings become a family's choice, and the footer shows the version. The database migrates on start (migrations 14 and 15); take a backup before updating, as usual.

### Added

- The footer of the sign-in page, setup and Settings shows the version the installation runs (`v0.2.0`); `GET /api/config` returns it as `version`.

### Added for families

- Penalties and warnings are each a family's choice: **Use penalties** and **Use warnings** at setup (both unticked for a new family) and in Settings → Family, independent of each other. Turned off, Today, Settings and the tour leave that one out, the weekly review shows it only for weeks that had some, and the server refuses new ones (`penaltiesOff`, `warningsOff`); past ones stay in History and still count. Families that existed before keep both on. Migrations 14 and 15.

## [0.1.1] - 2026-11-20

The first release with a published container image (0.1.0's release stopped at a test).

### Fixed

- The demo's made-up history always has a recent warning for the second child, so its test no longer fails on some weekdays (it stopped the 0.1.0 release before the image was published).

## [0.1.0] - 2026-11-20

The first release (tagged; no container image was published).

### Added for the community (Telegram bot)

- An optional Telegram bot for the project's group (`bot/`, its own container): new members tap the star within 5 minutes or are removed (they may rejoin); it answers questions about Little Wins from the guides with Claude (Haiku 5.5 by default), and turns bug reports and ideas into GitHub issues when their author taps a button. Settings in `bot/.env` (see `bot/.env.example`); setup in the admin guide.

### Added for operators

- The operator dashboard (`/operator.html`, linked from Settings → Operator): the installation's numbers for a computer screen (activity, sign-ups per week, devices, notices, languages, families due to be deleted as idle) and the hosting settings (sign-up mode, family cap, contact link, idle days, parent allowlist, per-family limits, legal pages, which operator emails, the tour video). A change there applies at once and wins over `.env` until **Back to .env**. `.env.example` marks these settings `[dashboard]`. Migration 13.

### Added for the community

- The project page's hero offers the free hosted service ("Start your family, free"), with a note pointing to the Telegram group when it's full.
- The [little-wins Telegram group](https://t.me/+Vx6JOBNmGB9iMzUx) for help, ideas and invitations: on the project page (top bar, hero, footer), in the README, the user guide, the admin guide's troubleshooting and the contributing guide. Every link uses the group's invite link, the one way to join, for every language.

### Added for notices

- Notices on a child's device can be allowed under the code while adding the device, and the device offers to turn them on as soon as it connects, while it's still in the parent's hands.

### Added in phase 6 (documentation and launch)

- Why Little Wins? (`docs/why.md`): the story behind it, linked from the README, the user guide and the project page.
- User guide for families (`docs/user-guide.md`), with pictures from the demo family.
- Project page on GitHub Pages (`site/`, published by `.github/workflows/pages.yml`), with the tour video.
- Admin guide section on hosting for other families; privacy policy and terms templates for hosted operators (`docs/legal/`).
- `SECURITY.md`, `CONTRIBUTING.md`, this changelog, issue and pull request templates, `CODEOWNERS`.
- Security review (`docs/security-review.md`).

### Added in phase 8 (a more fun app)

- A hidden easter egg on a child's device: a secret tap on the star jar lets the child pick their own emoji for what their screens show. Parents can turn it off per child in Settings → Children (on by default). Migration 12.

### Added for hosting

- Emails to the operator (`NOTIFY_EMAIL`, `NOTIFY_EVENTS`, `SMTP_*`): a family signed up, the last place taken, a parent turned away because it's full, a family deleted. Counts only; a small built-in SMTP client, no dependency.
- `node server/mailer.js test` sends a test email with the app's settings; at startup the app signs in to the mail server and logs `Mail server sign-in OK` or why not.
- Encrypted off-site backups: with `BACKUP_PUBLIC_KEY`, `scripts/backup.sh` also writes a copy only the operator's private key can read (`server/backup-crypto.js`, no dependency).
- Idle families are deleted after `DELETE_IDLE_FAMILIES_DAYS` without use (default 365, `0` turns it off); parents see the rule in Settings.
- Family invites from the operator page (`SIGNUP_MODE=invite`): single-use links that last 30 days, listed and cancellable.
- `LIMIT_FAMILIES` caps how many families an installation holds; past it, new parents see a calm "full for now" screen.
- `SIGNUP_CONTACT_URL` adds "Ask for a place" to the private and full screens.

### Changed

- More emoji to pick for behaviors and penalties: screens, time, church, school, feelings and fights.
- Easier to install on a phone: an Install banner where the browser supports it, an Add to Home Screen hint on iPhone and iPad, an iPhone tip to install before typing a pairing code, and a fuller manifest (screenshots, shortcuts).
- The project page's header twinkles with the app's gold stars and warm glow, and shows the app's icon.
- The app's footer links to the project page; the project page and README link to the demo and the hosted service.
- History grouped by day, with each day's points and its best moment on top.
- Friendly touches: a greeting and today's points on the child's Today, "N more ★ to go!" on every locked reward with a sparkle on unlocked ones, and kind words where a list is empty.
- Stars to collect on the child's screens: perfect days as gold stickers, a "⭐ won!" stamp on weeks that win, and a star jar on Rewards.
- Celebrations: the child's points count up when new ones arrived, confetti when a reward unlocks, a glowing ring near the end, and "+5" floating up from the + button. Still with reduced motion.
- Emoji for behaviors, penalties, challenges, rewards and children, picked in the edit form and shown on every screen; the starter list comes with them. The page's files are revalidated on each load (`Cache-Control: no-cache`), so updates show right away.
- A brighter sign-in page: the star logo, a tagline, three reasons to use Little Wins and a few twinkling stars, with Try a demo in gold.
- Notices on a child's device: once a parent allows them for that child, a reward unlocked or a milestone reached sends a Web Push to the child's device, once each.
- Evening reminder, opt-in per parent phone: one Web Push a day at the chosen time when a challenge is still unmarked (encrypted, no dependency; `PUSH_REMINDERS=0` turns it off).
- Behaviors, penalties, challenges and rewards can be for some children only ("Who is it for?" in the edit form); each child's Today, Week and Rewards show only theirs.
- Encouragement: a parent's message on the child's Today (a week, or until changed), and milestones the app spots (perfect days in a row, best week so far).
- Weekly review for parents, at the bottom of the Week tab: the week's stars, points, warnings and challenges, the last four weeks, and a Print button for a counselor or teacher.
- An app icon: a gold star on navy, as the favicon, the iOS and Android home-screen icons (with a maskable one) and on the project page.
- Dark mode: the page follows the device's light or dark setting. Colors are theme tokens, and every text color passes WCAG AA contrast in both themes. In light mode, gray buttons are darker and warning buttons have dark text, for contrast.
- Parents can add a note to points, a penalty or a warning, from the confirmation message or History (parents only).
- `scripts/backup.sh` keeps copies 30 days by default (was 60), as the design and privacy template say.
- The design now says the app writes no request log (it never did).

### Security

- A session unused for over a year ends when it is next used, not only when another session is created.
- Checked sign-in callbacks are rate limited (10 a minute per client), since each one calls the provider.
- Request timeouts: 15 seconds for headers, 30 for a whole request.
- Dev tools only: npm `overrides` pin minimatch 11.0.3 and glob 14.0.3 under c8's test-exclude, for two moderate advisories (minimatch pattern DoS, glob AbortSignal bypass), until test-exclude moves to them. Remove the overrides then.

### Added

- Phase 1, a clean generic project: generic starter list, the child's name as a parent setting, `parent` and `child` roles, design document, admin guide, Apache-2.0 license.
- Phase 2, readable code and tooling: Biome, server split into modules with numbered migrations, pure scoring rules with unit tests, a page with no inline scripts or styles.
- Phase 3, families and sign-in: families, children and co-parents; Google and GitHub sign-in (OAuth code flow with PKCE); `SIGNUP_MODE` and `PARENT_ALLOWLIST`; invite links; several children with their own points, stars and marks; device pairing for a child's phone; family-scoped data layer with a cross-family test for every route.
- Phase 4, ready for the internet: fail-fast configuration, HTTPS redirect, trusted proxies, security headers and a strict Content Security Policy, Origin check on writes, rate limits, `/healthz`, non-root read-only container, Caddy and nginx deploy examples, data export and family deletion, operator page.
- Phase 5, tests and CI: test plan with an ID for every case, browser tests in Chromium and WebKit, Docker image test, coverage thresholds, GitHub Actions, Dependabot, CodeQL, gitleaks, image scan, branch protection on `main`, multi-arch image releases to GHCR.
- Phase 5b, languages: English, Chinese (Simplified), Spanish, French and German for the page, server pages and error codes; the language is set per family.
- Phase 5c, demo, tour and video: demo families, a guided tour drawn by the page, guide pictures and a narrated 30-second tour video.

### Fixed

- The Telegram bot no longer exits and restarts every few seconds when Telegram fails; it waits and tries again, slower each time (up to 5 minutes), and stops only for a rejected token.
- A child's device: after turning notices on, the offer came back a few seconds later (the next refresh got a stale copy of the page's data). Turning notices on or off now counts as a change, like every other write.
- The evening reminder's "already sent today" check read the day from the clock instead of the time it was given (only a test noticed).
- `scripts/backup.sh` on a host without Node 22: the encrypted copy now runs in the Little Wins container started from the app folder by any compose file. It used to look only at the root `docker-compose.yml`, so with `deploy/nginx` or `deploy/caddy` it failed.
- CI: browser tests run side by side (Chromium with 4 workers, WebKit in two halves with 2 workers each), and are skipped when nothing they cover changed (the page, the server, the browser tests, the packages, the CI workflow).
- CI: the browsers and their system packages are cached between runs, and their install has 5 minutes per try and a second try, so a slow package mirror or a stalled download no longer runs into the browser tests' 20-minute limit.
- On iPhones, saving after a while in an edit form could say "Can't reach the server": Safari sent the save on a connection the server had already closed. The page now sends a failed write once more, with a request ID the server applies only once.
- Static files are served from an allowlist and device codes look uniform (CodeQL findings).
- Radio buttons keep their natural width.
- A lone button on a line wraps, so German text fits 360 px.

[Unreleased]: https://github.com/nijaba/little-wins/compare/v0.2.2...HEAD
[0.2.2]: https://github.com/nijaba/little-wins/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/nijaba/little-wins/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/nijaba/little-wins/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/nijaba/little-wins/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/nijaba/little-wins/releases/tag/v0.1.0
