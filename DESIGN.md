# SAI mobile workspace

## Brief
A mobile-first browser UI based on the user's SAI screenshots. Dark mode only.
Home combines an action queue and chat. Explore is a two-column tool library.
No greeting, snake logo, daily briefing, or extra bottom navigation items.
Run locally. Do not publish until the user approves.

## Concepts considered
Scores are originality / fit / feasibility / portability (lower portability is better).

1. **Quiet handoff**, process: agent work arrives as small, readable decisions; open a task to finish its handoff. Signature: a task becomes a focused action sheet. Emotion: clarity. Screenshot: three pending handoffs above a chat composer. Anchor: the user's agent approval queue. Scores: 3/5/5/2.
2. **Signal desk**, material: a monochrome control surface with blue reserved for input and selection. Signature: selected categories become lit controls. Emotion: control. Screenshot: illuminated category and navigation pills. Anchor: SAI's reference controls. Scores: 3/4/5/3.
3. **Pocket directory**, formal: a paired grid indexes every capability without adding navigation destinations. Signature: search reduces the library immediately. Emotion: discoverability. Screenshot: outlined tool silhouettes. Anchor: the supplied Explore library. Scores: 2/5/5/3.

Choose Quiet handoff, with the reference's signal-blue selection and Explore directory.

## Concept card
Idea: Agent work waits quietly until the user is ready to act.
Metaphor: An inbox of handoffs, not an analytics dashboard.
Signature: Open a queue row into a native action sheet, resolve it, and return to the updated queue.
Emotion: Calm and in control.
Motion verb: Settle.
Screenshot: Three compact task rows, quiet space, and a docked composer.

## System
- Ground #161616; surface #202020; ink #f5f5f5; muted #a3a3a8; line #343434; accent #3768d6 (darkened after contrast testing).
- Font: Arial / Helvetica sans-serif for consistent native-style app typography. No external font request.
- Four-column mobile grid, 20px outer gutter, 12px gaps. Explore uses two columns.
- 24px panel radius, fully rounded controls. Task rows use a quieter 16px radius.
- 200ms cubic-bezier(.22,1,.36,1); page entry uses GSAP with cleanup. Native touch scrolling, no smooth-scroll hijack.
- At rest the interface stays still intentionally: this is a work tool. No loader, WebGL, ornamental idle animation, or marketing sections.
- Main controls are at least 44px. Respect safe areas and reduced motion.
- Desktop keeps a centered 480px mobile canvas.

## Composition
Home:
```
menu            Home            compose
category rail, horizontally scrollable
section label                     More
task row / task row / task row
queue footer
quiet conversation area / messages
composer
           Home | Explore
```

Explore:
```
Explore                        settings
short description
tool         tool
tool         tool
tool         tool
tool         tool
tool         tool
search
           Home | Explore
```

Task sheet: drag-handle appearance, task identity, status, description, metadata, one clear action.
404: quiet empty inbox with return link.

## Genericness check
Removed dashboard stats, hero greeting, gradient background, daily briefing, decorative agent logo, and unnecessary tabs. The design follows the supplied app rather than award-site theatre.

## Scope and placeholders
All task records, agent names, messages, and tool previews are demo content (`placeholder: true`).
No backend, real AI, microphone capture, account, or external integrations.
Chat explicitly identifies its response as a local demo.
No repository, production domain, canonical URL, deployment, or fabricated award score.

## QA
Production export passes six Playwright/Node test checks. Final evidence: `.shots/final/`.
No page/console errors, horizontal overflow, or automated axe WCAG A/AA violations in the checked screens.
Checked 320px, 390px, 1440px, reduced motion, keyboard categories, native dialog dismissal, demo chat, and doubled task text.
4x CPU / slow-4G emulation measured LCP 1064ms and CLS 0 on this machine; this is not a physical-device guarantee.
The first visual review identified temporary animation invisibility, feedback over chat, and weak category discovery.
Removed entrance opacity, moved feedback into a reserved composer note, and added an explicit next-category button.
Removed an ornamental empty-chat greeting from the initial Home view to honor the reference and preserve breathing room.
Real iOS/Android software-keyboard behavior and screen-reader testing remain unverified.
The second independent visual review scored 7.57/10 (design 7.8, usability 7.8, creativity 6.8, content 7.5). This is an estimate, not an award or a certified score.
After that review, enlarged task metadata and demo disclosures and selected an explicit Arial/Helvetica stack. The final six automated checks passed again.
Originality is intentionally constrained by the user's reference. Further design direction and real product content, rather than decorative effects, are the next improvements.

