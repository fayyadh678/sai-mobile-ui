import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const shots = `.shots/${process.env.QA_PASS || "pass-1"}`;

test("SAI mobile production UI", async (t) => {
  await mkdir(shots, { recursive: true });
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  let homeNavSize;
  const report = { errors, checks: [], accessibility: [], layout: [], performance: null };
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("404")) errors.push(message.text());
  });

  async function checkLayout(label) {
    const layout = await page.evaluate(() => {
      const app = document.querySelector(".app-shell");
      const main = document.querySelector("main");
      const smallTargets = [...document.querySelectorAll("button, a, select, input")]
        .filter((el) => el.getClientRects().length && !el.closest("dialog:not([open])") && !el.classList.contains("sr-only"))
        .map((el) => ({ name: el.getAttribute("aria-label") || el.textContent.trim(), width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height }))
        .filter((el) => el.width < 24 || el.height < 24);
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        appWidth: app?.getBoundingClientRect().width,
        mainWidth: main?.clientWidth,
        mainOverflow: main ? main.scrollWidth > main.clientWidth : false,
        smallTargets,
      };
    });
    report.layout.push({ label, ...layout });
    assert.equal(layout.overflow, false, `${label}: page overflow`);
    assert.equal(layout.mainOverflow, false, `${label}: content overflow`);
    assert.equal(layout.smallTargets.length, 0, `${label}: small targets ${JSON.stringify(layout.smallTargets)}`);
  }

  async function screenshot(name) {
    await page.waitForFunction(() => [...document.querySelectorAll(".page-enter")].every((el) => {
      const transform = getComputedStyle(el).transform;
      return transform === "none" || Math.abs(new DOMMatrixReadOnly(transform).m42) < 0.01;
    }));
    await page.screenshot({ path: `${shots}/${name}.png` });
  }

  async function axe(label) {
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const result = await page.evaluate(async () => {
      const result = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
      return result.violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) }));
    });
    report.accessibility.push({ label, violations: result });
    assert.equal(result.length, 0, `${label}: axe violations ${JSON.stringify(result)}`);
  }

  await t.test("Home: scrollable task panel, full queue, task action, and keyboard categories", async () => {
    await page.goto(base);
    await page.getByRole("heading", { name: "Home", exact: true }).waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll(".page-enter")].every((el) => Number(getComputedStyle(el).opacity) === 1));
    await assert.equal(await page.locator("main .task-row").count(), 5);
    assert.equal(await page.locator("main .grouped-tasks").count(), 1);
    assert.equal(await page.locator("main .grouped-tasks").evaluate((el) => getComputedStyle(el).gap), "0px");
    assert.equal(await page.locator(".queue-count").innerText(), "5 tasks");
    assert.equal(await page.locator(".section-description, .queue-note").count(), 0);
    homeNavSize = await page.locator(".bottom-nav").evaluate((el) => {
      const { width, height } = el.getBoundingClientRect();
      return { width, height };
    });
    assert.deepEqual(homeNavSize, { width: 176, height: 44 });
    await checkLayout("home-390");
    await screenshot("home-mobile");
    await axe("home");
    const panel = page.locator("main .grouped-tasks");
    const panelSize = await panel.evaluate((el) => ({ height: el.clientHeight, content: el.scrollHeight }));
    assert.ok(panelSize.height <= 302 && panelSize.content > panelSize.height, "task list scrolls inside a three-row-sized panel");
    await page.locator("main .task-row").first().focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    assert.equal(await page.locator(":focus .task-title").innerText(), "Choose a campaign direction");
    assert.ok(await panel.evaluate((el) => el.scrollTop > 0), "keyboard focus reveals tasks beyond the first three");
    await page.locator("main .task-row").last().scrollIntoViewIfNeeded();
    await screenshot("tasks-scrolled-mobile");
    await page.locator("main .task-row").last().click();
    await page.getByRole("heading", { name: "Review onboarding copy", exact: true }).waitFor();
    await page.getByRole("button", { name: "Close dialog" }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await panel.evaluate((el) => { el.scrollTop = 0; });
    await page.getByRole("button", { name: "More", exact: true }).click();
    const modal = page.getByRole("dialog");
    await modal.waitFor();
    assert.equal(await modal.locator(".task-row").count(), 5);
    await screenshot("all-tasks-mobile");
    await axe("all-tasks");
    await modal.getByRole("button", { name: /Approve landing page/ }).click();
    await screenshot("task-mobile");
    await axe("task");
    await modal.getByRole("button", { name: "Approve design", exact: true }).click();
    await modal.waitFor({ state: "hidden" });
    assert.equal(await page.locator("main .task-row").count(), 4);
    await page.getByRole("tab", { name: /Waiting on you/ }).focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.getByRole("tab", { name: /Tickets & tasks/ }).getAttribute("aria-selected"), "true");
    assert.equal(await page.locator("main .task-row").count(), 6);
    await page.keyboard.press("End");
    assert.equal(await page.getByRole("tab", { name: /Email/ }).getAttribute("aria-selected"), "true");
    await page.keyboard.press("Home");
    assert.equal(await page.getByRole("tab", { name: /Waiting on you/ }).getAttribute("aria-selected"), "true");
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.getByRole("tab", { name: /Tickets & tasks/ }).getAttribute("aria-selected"), "true");
    await page.getByRole("tab", { name: /Waiting on you/ }).click();
    report.checks.push("3-row-sized scroll panel; keyboard and scroll access to task 5 without More; full queue; resolve task; category navigation");
  });

  await t.test("Chat sends local demo, safe text, attachment labels, and fresh chat", async () => {
    await page.getByRole("combobox", { name: "Agent mode" }).selectOption("Design");
    assert.equal(await page.getByRole("combobox", { name: "Agent mode" }).inputValue(), "Design");
    await page.getByRole("button", { name: "Voice input information" }).click();
    await page.getByRole("heading", { name: "A voice, soon." }).waitFor();
    await page.getByRole("button", { name: "Close dialog" }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "New chat", exact: true }).click();
    await page.getByRole("button", { name: "Plan my day", exact: true }).click();
    assert.equal(await page.getByRole("textbox", { name: "Chat with SAI" }).inputValue(), "Help me plan my day");
    await page.getByRole("textbox", { name: "Chat with SAI" }).fill("<script>alert('safe')</script>");
    await page.getByRole("button", { name: "Send message", exact: true }).click();
    await page.getByText("Message received.", { exact: false }).waitFor();
    assert.equal(await page.locator(".message").count(), 2);
    assert.equal(await page.locator(".message.user").innerText(), "<script>alert('safe')</script>");
    await screenshot("chat-mobile");
    await page.getByRole("button", { name: "Open conversations" }).click();
    await page.getByRole("button", { name: /Current conversation/ }).waitFor();
    await page.getByRole("button", { name: "Close dialog" }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "New chat", exact: true }).click();
    assert.equal(await page.locator(".message").count(), 0);
    await page.locator('input[type="file"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("demo") });
    await page.getByRole("button", { name: "Remove notes.txt" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Remove notes.txt" }).count(), 1);
    await page.getByRole("button", { name: "Remove notes.txt" }).click();
    await page.getByRole("button", { name: "Remove notes.txt" }).waitFor({ state: "hidden" });
    assert.equal(await page.getByRole("button", { name: "Send message", exact: true }).isDisabled(), true);
    report.checks.push("chat sends, escapes markup, resets; attachment filename add/remove; blank send disabled");
  });

  await t.test("Explore: two-column library, search, empty state, previews, and Escape", async () => {
    await page.getByRole("link", { name: "Explore", exact: true }).click();
    await page.getByRole("heading", { name: "Explore", exact: true }).waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll(".page-enter")].every((el) => Number(getComputedStyle(el).opacity) === 1));
    assert.equal(await page.locator(".tool-card").count(), 10);
    const exploreNavSize = await page.locator(".bottom-nav").evaluate((el) => {
      const { width, height } = el.getBoundingClientRect();
      return { width, height };
    });
    assert.deepEqual(exploreNavSize, homeNavSize);
    assert.equal(await page.getByRole("link", { name: "Explore", exact: true }).getAttribute("aria-current"), "page");
    await checkLayout("explore-390");
    await screenshot("explore-mobile");
    await axe("explore");
    await page.locator(".main-scroll").evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await screenshot("explore-bottom-mobile");
    const search = page.getByRole("searchbox", { name: "Search tools" });
    await search.fill("project");
    assert.equal(await page.locator(".tool-card").count(), 1);
    await page.getByRole("button", { name: "Projects", exact: true }).click();
    await page.getByRole("dialog").waitFor();
    await screenshot("tool-mobile");
    await axe("tool-preview");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await search.fill("does-not-exist");
    await page.getByRole("heading", { name: "No tools found.", exact: true }).waitFor();
    await page.getByRole("button", { name: "Show all tools", exact: true }).click();
    assert.equal(await page.locator(".tool-card").count(), 10);
    report.checks.push("10 tools; search filter and empty state; native tool preview; Escape dismissal");
  });

  await t.test("320px, desktop, reduced motion, focus, and 404", async () => {
    await page.setViewportSize({ width: 320, height: 640 });
    await checkLayout("explore-320");
    await screenshot("explore-320");
    await page.goto(base);
    await checkLayout("home-320");
    await page.locator("main .task-row").last().scrollIntoViewIfNeeded();
    await page.locator("main .task-row").last().click();
    await page.getByRole("dialog").waitFor();
    await page.getByRole("heading", { name: "Review onboarding copy", exact: true }).waitFor();
    await page.getByRole("button", { name: "Close dialog" }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.locator(".main-scroll").evaluate((el) => { el.scrollTop = 0; });
    await screenshot("home-320");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await checkLayout("home-desktop");
    await screenshot("home-desktop");
    await page.goto(`${base}/explore/`);
    await screenshot("explore-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(base);
    assert.equal(await page.locator(".task-section").evaluate((el) => getComputedStyle(el).opacity), "1");
    await screenshot("home-reduced");
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(":focus").innerText(), "Skip to content");
    await screenshot("keyboard");
    const response = await page.goto(`${base}/not-a-page/`);
    assert.equal(response.status(), 404);
    await page.getByRole("heading", { name: "Nothing waiting here.", exact: true }).waitFor();
    await screenshot("404");
    await axe("404");
    report.checks.push("320px and desktop: no overflow; reduced motion content visible; skip link first; 404 status and design");
  });

  await t.test("Mobile performance and enlarged text", async () => {
    const perfPage = await context.newPage();
    const cdp = await context.newCDPSession(perfPage);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false, latency: 150, downloadThroughput: 1_600_000 / 8, uploadThroughput: 750_000 / 8,
    });
    await perfPage.addInitScript(() => {
      window.__vitals = { lcp: 0, cls: 0 };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.__vitals.lcp = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__vitals.cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await perfPage.goto(base);
    await perfPage.waitForFunction(() => [...document.querySelectorAll(".page-enter")].every((el) => Number(getComputedStyle(el).opacity) === 1));
    const metrics = await perfPage.evaluate(() => ({
      ...window.__vitals,
      jsBytes: performance.getEntriesByType("resource").filter((entry) => entry.initiatorType === "script").reduce((sum, entry) => sum + entry.transferSize, 0),
      requests: performance.getEntriesByType("resource").map((entry) => entry.name),
    }));
    report.performance = metrics;
    assert.ok(metrics.lcp < 2500, `Mobile LCP ${metrics.lcp}ms`);
    assert.ok(metrics.cls < 0.05, `Mobile CLS ${metrics.cls}`);
    await perfPage.screenshot({ path: `${shots}/home-throttled.png` });
    await perfPage.close();
    await page.goto(base);
    await page.addStyleTag({ content: ".task-title { font-size: 28px !important; } .task-agent { font-size: 22px !important; } .task-status { font-size: 20px !important; }" });
    await checkLayout("enlarged-task-text");
    await screenshot("home-enlarged");
    report.checks.push("4x CPU and slow-4G LCP/CLS; task text at 200% without horizontal overflow");
  });

  await t.test("Category order: clean rail, swipe versus hold, smooth preview, and persistence", async () => {
    const reorderContext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
    const reorder = await reorderContext.newPage();
    reorder.on("pageerror", (error) => errors.push(error.message));
    const ids = () => reorder.locator(".category-rail [role=tab]").evaluateAll((tabs) => tabs.map((tab) => tab.id.replace("category-", "")));
    await reorder.goto(base);
    assert.equal(await reorder.locator(".category-wrap svg, .category-grip, .category-actions").count(), 0);
    await reorder.getByRole("button", { name: "Open conversations" }).click();
    await reorder.getByRole("button", { name: "Atur kategori", exact: true }).click();
    const settings = reorder.getByRole("dialog", { name: "Atur kategori" });
    await settings.waitFor();
    for (let i = 0; i < 3; i++) await settings.getByRole("button", { name: "Pindahkan Email ke kiri", exact: true }).click();
    assert.deepEqual(await ids(), ["email", "waiting", "tasks", "agents"]);
    assert.equal(await reorder.locator(":focus").getAttribute("aria-label"), "Pindahkan Email ke kiri");
    assert.equal(await settings.getByRole("button", { name: "Pindahkan Email ke kiri", exact: true }).getAttribute("aria-disabled"), "true");
    await reorder.screenshot({ path: `${shots}/category-settings.png` });
    await reorder.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const violations = await reorder.evaluate(async () => (await window.axe.run()).violations.map((item) => item.id));
    assert.deepEqual(violations, []);
    await settings.getByRole("button", { name: "Selesai", exact: true }).click();
    await reorder.reload();
    await reorder.waitForFunction(() => document.querySelector(".category-rail [role=tab]")?.id === "category-email");
    assert.deepEqual(await ids(), ["email", "waiting", "tasks", "agents"]);
    await reorder.getByRole("tab", { name: /Waiting on you/ }).focus();
    await reorder.keyboard.press("Home");
    assert.equal(await reorder.getByRole("tab", { name: /Email/ }).getAttribute("aria-selected"), "true");
    await reorder.keyboard.press("ArrowRight");
    assert.equal(await reorder.getByRole("tab", { name: /Waiting on you/ }).getAttribute("aria-selected"), "true");

    await reorder.evaluate(() => { localStorage.setItem("sai.category-order", '["waiting","waiting","agents","email"]'); });
    await reorder.reload();
    await reorder.getByRole("tab", { name: /Waiting on you/ }).waitFor();
    assert.deepEqual(await ids(), ["waiting", "tasks", "agents", "email"]);
    const bounds = await reorder.locator("#category-waiting").boundingBox();
    const contentWidth = await reorder.locator(".category-rail").evaluate((rail) => rail.scrollWidth);
    const quickSwipe = await reorder.locator("#category-tasks").boundingBox();
    await reorder.mouse.move(quickSwipe.x + quickSwipe.width / 2, quickSwipe.y + quickSwipe.height / 2);
    await reorder.mouse.down();
    await reorder.mouse.move(quickSwipe.x + quickSwipe.width / 2 - 90, quickSwipe.y + quickSwipe.height / 2, { steps: 6 });
    await reorder.mouse.up();
    assert.deepEqual(await ids(), ["waiting", "tasks", "agents", "email"], "quick mouse swipes scroll instead of reordering");
    assert.equal(await reorder.getByRole("tab", { name: /Waiting on you/ }).getAttribute("aria-selected"), "true", "scrolling must not accidentally select a category");
    await reorder.locator(".category-rail").evaluate((rail) => { rail.scrollLeft = 0; });
    await reorder.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await reorder.mouse.down();
    assert.equal(await reorder.locator(".is-dragging").count(), 0, "a tap must not start dragging");
    await reorder.locator("#category-waiting.is-dragging").waitFor();
    assert.ok(await reorder.locator("#category-waiting").evaluate((element) => Number(getComputedStyle(element).scale) > 1), "holding visibly lifts the category");
    await reorder.screenshot({ path: `${shots}/category-lifted.png` });
    const railBounds = await reorder.locator(".category-rail").boundingBox();
    const secondBounds = await reorder.locator("#category-tasks").boundingBox();
    await reorder.mouse.move(secondBounds.x + secondBounds.width * 0.75, bounds.y + bounds.height / 2, { steps: 8 });
    await reorder.waitForFunction(() => new DOMMatrixReadOnly(getComputedStyle(document.getElementById("category-tasks")).transform).m41 < -10);
    await reorder.screenshot({ path: `${shots}/category-live-preview.png` });
    assert.deepEqual(await ids(), ["waiting", "tasks", "agents", "email"], "siblings move aside visually before committing DOM order");
    await reorder.mouse.move(railBounds.x + railBounds.width - 3, bounds.y + bounds.height / 2, { steps: 12 });
    await reorder.waitForFunction(() => {
      const rail = document.querySelector(".category-rail");
      return rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2;
    });
    assert.equal(await reorder.locator(".category-rail").evaluate((rail) => rail.scrollWidth), contentWidth, "lifted tab must not enlarge its own scroll destination");
    await reorder.mouse.up();
    await reorder.waitForFunction(() => document.querySelector(".category-rail [role=tab]:last-child")?.id === "category-waiting");
    assert.deepEqual(await ids(), ["tasks", "agents", "email", "waiting"]);
    assert.deepEqual(await reorder.evaluate(() => JSON.parse(localStorage.getItem("sai.category-order"))), ["tasks", "agents", "email", "waiting"]);
    await reorder.screenshot({ path: `${shots}/categories-reordered.png` });
    await reorder.reload();
    await reorder.waitForFunction(() => document.querySelector(".category-rail [role=tab]")?.id === "category-tasks");
    assert.deepEqual(await ids(), ["tasks", "agents", "email", "waiting"]);

    const touch = await reorderContext.newCDPSession(reorder);
    await reorder.evaluate(() => {
      localStorage.removeItem("sai.category-order");
    });
    await reorder.reload();
    await reorder.locator("#category-waiting").waitFor();
    const touchRail = await reorder.locator(".category-rail").boundingBox();
    const touchY = touchRail.y + 25;
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 250, y: touchY, id: 1 }] });
    for (let x = 240; x >= 95; x -= 10) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: touchY, id: 1 }] });
    }
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await reorder.waitForFunction(() => document.querySelector(".category-rail").scrollLeft > 20);
    assert.deepEqual(await ids(), ["waiting", "tasks", "agents", "email"], "ordinary swipes on labels scroll without changing order");
    assert.equal(await reorder.getByRole("tab", { name: /Waiting on you/ }).getAttribute("aria-selected"), "true", "touch scrolling must not accidentally select a category");
    await reorder.locator(".category-rail").evaluate((rail) => { rail.scrollLeft = 0; });
    const touchGrip = await reorder.locator("#category-waiting").boundingBox();
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: touchGrip.x + touchGrip.width / 2, y: touchY, id: 2 }] });
    await reorder.locator("#category-waiting.is-dragging").waitFor();
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: touchRail.x + touchRail.width - 3, y: touchY, id: 2 }] });
    await reorder.waitForFunction(() => {
      const rail = document.querySelector(".category-rail");
      return rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2;
    });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await reorder.waitForFunction(() => document.querySelector(".category-rail [role=tab]:last-child")?.id === "category-waiting");
    assert.deepEqual(await ids(), ["tasks", "agents", "email", "waiting"], "touch hold lifts the label and permits dragging without a handle");
    await reorder.locator(".category-rail").evaluate((rail) => { rail.scrollLeft = 0; });
    const cancelGrip = await reorder.locator("#category-tasks").boundingBox();
    await reorder.mouse.move(cancelGrip.x + cancelGrip.width / 2, cancelGrip.y + cancelGrip.height / 2);
    await reorder.mouse.down();
    await reorder.locator("#category-tasks.is-dragging").waitFor();
    await reorder.mouse.move(touchRail.x + touchRail.width - 3, touchY, { steps: 5 });
    await reorder.keyboard.press("Escape");
    await reorder.mouse.up();
    assert.equal(await reorder.locator(".is-dragging").count(), 0);
    assert.deepEqual(await ids(), ["tasks", "agents", "email", "waiting"], "Escape cancels without changing order");
    await reorder.getByRole("tab", { name: /Tickets & tasks/ }).focus();
    await reorder.keyboard.press("Alt+ArrowRight");
    assert.deepEqual(await ids(), ["agents", "tasks", "email", "waiting"]);
    await reorder.keyboard.press("Alt+ArrowLeft");
    assert.deepEqual(await ids(), ["tasks", "agents", "email", "waiting"]);

    await reorder.addInitScript(() => {
      Storage.prototype.setItem = () => { throw new DOMException("Storage is blocked", "SecurityError"); };
    });
    await reorder.reload();
    await reorder.getByRole("tab", { name: /Tickets & tasks/ }).focus();
    await reorder.keyboard.press("Shift+F10");
    await reorder.getByRole("dialog", { name: "Atur kategori" }).getByRole("button", { name: "Pindahkan Email ke kiri", exact: true }).click();
    await reorder.getByText("Urutan berubah, tetapi browser tidak mengizinkan penyimpanan.", { exact: false }).first().waitFor();
    assert.deepEqual(await ids(), ["tasks", "email", "agents", "waiting"]);
    await reorderContext.close();
    report.checks.push("no category icons, handles, or arrows; quick mouse/touch swipes scroll without selecting; hold-to-lift reorder; live sibling displacement; edge autoscroll; persistence; Alt+arrow reordering; context-menu alternative; Escape cancellation; blocked storage feedback");
  });

  t.after(async () => { await writeFile(`${shots}/report.json`, JSON.stringify(report, null, 2)); });
  assert.deepEqual(errors, []);
});
