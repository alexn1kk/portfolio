# CGI Portfolio & Standalone Case Studies

Minimalist static portfolio architecture designed for **GitHub Pages** (pure HTML / CSS / JavaScript, zero build step, instant client links).

## Direct Client Links

Each project lives in its own self-contained folder so you can send a client a single direct URL with zero extra navigation:

- **Netflix Atlas (Standalone Case):** `/atlas/`
- **All Projects Archive (for future expansion):** `/`

## Adding a New Project Later

1. Duplicate `atlas/` (or `_template/`) into a new slug folder, e.g. `bmw-corner/`:
   ```text
   portfolio/
   ├── index.html               # Root archive list
   ├── assets/
   │   ├── css/case-study.css   # Shared typography, grid & darkroom UI
   │   └── js/case-player.js    # Shared players, frame stepper, YouTube embed & lightbox
   ├── atlas/
   │   ├── index.html
   │   └── media/
   └── your-next-project/
       ├── index.html
       └── media/
   ```
2. Add your images/videos to `your-next-project/media/`.
   - **Option A — Self-hosted browser video (recommended for clips < 25 MB, enables exact frame-by-frame `← / →` stepping):**
     Use `<video>` inside `.stage` as shown in `atlas/index.html`.
   - **Option B — Unlisted YouTube video (recommended for heavy 4K / long reels):**
     Put your unlisted YouTube link in `data-youtube-url` on `.stage__viewport`:
     ```html
     <div class="stage__viewport stage__viewport--16x9"
          data-youtube-url="https://youtu.be/YOUR_UNLISTED_ID"
          data-youtube-title="Project Breakdown">
     </div>
     ```
     `case-player.js` will automatically mount a clean `youtube-nocookie.com` player.
3. Optionally add a new `<a class="archive__item" href="./your-next-project/">` entry in root `index.html`.
