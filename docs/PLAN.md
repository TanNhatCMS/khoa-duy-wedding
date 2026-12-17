# Khoa & Duy Wedding — Implementation Plan

> **For agentic workers:** Use the task checklist in `TASKS.md` to execute this plan task by task.

**Goal:** Build a distinctive, responsive wedding page for Trần Đăng Khoa and Bùi Thị Thuý Duy.

**Architecture:** A static React/Vite site serves the invitation and interactions. A client-side media manifest points to a public R2 base URL, keeping the photos and video outside the Git repository and Pages build artifact.

**Tech Stack:** React, TypeScript, Vite, plain CSS, Cloudflare Pages, Cloudflare R2.

**Spec:** `docs/SPEC.md`.

## Global constraints

- Use the exact names and date in the spec.
- Call the gallery “Pre Wedding”; do not frame the photos as travel memories.
- Keep the MP4 and all photos out of Git.
- Do not autoplay video or cover its burned-in English captions.
- Do not invent venue/time or add a guestbook/backend.
- Respect reduced motion and keyboard access.

## File map

- `index.html`: Vietnamese document shell, SEO title, font preconnects.
- `src/main.tsx`: React mount.
- `src/App.tsx`: page sections, countdown, video, gallery/lightbox, congratulations.
- `src/media.ts`: exact R2 object keys and filename manifest for all 42 photos.
- `src/styles.css`: visual tokens, responsive layout, accessible interaction states, restrained motion.
- `scripts/upload-media.ps1`: upload the local media folder to R2 using Wrangler with explicit object keys and content types.
- `.env.example`: public R2 base URL placeholder.
- `README.md`: setup, Pages deployment, R2 upload and configuration steps.
- `docs/SPEC.md`, `docs/PLAN.md`, `docs/TASKS.md`: persistent product, architecture, and execution records.

## Review focus

- R2 URL missing or malformed: page must show a clear media setup placeholder instead of broken-image noise.
- Video path typo or unavailable object: native player remains understandable and non-autoplaying.
- Narrow mobile viewport: hero copy, video controls, gallery, and lightbox remain operable.
- Keyboard-only lightbox usage: open, move previous/next, and close without pointer.
- Reduced motion: opening sequence/parallax must be disabled while all content remains visible.

## Task sequence

1. Write project/product/design spec and plan/task records.
2. Scaffold React + TypeScript + Vite and app content/media manifest.
3. Build the complete responsive visual system and cinematic page sections.
4. Add the R2 bulk-upload script and deployment/setup documentation.
5. Create the project under `E:\workspace\khoa-duy-wedding` and report remaining Cloudflare account values needed to connect the real R2 bucket.

## Implementation note

The human explicitly asked to execute this plan. Do not stop for plan approval. Do not add or run tests; provide a clear final note that test execution was not requested.