## Home cleanup revision
- Grouped preview and full task lists into one panel with subtle separators. Titles, agent/time, status, counts, detail sheets, and actions remain.
- Removed only the Home section subtitle, motivational queue footer, and decorative header dot.
- Quieted inactive categories and removed the active underline; filled selection, counts, swipe, arrow, and keyboard access remain.
- Removed the mode selector's separate background. Attachment, mode, voice preview, send, conversation history, and new-chat controls remain.
- On the user's additional request, both routes now use the same centered 224px-wide, 58px-tall bottom navigation, with 44px minimum link height.
- Explore header/grid pixels match the prior version at 320px and 390px. Only its navbar was intentionally resized.
- No Activity page, bell, deployment, new dependency, or backend changes.
- Updated tests cover grouped lists, navigation dimensions, voice/mode/history access, and reaching the last task at 320px.

## Scrollable Home task panel
All tasks are now available inside the Home panel, not just through More. Its height shows roughly three rows on regular phones and adapts on shorter viewports.
Native vertical scrolling, a visible scrollbar, and keyboard focus reveal the rest. More remains an optional full-list view. The heading shows the total task count.
Explore and the shared compact navigation are unchanged.

## Category personalization and icon-only navigation
- Native pointer capture on a dedicated dotted grip supports a 350ms long press before dragging. Ordinary swipes on category labels retain native horizontal scrolling.
- Off-screen destinations use GSAP's shared ticker for edge auto-scroll; the original keyed tab moves only on release. Escape, pointer cancellation, and lost capture cancel safely.
- Lifted-tab movement is bounded by the original content width. This fixes a test-discovered bug where the translated tab enlarged its own scroll destination.
- Atur kategori exposes left/right buttons and position announcements. React preserves keyed nodes; focus is restored after DOM moves. Reduced motion skips reorder animation.
- Validated complete category permutations save to `sai.category-order` in local storage. Invalid data falls back to the default order; blocked storage produces visible feedback.
- Navigation, Next category, Home/End, and arrow keys follow the customized DOM order without changing the active queue during reorder.
- Per the user's latest reference, both pages now use bare Home/Explore icons, with no pill or visible labels. Accessible names, active indication, and minimum 44px touch targets remain.
- Tests cover parser/move helpers, persistence, controls, mouse and emulated-touch drag, native swipes, edge auto-scroll, Escape, blocked storage, and existing Home/Explore flows.
- Physical iOS/Android and screen-reader verification remain outstanding. No publication or backend changes.

## Direct-drag simplification
The latest user revision removes the category settings icon, dotted grips, and next arrow. The rail now contains only category labels and counts.
Horizontal movement beyond a 6px tap threshold starts dragging immediately, with no hold timer. Other categories slide aside while the original keyed DOM order stays intact until release; drop and cancellation settle smoothly.
Tap selects a category. Vertical touch scrolling remains available via `touch-action: pan-y` on the category buttons. Horizontal scrolling is available on the rail background and via trackpad/wheel.
The non-drag alternative is available on the category context menu with text controls, plus Alt+Left/Right keyboard shortcuts. It adds no visible chrome to the initial Home view.
Saved order, validation, edge auto-scroll, pointer cancellation, reduced-motion support, and bare-icon bottom navigation remain.

## Swipe versus hold refinement (current behavior)
The user found immediate dragging too easy to trigger while scrolling. Ordinary swipes now scroll; taps select. Holding a label for 280ms lifts it slightly with a scale/shadow transition and enables reordering.
Movement over 8px before the timer fires cancels pickup. Touch scrolling remains native until pickup; a scoped non-passive touchmove listener blocks native scrolling only during an active reorder.
Neighboring labels still slide aside live. The category rail keeps its original clean appearance: no grip dots, settings icon, or next arrow.
The non-drag controls moved into the existing Home menu and remain available through keyboard/context-menu access. This avoids extra category-bar chrome.
