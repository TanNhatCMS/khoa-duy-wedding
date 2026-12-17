# Khoa & Duy | Wedding

Wedding website for Trần Đăng Khoa and Bùi Thị Thuý Duy. The site is a React + TypeScript + Vite static application for Cloudflare Pages. The photo set and video are stored in Cloudflare R2, not in Git.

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

## Create and upload R2 media

Create an R2 bucket named `khoa-duy-wedding-media` in the Cloudflare dashboard, then authenticate Wrangler with `npx wrangler login`. From the project directory run:

```powershell
npm run upload:media
```

The upload script expects the local folder `%USERPROFILE%\Pictures\Pre Wedding`, validates that it contains exactly 42 JPG/JPEG files and one MP4, then uploads them under the short names in `media-map.csv` at `wedding/photos/` and `wedding/video/phim-cuoi.mp4`. The local originals are preserved. To use a different folder or bucket:

```powershell
pwsh -NoProfile -File scripts/upload-media.ps1 -BucketName another-bucket -SourceFolder 'D:\Photos\Pre Wedding'
```

The 102 MB MP4 fits Wrangler's current per-object upload limit. For a very large media set, use an S3-compatible multipart uploader instead.

The bucket's Public Development URL is `https://pub-d8348a294e3b48919f12f3b407a7c9bd.r2.dev`. A public bucket makes its objects accessible to anyone who knows their URLs. The public development URL is intended for testing; a custom domain can be added later if desired.

## Cloudflare Pages deployment

- GitHub project/repository slug: `khoa-duy-wedding`
- Build command: `npm run build`
- Build output directory: `dist`
- Add `VITE_R2_PUBLIC_BASE_URL` as a Pages build environment variable using the public bucket base URL.
- Default Pages host will be `https://khoa-duy-wedding.pages.dev` if the name is available.

The `.env` file is ignored by Git. The R2 public URL is not a credential, but it is environment-specific and should be configured in Pages settings for deploy builds.

## Supplied media

The source media lives outside the repository at `%USERPROFILE%\Pictures\Pre Wedding`. This repository intentionally contains only filenames and the upload script, so deploying the Pages site does not commit or duplicate the 42 photos or MP4.

## Known content to complete

The wedding ceremony time and venue/map link have not been provided. The current page does not fabricate these details.
