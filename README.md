# Khoa & Duy | Wedding

Wedding website for Trần Đăng Khoa and Bùi Thị Thuý Duy. The site is a React + TypeScript + Vite static application for Cloudflare Pages. The photo set and video are stored in Cloudflare R2, not in Git.

## Current features

- Pre Wedding gallery, ceremony album preview, YouTube wedding-film timeline and R2 video playback.
- Wedding mini-game built with Three.js: catch red wedding cards, show approved wishes in-game, play game music at a controlled volume and play a Web Audio wedding-card chime when a card is caught.
- Guestbook backed by Cloudflare D1. Each sender can submit once, edit within the allowed window, and see the moderation state.
- Automatic moderation checks both the sender name and message. It rejects profanity, spam, advertising, links, sensitive content, nonsense and messages unrelated to Đăng Khoa and Thuý Duy.
- Moderation uses Cloudflare Workers AI first (`@cf/meta/llama-3.1-8b-instruct-fp8`) and switches to OpenAI automatically when Llama is unavailable. OpenAI fallback uses Vercel AI SDK structured output (`ai` + `@ai-sdk/openai`) with `gpt-4o-mini` as the safe default.
- Admin dashboard at `/admin`, styled with the DL Soft UI reference: overview, filters, approval/rejection/delete actions, prompt settings, and game-wish management.
- Approved guest wishes are also available to the game; curated game wishes are stored separately in D1.

## Project documents

- Product and design requirements: [`docs/SPEC.md`](docs/SPEC.md)
- Architecture and implementation plan: [`docs/PLAN.md`](docs/PLAN.md)
- Task checklist: [`docs/TASKS.md`](docs/TASKS.md)

## Local setup

1. Install Node.js 20.19+ or 22.12+.
2. Run `npm install`.
3. The included `.env` already points to this project's public R2 URL. For the guestbook, add `VITE_TURNSTILE_SITE_KEY` to `.env` (Cloudflare's test site key is in `.env.example` for local testing).
4. Run `npm run dev`.

Without the public R2 URL, the page still shows its structure and media setup notice; media elements are not loaded from Git. The Vite server shows the page but does not run Pages Functions. Test the guestbook with `wrangler pages dev` after building.

## Guestbook with D1

The guestbook stores submitted names and messages in D1. New entries start as `pending` and are visible only after approval. Photos and video remain in R2.

1. The D1 database `khoa-duy-wedding` has been created. Its `wishes` table and index have been applied from `migrations/0001_wishes.sql`.
2. `wrangler.toml` binds it to Pages Functions as `DB`. When creating the Pages project, use this repository and its Wrangler configuration. If deploying without `wrangler.toml`, add the same D1 binding in Pages Settings > Bindings and redeploy.
3. Create a Turnstile widget for the Pages hostname. Set `VITE_TURNSTILE_SITE_KEY` to its public site key in Pages build environment variables. Set `TURNSTILE_SECRET_KEY` to its secret key as a Pages secret. Never put the secret in `.env`, Git, or a `VITE_` variable.
4. Deploy the site. The form is disabled until the site key is present; the API rejects submissions until both `DB` and the secret are configured.

### Admin and AI moderation secrets

Set these as Cloudflare Pages secrets or environment variables; do not commit values:

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Password for `/admin` login. |
| `OPENAI_API_KEY` | Optional fallback for name/message moderation. |
| `OPENAI_MODEL` | Optional fallback chat model; defaults to `gpt-4o-mini`. |
| `TURNSTILE_SECRET_KEY` | Server-side Turnstile verification secret. |
| `VITE_TURNSTILE_SITE_KEY` | Public Turnstile site key used by the form. |
| `VITE_R2_PUBLIC_BASE_URL` | Public R2 base URL for wedding media. |

The admin prompt editor is protected by the admin interface and writes the name/message prompts to D1. Keep prompts strict: only accept wedding wishes relevant to the couple and reject profanity, spam, advertising, links, sensitive or meaningless content.

The admin dashboard also manages the separate `game_wishes` table. The seed wishes are inserted idempotently, so redeploys do not duplicate them.

To approve messages in the D1 Console, first inspect pending entries:

```sql
SELECT id, name, message, created_at FROM wishes WHERE status = 'pending' ORDER BY created_at DESC;
```

Approve or reject a specific entry by its ID:

```sql
UPDATE wishes SET status = 'approved' WHERE id = 'PASTE_ID_HERE' AND status = 'pending';
UPDATE wishes SET status = 'rejected' WHERE id = 'PASTE_ID_HERE' AND status = 'pending';
```

For local end-to-end testing, build with the public test site key `1x00000000000000000000AA`, then use a local D1 binding and the matching test secret `1x0000000000000000000000000000000AA` with `wrangler pages dev dist --d1 DB --binding TURNSTILE_SECRET_KEY=...`. The test keys must never be used for a public deployment.

## Cloudflare Pages deployment

- GitHub project/repository slug: `khoa-duy-wedding`
- Build command: `npm run build`
- Build output directory: `dist`
- Add `VITE_R2_PUBLIC_BASE_URL` as a Pages build environment variable using the public bucket base URL.
- Default Pages host will be `https://khoa-duy-wedding.pages.dev` if the name is available.

Deploy manually after a successful build:

```bash
npm run build
npx wrangler pages deploy dist --project-name khoa-duy-wedding
```

The repository is also connected to Cloudflare Pages for Git-based deploys. Review the build log after pushing to `main`.

The `.env` file is ignored by Git. The R2 public URL is not a credential, but it is environment-specific and should be configured in Pages settings for deploy builds.

## Supplied media

The source media lives outside the repository at `%USERPROFILE%\Pictures\Pre Wedding`; deploying the Pages site does not commit or duplicate the 42 photos or MP4.

Game assets and background music are kept in `public/game` and `public/audio`. The long wedding videos remain external (YouTube or R2) so the Git repository stays small.

## Useful commands

```bash
npm run dev          # Vite development server
npm run build        # Type-check and production build
npm run test:wishes  # Wish moderation/API smoke tests
```
