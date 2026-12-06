# SAI mobile UI

Mobile-first, dark-only workspace. Next.js App Router with static export.

```sh
npm install
npm run dev
```

Open http://localhost:3000. The server binds to `0.0.0.0` so a phone on the same network can access it using the computer's LAN IP (subject to firewall permissions).

## Production preview

```sh
npm run build
npm run preview
```

## UI checks

With a production preview running:

```sh
npx playwright install chromium
npm test
```

Tests cover the scrollable task panel, reaching tasks beyond the first three without More, resolving a task, category keyboard navigation, demo chat, Explore search, narrow layouts, reduced motion, and axe accessibility checks.

Category-order tests also check persisted settings, invalid/blocked browser storage, swipe-versus-hold behavior with mouse and emulated touch, lift feedback, live movement of neighboring categories, off-screen drop destinations, and Escape cancellation. The TypeScript unit tests use Node.js 22.18+ (Node.js 24 is used locally).

## Personalize Home

- Swipe category labels normally to scroll, without selecting or reordering them. Tap to select.
- To reorder, hold a label for about 280ms until it lifts, then drag. There is no handle, settings icon, or next arrow. Neighboring categories slide aside. Hold near the rail edge to reach categories off screen.
- Keyboard: arrows select categories; Alt+Left/Right changes their order; Escape cancels a drag.
- The existing Home menu contains **Atur kategori** with text movement buttons as a non-drag alternative. Right-click or Shift+F10 on a category also opens it.
- Order saves to this browser's local storage. It does not sync between devices; if storage is blocked, the UI shows a warning and still allows changes for the current visit.
- Bottom navigation is icon-only, with accessible Home/Explore labels. Explore's tool library remains unchanged.

## GitHub Pages

Source: https://github.com/fayyadh678/sai-mobile-ui

Website: https://fayyadh678.github.io/sai-mobile-ui/

After the owner's publication approval, `.github/workflows/deploy-pages.yml` was added to build and deploy the `main` branch. It uses `NEXT_PUBLIC_BASE_PATH=/sai-mobile-ui` so routes and assets work under the repository path. GitHub Pages must use **GitHub Actions** as its build source.

Local builds leave the base path empty. Pushing new commits to `main` automatically publishes the updated static `out` directory.

## Demo limits

All content is sample data. Chat gives a clearly labeled local demo response. Tool cards open preview sheets, not integrations. Voice capture is not enabled. Attachments display filenames only; their bytes are not read or uploaded. The mode selector is visual only.

Tasks and messages live in memory and reset on reload or page navigation. No credentials, backend, or AI API are configured.

Modern Web Guidance informed safe-area handling, touch targets, native dialogs, scrollable categories, and keyboard support.
