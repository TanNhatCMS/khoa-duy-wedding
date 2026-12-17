# Khoa & Duy Wedding — Product Spec

## Goal

Create a responsive wedding website for Trần Đăng Khoa and Bùi Thị Thuý Duy that presents their wedding date and wedding photography/video as a short, cinematic story.

## Audience and primary job

Wedding guests open one link, recognize whose celebration it is, see the wedding date, watch the pre-wedding film, and browse the couple's Pre Wedding photos.

## Confirmed content

- Groom: Trần Đăng Khoa — Facebook: https://www.facebook.com/khoastudios.co
- Bride: Bùi Thị Thuý Duy — Facebook: https://www.facebook.com/bui.thi.thuy.duy.45348
- Wedding date: Sunday, 20 December 2026.
- Personal congratulation: “Chúc mừng đám cưới Trần Đăng Khoa và Bùi Thị Thuý Duy! Chúc Khoa và Duy trăm năm hạnh phúc, luôn yêu thương và đồng hành cùng nhau.” — Nguyễn Tuấn Kiệt.
- Media source: `C:\Users\KietNT\Pictures\Pre Wedding` contains 42 JPG photos and one 1920×1080 MP4, 3:04, about 102 MB.
- The photo/video session is a pre-wedding shoot in coastal and rocky mountain scenery. The video has English captions burned into the picture.
- Images and video belong in Cloudflare R2. The site code belongs in GitHub and deploys to Cloudflare Pages. Start with the R2 public development URL (`r2.dev`); the bucket URL is not yet known.
- Project folder requested: `E:\workspace\khoa-duy-wedding`.

## Experience and story

1. Full-screen opening portrait/landscape: names, date, short line “Một ngày để nhớ, một lời hẹn ước.” and an “Xem thiệp cưới” anchor button.
2. A quiet introduction with the wedding names and a countdown to 20 December 2026.
3. The pre-wedding film in its own player with controls; it must not autoplay or obscure the video's existing English captions.
4. The photo section is explicitly titled “Pre Wedding”. It displays the supplied photos as one editorial gallery, with a lightbox for full-size viewing. The lightbox advances every 4.5 seconds by default and offers pause/resume and manual navigation. Reduced-motion settings suppress the transition animation.
5. A closing congratulations note attributed to Nguyễn Tuấn Kiệt.

The page must not describe the photos as travel memories or invent places, ceremony times, venues, family details, or relationship milestones.

## Design direction

The subject is the couple's cinematic pre-wedding shoot, not a generic invitation template. Use the sea, dark volcanic rock, bridal white, and late-afternoon gold seen in the supplied media as the visual source.

### Design tokens

- Basalt: `#172524`
- Deep sea: `#173F43`
- Sea glass: `#6D9890`
- Veil: `#F2EFE7`
- Sunset: `#D6A45F`
- Display type: `Cormorant Garamond`, with a Georgia fallback.
- UI/body type: `DM Sans`, with a system sans-serif fallback.
- Main content is centered with generous width and editorial image proportions. The hero headline is centered over a darkened photo; album captions and body copy are left aligned.

### Layout sketch

```text
┌──────────────────────────────────────┐
│     full-bleed photo + names/date     │
│           [Xem thiệp cưới]            │
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│       names · wedding countdown       │
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│          pre-wedding video            │
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│       Pre Wedding · asymmetric grid   │
│       image lightbox on selection     │
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│  congratulations note · Nguyễn Tuấn Kiệt │
└──────────────────────────────────────┘
```

## Motion and interaction

- One short orchestrated entrance on first load: the hero image resolves from dark to clear, then the names/date fade in.
- A restrained parallax drift on the hero photo while scrolling.
- Gallery image selection opens an accessible lightbox with previous/next, close button, Escape, and arrow-key support.
- Countdown updates once per second and switches to a wedding-day message once the date passes.
- Respect `prefers-reduced-motion`; all primary content stays visible without animation.
- Visible keyboard focus and semantic headings/buttons are required.

## Technical constraints

- React + TypeScript + Vite, static build deployed to Cloudflare Pages under the approved project slug `khoa-duy-wedding`.
- Do not bundle the 42 photos or MP4 into Git. Load the media from a configurable public R2 base URL.
- R2 object prefix: `wedding/photos/`; video object key: `wedding/video/phim-cuoi.mp4`.
- No application backend, accounts, guestbook, RSVP form, analytics, or invented reception details in this first version.
- Use local `.env` configuration; commit only `.env.example`.

## Acceptance criteria

- The page shows the correct full names and Sunday, 20 December 2026.
- All 42 images are represented in the gallery manifest and load from R2 after upload.
- Video is playable with controls and does not autoplay.
- Gallery lightbox can be operated by pointer and keyboard and respects reduced-motion preference.
- The page is usable at narrow mobile widths and desktop widths.
- The congratulations note names Khoa and Duy and is attributed to Nguyễn Tuấn Kiệt.
- Spec, plan, task checklist, upload instructions, and site code are present in the project.
- No test suite is added or run unless the user asks for tests/verification.

## Still needed for a publish-ready invitation

- Actual wedding ceremony time and venue/map link, if they should appear.
- The public `r2.dev` URL after the bucket is created and public access is enabled.
