/* Browser regression against the production build and a synthetic local preview.
   Never connects to the user's running preview or browser profile. */
const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  http = require("node:http"),
  path = require("node:path"),
  os = require("node:os");
const Finance = require("../finance-core.js"),
  snapshot = require("./fixtures/workbook-sample.cjs");
const root = path.resolve(__dirname, "../dist"),
  entry = fs.existsSync(path.join(root, "index.html"))
    ? "index.html"
    : "react.html";
const prefix = "/IncomeExpenseAnalyzer/"; // Also verify GitHub Pages subdirectory asset paths.
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};
const server = http.createServer((req, res) => {
  const uri = new URL(req.url, "http://localhost").pathname;
  if (!uri.startsWith(prefix)) {
    res.writeHead(404);
    return res.end();
  }
  const relative = decodeURIComponent(uri.slice(prefix.length)) || entry,
    file = path.resolve(root, relative);
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end();
  }
  fs.readFile(file, (error, body) => {
    res.writeHead(error ? 404 : 200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
    });
    res.end(error ? "Not found" : body);
  });
});
const keys = [
  "mw-tx",
  "mw-cards",
  "mw-plans",
  "mw-category-meta",
  "mw-plan-overrides",
  "mw-card-overrides",
  "mw-theme",
  "mw-tx-overrides",
  "mw-workspace",
  "mw-budgets",
  "mw-category-aliases",
  "mw-subscriptions",
];
const views = [
  "overview",
  "transactions",
  "calendar",
  "accounts",
  "cards",
  "subscriptions",
  "installments",
  "categories",
  "settings",
];
function fixture() {
  const rows = Array.from({ length: 24 }, (_, i) => ({
    id: "tx-sample-" + i,
    date: "2026-10-" + String(i + 1).padStart(2, "0"),
    income: 0,
    expense: 100 + i,
    categories: { Food: 100 + i },
    category: "Food",
    card: "test-card",
    note: i === 18 ? "Café <b>literal</b> lunch" : "Everyday meal " + (i + 1),
  }));
  rows.push({
    id: "tx-salary",
    date: "2026-10-01",
    income: 30000,
    expense: 0,
    categories: {},
    category: "Salary",
    note: "Monthly salary",
  });
  return {
    "mw-tx": rows,
    "mw-cards": [
      {
        id: "test-card",
        name: "Everyday Violet",
        last4: "4812",
        kind: "credit",
        color: "#8562CB",
        color2: "#272445",
        status: "Active",
        dueDay: 25,
      },
    ],
    "mw-plans": [
      {
        id: "plan-test",
        name: "Studio laptop",
        amount: 12000,
        months: 12,
        rate: 0.59,
        monthly: 1070.8,
        total: 12849.6,
        status: "Ongoing",
        paidMonths: 2,
        startMonth: "2026-08",
        card: "test-card",
      },
    ],
    "mw-category-meta": {
      Food: { type: "Expense", color: "#9476CF" },
      Salary: { type: "Income", color: "#329A7B" },
    },
    "mw-plan-overrides": {},
    "mw-card-overrides": {},
    "mw-theme": "light",
    "mw-tx-overrides": {},
    "mw-workspace": { mode: "fresh" },
    "mw-budgets": { "2026-10": 10000 },
    "mw-category-aliases": {},
  };
}
const pack = (data) =>
  Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, JSON.stringify(value)]),
  );
const backup = (data, version = 2) =>
  `/* Moneywise backup v${version}. Import through Moneywise; do not execute. */\nwindow.MONEYWISE_BACKUP_JSON = ${JSON.stringify(JSON.stringify({ format: "moneywise-backup", version, data }))};\n`;
let browser,
  vite,
  localServer,
  base,
  checks = 0;
const errors = [],
  external = [];
async function run(name, fn) {
  await fn();
  checks++;
  console.log(`PASS ${checks}: ${name}`);
}
async function setup(data, options = {}, { stepAnimationClock = false, url = base } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1050 },
    timezoneId: "Asia/Bangkok",
    reducedMotion: "no-preference",
    ...options,
  });
  await context.route("**/*", (route) => {
    if (new URL(route.request().url()).hostname !== "127.0.0.1") {
      external.push(route.request().url());
      return route.abort();
    }
    return route.continue();
  });
  await context.addInitScript((values) => {
    if (!sessionStorage.getItem("migration-test-seeded")) {
      for (const [key, value] of Object.entries(values))
        localStorage.setItem(key, value);
      sessionStorage.setItem("migration-test-seeded", "yes");
    }
    window.showSaveFilePicker = undefined;
  }, pack(data));
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("dialog", (dialog) => dialog.accept());
  // Shift the calendar date while keeping Motion and the browser on the same animation clock after reloads.
  await page.addInitScript(({ fixtureTime, stepAnimationClock }) => {
    const RealDate = Date;
    const started = RealDate.now();
    let animationMs = 0;
    if (stepAnimationClock) {
      // Keep animation steps observable even when the runner drops frames.
      const advance = () => {
        animationMs += 16;
        requestAnimationFrame(advance);
      };
      requestAnimationFrame(advance);
    }
    const now = () =>
      fixtureTime + (stepAnimationClock ? animationMs : RealDate.now() - started);
    window.Date = new Proxy(RealDate, {
      apply() {
        return new RealDate(now()).toString();
      },
      construct(target, args, newTarget) {
        return Reflect.construct(target, args.length ? args : [now()], newTarget);
      },
      get(target, property, receiver) {
        return property === "now" ? now : Reflect.get(target, property, receiver);
      },
    });
  }, { fixtureTime: Date.parse("2026-10-21T05:00:00Z"), stepAnimationClock });
  await page.goto(url);
  await page.locator("[data-page=overview]").waitFor();
  return { page, context };
}
async function startFixturePreview() {
  const { createServer } = await import("vite");
  vite = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  localServer = http.createServer((req, res) => {
    if (req.url === "/data.json") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(snapshot));
      return;
    }
    vite.middlewares(req, res);
  });
  await new Promise((resolve) => localServer.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${localServer.address().port}/`;
}
async function clickNav(page, view) {
  const trigger = page.getByRole("button", { name: "Open navigation", exact: true });
  const mobile = await page.evaluate(() => !matchMedia("(min-width: 1100px)").matches);
  if (mobile) await trigger.click();
  await page.locator(`.nav-item[data-view=${view}]`).click();
  if (mobile) await page.locator(".mobile-nav-drawer").waitFor({ state: "detached" });
}
async function nav(page, view) {
  await clickNav(page, view);
  await page.locator(`[data-page=${view}]`).waitFor();
  try {
    await page.waitForFunction(
      (view) =>
        [...document.querySelectorAll("[data-page]")].every(
          (node) => node.getAttribute("data-page") === view,
        ),
      view,
    );
  } catch (error) {
    console.error(
      "Navigation diagnostic",
      view,
      await page.locator("[data-page]").evaluateAll((nodes) =>
        nodes.map((node) => ({
          page: node.getAttribute("data-page"),
          style: node.getAttribute("style"),
          animations: node.getAnimations().map((animation) => ({
            state: animation.playState,
            time: animation.currentTime,
            start: animation.startTime,
          })),
        })),
      ),
    );
    await page.screenshot({
      path: path.join(os.tmpdir(), "moneywise-react-nav-failure.png"),
      fullPage: true,
    });
    throw error;
  }
}
async function choose(page, label, text) {
  const trigger = page.getByRole("combobox", { name: label, exact: true });
  await trigger.click();
  await page.getByRole("option", { name: text, exact: true }).click();
  // Wait until the popup restores access to its surrounding controls.
  await trigger
    .and(page.locator('[aria-expanded="false"]'))
    .getByText(text, { exact: true })
    .waitFor();
}
async function close(page) {
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.locator(".modal-backdrop").waitFor({ state: "detached" });
}
async function closeDayPanel(page) {
  await page
    .getByRole("button", { name: "Close day details", exact: true })
    .click();
  await page.locator(".calendar-inspector").waitFor({ state: "detached" });
}
async function save(page) {
  await page.locator(".save-modal").click();
  await page.locator(".modal-backdrop").waitFor({ state: "detached" });
}
async function stored(page, key) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
}
async function raw(page) {
  return page.evaluate(
    (keys) =>
      Object.fromEntries(
        keys
          .filter((key) => localStorage.getItem(key) !== null)
          .map((key) => [key, localStorage.getItem(key)]),
      ),
    keys,
  );
}
async function load(page, source) {
  await nav(page, "settings");
  await page.locator("#backup-file").setInputFiles({
    name: "savedata.js",
    mimeType: "text/javascript",
    buffer: Buffer.from(source),
  });
}
async function screenshot(page, name) {
  if (!process.env.MW_SCREENSHOT_DIR) return;
  // Full-page captures must visit sections before recording scroll reveals.
  for (const section of await page
    .locator("[data-page=overview] [data-studio-reveal]")
    .all()) {
    await section.scrollIntoViewIfNeeded();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction(() => scrollY === 0);
  await page.screenshot({
    path: path.join(
      process.env.MW_SCREENSHOT_DIR,
      `moneywise-react-${name}.png`,
    ),
    fullPage: true,
    animations: "disabled",
  });
}

(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}${prefix}`;
  try {
    browser = await chromium.launch({
      channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
      headless: true,
    });
    const initial = fixture(),
      { page, context } = await setup(initial);
    await run(
      "same legacy storage keys are byte-for-byte unchanged on React startup",
      async () => {
        assert.deepEqual(await raw(page), pack(initial));
        assert.equal(await page.locator("[data-moneywise-react]").count(), 1);
        assert.match(
          await page
            .locator(".overview-terrain")
            .evaluate((node) => getComputedStyle(node).backgroundImage),
          /radial-gradient/,
        );
        assert.match(await page.locator(".kpis").innerText(), /2,676\.00/);
        // At 26.76%, the animated marker should settle on the right edge of the ring.
        await page.waitForFunction(() => {
          const marker = document
            .querySelector(".budget-orbit-pip")
            ?.getBoundingClientRect();
          const ring = document
            .querySelector(".budget-orbit-track")
            ?.getBoundingClientRect();
          if (!marker || !ring) return false;
          const dx =
            marker.left + marker.width / 2 - ring.left - ring.width / 2;
          const dy =
            marker.top + marker.height / 2 - ring.top - ring.height / 2;
          return (
            dx > ring.width * 0.47 &&
            dy > ring.height * 0.035 &&
            dy < ring.height * 0.08
          );
        });
      },
    );
    await run(
      "Chart presentation, keyboard scrubbing and day drill-through preserve all storage",
      async () => {
        const before = await raw(page);
        assert.match(
          await page.locator(".flow-readout").innerText(),
          /2,676\.00/,
        );
        await page
          .getByRole("button", { name: "Area chart", exact: true })
          .click();
        assert.equal(
          await page.locator(".flow-canvas").getAttribute("data-chart-style"),
          "area",
        );
        await page.getByRole("button", { name: "Daily", exact: true }).click();
        const scrubber = page.getByRole("slider", {
          name: "Explore cash flow periods",
        });
        await scrubber.focus();
        await scrubber.press("Home");
        assert.match(
          await page.locator(".flow-readout").innerText(),
          /30,000\.00/,
        );
        assert.match(
          await page.locator(".flow-readout").innerText(),
          /100\.00/,
        );
        await page
          .getByRole("button", { name: "View period", exact: true })
          .click();
        assert.match(
          await page.getByRole("dialog").innerText(),
          /Monthly salary/,
        );
        await close(page);
        await scrubber.focus();
        await scrubber.press("End");
        assert.match(
          await scrubber.getAttribute("aria-valuetext"),
          /2026-10-31/,
        );
        await page
          .getByRole("button", { name: "Monthly", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Bar chart", exact: true })
          .click();
        assert.deepEqual(await raw(page), before);
        await screenshot(page, "studio-overview");
      },
    );
    await run(
      "Category mosaic/ring and daily heatmap open actual existing workflows",
      async () => {
        const before = await raw(page);
        assert.equal(await page.locator(".heatmap-day").count(), 31);
        assert.match(
          await page.locator(".allocation-readout").innerText(),
          /2,676\.00/,
        );
        await page
          .getByRole("button", { name: "Category ring", exact: true })
          .click();
        assert.match(
          await page.locator(".category-ring-center").innerText(),
          /2,676\.00/,
        );
        await page
          .getByRole("button", { name: "Category mosaic", exact: true })
          .click();
        await page.locator('.heatmap-day[data-date="2026-10-19"]').click();
        assert.match(
          await page.getByRole("dialog").innerText(),
          /Café <b>literal<\/b>/,
        );
        await close(page);
        await page.locator('.heatmap-day[data-date="2026-10-31"]').click();
        assert.equal(await page.locator("#date").inputValue(), "2026-10-31");
        await close(page);
        await page
          .getByRole("button", { name: "View Food transactions", exact: true })
          .click();
        await page.locator("[data-page=transactions]").waitFor();
        assert.match(
          await page.locator(".ledger-totals").innerText(),
          /24 matching records/,
        );
        await nav(page, "overview");
        assert.deepEqual(await raw(page), before);
      },
    );
    await run(
      "Optional photographic welcome is accessible, responsive and never replaces ledger data",
      async () => {
        const before = await raw(page);
        const welcome = page.getByRole("button", {
          name: "Welcome",
          exact: true,
        });
        await welcome.click();
        await page
          .getByRole("dialog", { name: "Welcome to Moneywise", exact: true })
          .waitFor();
        await page.locator(".welcome-photo").evaluate((img) => img.decode());
        assert.match(
          await page.locator(".welcome-month").innerText(),
          /30,000\.00/,
        );
        if (process.env.MW_SCREENSHOT_DIR)
          await page.screenshot({
            path: path.join(
              process.env.MW_SCREENSHOT_DIR,
              "moneywise-studio-welcome.png",
            ),
            animations: "disabled",
          });
        await page.keyboard.press("Escape");
        await page.locator(".welcome-page").waitFor({ state: "detached" });
        // The dialog restores focus asynchronously after unmounting.
        await welcome.and(page.locator(":focus")).waitFor();
        await page.setViewportSize({ width: 390, height: 844 });
        await page
          .getByRole("button", { name: "Replay welcome", exact: true })
          .click();
        assert.equal(
          await page
            .locator(".welcome-page")
            .evaluate((node) => node.scrollWidth > innerWidth + 1),
          false,
        );
        if (process.env.MW_SCREENSHOT_DIR)
          await page.screenshot({
            path: path.join(
              process.env.MW_SCREENSHOT_DIR,
              "moneywise-studio-welcome-mobile.png",
            ),
            animations: "disabled",
          });
        await page
          .getByRole("button", { name: "Continue to workspace", exact: true })
          .click();
        await page.locator(".welcome-page").waitFor({ state: "detached" });
        await page.setViewportSize({ width: 1440, height: 1050 });
        assert.deepEqual(await raw(page), before);
      },
    );
    await run(
      "Overview daily/monthly chart, exact values, budget editing and drill-through",
      async () => {
        await page.getByRole("button", { name: "Daily", exact: true }).click();
        await page.locator(".space-chart-data summary").click();
        assert.equal(
          await page.locator(".space-chart-data tbody tr").count(),
          31,
        );
        await page
          .getByRole("button", { name: "Monthly", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Edit budget", exact: false })
          .click();
        await page.locator("#monthly-budget").fill("12000");
        await save(page);
        assert.equal((await stored(page, "mw-budgets"))["2026-10"], 12000);
        await screenshot(page, "overview-light");
        await page.locator(".activity-month").last().click();
        await page.locator("[data-page=transactions]").waitFor();
      },
    );
    await run(
      "Transactions pagination, day sorting, filters and CSV across all pages",
      async () => {
        await nav(page, "transactions");
        assert.equal(await page.locator(".day-ledger").count(), 10);
        await page.getByRole("button", { name: "Page 2", exact: true }).click();
        assert.equal(
          await page
            .getByRole("button", { name: "Page 2", exact: true })
            .getAttribute("aria-current"),
          "page",
        );
        await choose(page, "Sort days", "Oldest first");
        assert.match(
          await page.locator(".space-day-date").first().innerText(),
          /^1\n/,
        );
        await choose(page, "Filter type", "Income");
        assert.equal(await page.locator(".day-ledger").count(), 1);
        await page
          .getByRole("button", { name: "Clear filters", exact: true })
          .click();
        const download = page.waitForEvent("download");
        await page
          .getByRole("button", { name: "Export CSV", exact: true })
          .click();
        const file = await download;
        const csv = fs.readFileSync(await file.path(), "utf8");
        assert.equal(csv.trim().split(/\r?\n/).length, 26);
        assert.match(csv, /Everyday Violet/);
        await page
          .getByRole("button", { name: "Month totals", exact: true })
          .click();
        assert.equal(await page.locator(".table-wrap tbody tr").count(), 1);
        await page
          .getByRole("button", { name: "Open days", exact: true })
          .click();
      },
    );
    await run(
      "Search, colored detail records, safe text, nested-menu Escape, editing and duplicate/delete/Undo",
      async () => {
        const find = async (text) => {
          await page.locator("#ledger-search").fill(text);
          await page
            .getByRole("button", { name: "Search", exact: true })
            .click();
          await page
            .getByRole("button", { name: "Details", exact: true })
            .click();
        };
        await find("Café");
        assert.equal(await page.locator(".entry-item b b").count(), 0);
        assert.match(
          await page.locator(".entry-item").innerText(),
          /<b>literal<\/b>/,
        );
        await page.locator(".entry-item").click({ button: "right" });
        await page.getByRole("menu").waitFor();
        await page.keyboard.press("Escape");
        await page.getByRole("menu").waitFor({ state: "detached" });
        await page.getByRole("dialog").waitFor({ state: "visible" });
        assert.equal(await page.getByRole("dialog").count(), 1);
        await page
          .locator(".entry-item")
          .getByRole("button", { name: "Edit", exact: true })
          .click();
        await page.locator("#amount").fill("125");
        await save(page);
        assert.equal(
          (await stored(page, "mw-tx")).find((row) => row.id === "tx-sample-18")
            .expense,
          125,
        );
        await find("Café");
        await page
          .getByRole("button", { name: "Duplicate", exact: true })
          .click();
        await page.locator("#note").fill("Duplicated meal");
        await save(page);
        assert.equal((await stored(page, "mw-tx")).length, 26);
        await find("Duplicated meal");
        await page.getByRole("button", { name: "Delete", exact: true }).click();
        await page.locator(".modal-backdrop").waitFor({ state: "detached" });
        assert.equal((await stored(page, "mw-tx")).length, 25);
        await page
          .getByRole("button", { name: "Undo delete", exact: true })
          .click();
        assert.equal((await stored(page, "mw-tx")).length, 26);
        await page
          .getByRole("button", { name: "Clear filters", exact: true })
          .click();
      },
    );
    await run(
      "Transaction validation, themed keyboard dropdown and category type filtering",
      async () => {
        await page
          .getByRole("button", { name: "Add transaction", exact: true })
          .click();
        await page.locator(".save-modal").click();
        await page.getByRole("alert").waitFor();
        await page.locator("#amount").fill("42.50");
        await choose(page, "Type", "Income");
        await page
          .getByRole("combobox", { name: "Category", exact: true })
          .click();
        await page.getByRole("listbox").waitFor({ state: "visible" });
        assert.equal(
          await page.getByRole("option", { name: "Food", exact: true }).count(),
          0,
        );
        await page.keyboard.press("Escape");
        await page.getByRole("listbox").waitFor({ state: "detached" });
        await page.getByRole("dialog").waitFor({ state: "visible" });
        assert.equal(await page.getByRole("dialog").count(), 1);
        await choose(page, "Category", "Salary");
        await page.locator("#note").fill("Side income");
        await save(page);
        assert.equal((await stored(page, "mw-tx")).at(-1).income, 42.5);
      },
    );
    await run(
      "Cards reveal, hover flip, keyboard flip and filtered activity",
      async () => {
        await nav(page, "cards");
        const card = page.locator("[data-space-card=test-card]");
        assert.doesNotMatch(
          await card.locator(".wallet-front").innerText(),
          /Everyday Violet|4812/,
        );
        assert.equal(
          await card.locator(".space-card-back").evaluate((node) => node.inert),
          true,
        );
        await card
          .getByRole("button", { name: "Show recorded purchases" })
          .click();
        assert.match(
          await card.locator("[data-card-purchase-value]").innerText(),
          /2,808\.00/,
        );
        await card
          .getByRole("button", { name: "Hide recorded purchases" })
          .click();
        assert.equal(
          await card.locator("[data-card-purchase-value]").innerText(),
          "••••••",
        );
        await card.evaluate((node) => {
          const back = node.querySelector(".space-card-back");
          const rotator = node.querySelector(".space-card-rotator");
          const observer = new MutationObserver(() => {
            if (back.inert) return;
            const matrix = new DOMMatrixReadOnly(
              getComputedStyle(rotator).transform,
            );
            node.dataset.backSettled = String(
              matrix.m11 < -0.9999 && Math.abs(matrix.m13) < 0.0001,
            );
            observer.disconnect();
          });
          observer.observe(back, {
            attributes: true,
            attributeFilter: ["inert"],
          });
        });
        const stage = card.locator(".wallet-card-stage");
        assert.equal(
          await card
            .locator(".space-wallet-card-actions")
            .getByText("Flip", { exact: true })
            .count(),
          0,
        );
        await stage.hover();
        await page.waitForFunction(
          () => document.querySelector(".react-card-face")?.inert === true,
        );
        const activity = card.getByRole("button", {
          name: "View activity",
          exact: false,
        });
        await activity.waitFor();
        assert.equal(await card.getAttribute("data-back-settled"), "true");
        assert.equal(
          await card.locator(".wallet-back-identity strong").innerText(),
          "Everyday Violet",
        );
        assert.equal(
          await card.locator('.wallet-back-number [aria-hidden="true"]').innerText(),
          "XXXX 4812",
        );
        await page.mouse.move(3, 3);
        await page.waitForFunction(
          () => document.querySelector(".react-card-face")?.inert === false,
        );
        await card.locator(".wallet-keyboard-toggle").press("Enter");
        await activity.waitFor();
        const originalViewport = page.viewportSize();
        for (const width of [320, 390, 768, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          assert.equal(
            await card.locator(".space-card-back").evaluate((face) => {
              const frame = face.getBoundingClientRect();
              return [
                ...face.querySelectorAll(".space-card-back-actions button"),
              ].every((button) => {
                const rect = button.getBoundingClientRect();
                return (
                  rect.left >= frame.left &&
                  rect.right <= frame.right &&
                  rect.bottom <= frame.bottom - 4
                );
              });
            }),
            true,
            `Card actions fit inside the face at ${width}px`,
          );
        }
        await page.setViewportSize(originalViewport);
        await stage.hover();
        await activity.click();
        await page.locator("[data-page=transactions]").waitFor();
        assert.match(
          await page
            .getByRole("combobox", { name: "Filter payment" })
            .innerText(),
          /Everyday Violet/,
        );
      },
    );
    await run(
      "Cash-card creation, gradient and network previews, editing and two wallet sections",
      async () => {
        await nav(page, "cards");
        await page
          .getByRole("button", { name: "Add cash card", exact: true })
          .click();
        await page.locator("#name").fill("Everyday Cash");
        await page.locator("#last4").fill("9876");
        const previewSides = page.getByRole("group", { name: "Card preview side" });
        assert.doesNotMatch(
          await page.locator("#card-preview").innerText(),
          /Everyday Cash|9876/,
        );
        await previewSides.getByRole("button", { name: "Back", exact: true }).click();
        assert.equal(
          await page.locator("#card-preview-back .wallet-back-identity strong").innerText(),
          "Everyday Cash",
        );
        assert.equal(
          await page.locator('#card-preview-back .wallet-back-number [aria-hidden="true"]').innerText(),
          "XXXX 9876",
        );
        await previewSides.getByRole("button", { name: "Front", exact: true }).click();
        for (const [label, network] of [
          ["Mastercard", "mastercard"],
          ["UnionPay", "unionpay"],
          ["JCB", "jcb"],
          ["Visa", "visa"],
        ]) {
          await choose(page, "Card network", label);
          await page
            .locator(`#card-preview [data-network="${network}"]`)
            .waitFor();
        }
        assert.equal(
          await page.locator('.react-modal input[type="color"]').count(),
          0,
        );
        assert.equal(await page.locator("#statement-day").inputValue(), "");
        await page.locator("#statement-day").fill("25");
        await page.locator("#due").fill("31");
        await page.locator("#card-color-hex").fill("#abc");
        await page.locator("#card-color-hex").blur();
        await page.locator("#card-color-hex-end").fill("#123456");
        await page.locator("#card-color-hex-end").blur();
        assert.match(
          await page.locator("#card-preview").getAttribute("style"),
          /170, 187, 204/,
        );
        await save(page);
        const cash = (await stored(page, "mw-cards")).find(
          (card) => card.name === "Everyday Cash",
        );
        assert.equal(cash.kind, "cash");
        assert.equal(cash.statementDay, 25);
        assert.equal(cash.network, "visa");
        assert.equal(cash.color, "#AABBCC");
        assert.equal(cash.color2, "#123456");
        assert.equal(
          await page.locator("#wallet-cash-title").innerText(),
          "Cash cards 1",
        );
        await page
          .getByRole("button", { name: "Edit Everyday Cash", exact: true })
          .click();
        assert.equal(await page.locator("#card-network").innerText(), "Visa");
        assert.equal(await page.locator("#statement-day").inputValue(), "25");
        await page.locator("#name").fill("Cash Polygon");
        await save(page);
        assert.match(
          await page.locator(`#wallet-${cash.id} .space-card-back-meta`).innerText(),
          /Closing day 25/,
        );
        await choose(page, "Card", "Cash Polygon");
        assert.equal(await page.locator("#simulate-closing-day").inputValue(), "25");
        assert.equal(await page.locator("#simulate-due-day").inputValue(), "31");
        await page.locator("#statement-purchase").fill("2026-10-25");
        await page.locator("#statement-posted").fill("2026-10-26");
        const result = page.locator(".statement-result");
        assert.match(await result.innerText(), /After cutoff/);
        assert.equal(
          await result.locator("time").getAttribute("datetime"),
          "2026-11-30",
        );
        await screenshot(page, "cards-light");
      },
    );
    await run(
      "Card calendar day panel, date-specific quick add and short-month due dates",
      async () => {
        await page
          .getByRole("button", { name: "Open card calendar", exact: true })
          .click();
        await page.locator("[data-page=calendar]").waitFor();
        assert.equal(
          await page
            .getByRole("group", { name: "Calendar event filter" })
            .getByRole("button", { name: "Cards", exact: true })
            .getAttribute("aria-pressed"),
          "true",
        );
        const day = page.locator('.planner-day[data-date="2026-10-21"]');
        const drawer = page.locator(".calendar-inspector");
        await day.click();
        await drawer
          .getByRole("heading", { name: "Everyday Violet" })
          .waitFor();
        assert.match(
          await drawer.locator(".drawer-card").innerText(),
          /Recorded this day\s+฿120\.00/,
        );
        await drawer
          .getByRole("button", { name: "Activity", exact: true })
          .click();
        await drawer.getByRole("button", { name: "Full details" }).click();
        await page.locator(".entry-item").first().waitFor();
        await close(page);
        await day.click();
        await page
          .getByRole("button", {
            name: "Add expense on 2026-10-21",
            exact: true,
          })
          .click();
        assert.equal(await page.locator("#date").inputValue(), "2026-10-21");
        await page.locator("#amount").fill("50");
        await choose(page, "Category", "Food");
        await choose(page, "Payment method", "Cash Polygon · •••• 9876");
        await page.locator("#note").fill("Cash calendar purchase");
        await save(page);
        await choose(page, "Calendar month", "February 2027");
        assert.match(
          await page
            .locator(".planner-cell")
            .filter({
              has: page.locator('.planner-day[data-date="2027-02-28"]'),
            })
            .innerText(),
          /Cash Polygon due/,
        );
        await nav(page, "cards");
        await page
          .getByRole("button", { name: "Edit Cash Polygon", exact: true })
          .click();
        await page.locator("#due").fill("28");
        await save(page);
        assert.equal(
          (await stored(page, "mw-cards")).find(
            (card) => card.name === "Cash Polygon",
          ).dueDay,
          28,
        );
      },
    );
    await run(
      "Installment calculator terms/rates, live totals, edit/details, manual progress and pin",
      async () => {
        await nav(page, "installments");
        await page
          .getByRole("button", { name: "Add plan", exact: true })
          .click();
        await page.locator("#name").fill("New headphones");
        await page.locator("#plan-amount").fill("6000");
        await page.getByRole("combobox", { name: "Term", exact: true }).click();
        assert.deepEqual(await page.getByRole("option").allTextContents(), [
          "1 mo",
          "3 mo",
          "4 mo",
          "6 mo",
          "10 mo",
          "12 mo",
          "15 mo",
          "18 mo",
          "24 mo",
          "36 mo",
        ]);
        await page.getByRole("option", { name: "3 mo", exact: true }).click();
        await choose(page, "Interest rate / month", "0.59%");
        assert.equal(await page.locator("#monthly").inputValue(), "2035.40");
        await save(page);
        const target = page.locator(".plan-card").filter({
          has: page.getByRole("heading", { name: "New headphones" }),
        });
        await target.getByRole("button", { name: "Edit", exact: true }).click();
        await page.locator("#name").fill("Travel headphones");
        await save(page);
        const plan = page.locator(".plan-card").filter({
          has: page.getByRole("heading", { name: "Travel headphones" }),
        });
        await plan
          .getByRole("button", { name: "Details", exact: true })
          .click();
        assert.match(
          await page.locator(".detail-metrics").innerText(),
          /2,035\.40/,
        );
        await close(page);
        const count = (await stored(page, "mw-tx")).length;
        await plan
          .getByRole("button", { name: "Mark month paid", exact: true })
          .click();
        assert.equal(
          (await stored(page, "mw-plans")).find(
            (plan) => plan.name === "Travel headphones",
          ).paidMonths,
          1,
        );
        assert.equal((await stored(page, "mw-tx")).length, count);
        await page
          .getByRole("button", { name: "Pin Travel headphones", exact: true })
          .click();
        assert.equal(
          (await stored(page, "mw-workspace")).pinnedPlans.length,
          1,
        );
        await screenshot(page, "installments");
      },
    );
    await run(
      "Installments group by status and reveal new plans above older plans",
      async () => {
        const state = fixture();
        const sample = state["mw-plans"][0];
        state["mw-plans"] = [
          { ...sample, id: "old-paid", name: "Paid fixture", status: "Completed" },
          { ...sample, id: "older-ongoing", name: "Older ongoing" },
          { ...sample, id: "older-planned", name: "Older planned", status: "Plan" },
          { ...sample, id: "recent-ongoing", name: "Recent ongoing" },
        ];
        state["mw-workspace"].pinnedPlans = ["old-paid", "older-ongoing"];
        const { page: p, context } = await setup(state, { reducedMotion: "reduce" });
        try {
          const names = () => p.locator(".plan-card h3").allTextContents();
          const filters = p.getByRole("group", { name: "Installment status filter" });
          const selectStatus = (name) => filters.getByRole("button", { name, exact: true }).click();
          const addPlan = async (name, status) => {
            await p.getByRole("button", { name: "Add plan", exact: true }).click();
            await p.locator("#name").fill(name);
            await p.locator("#plan-amount").fill("900");
            if (status) await choose(p, "Status", status);
            await save(p);
          };
          await nav(p, "subscriptions");
          await p.getByRole("button", { name: "Installment plans", exact: true }).click();
          await filters.waitFor();
          assert.deepEqual(await names(), ["Older ongoing", "Recent ongoing", "Older planned", "Paid fixture"]);
          const commitment = await p.locator(".space-installment-banner strong").innerText();
          await selectStatus("Completed");
          assert.deepEqual(await names(), ["Paid fixture"]);
          assert.equal(await p.locator(".space-installment-banner strong").innerText(), commitment);
          await addPlan("Newest ongoing");
          assert.equal(await filters.getByRole("button", { name: "Ongoing", exact: true }).getAttribute("aria-pressed"), "true");
          assert.deepEqual(await names(), ["Newest ongoing", "Older ongoing", "Recent ongoing"]);
          const updatedCommitment = await p.locator(".space-installment-banner strong").innerText();
          assert.notEqual(updatedCommitment, commitment);
          await addPlan("Newest planned", "Plan");
          assert.deepEqual(await names(), ["Newest planned", "Older planned"]);
          assert.equal(await p.locator(".space-installment-banner strong").innerText(), updatedCommitment);
          const order = (await stored(p, "mw-plans")).map(({ id }) => id);
          await p.locator(".plan-card").filter({ hasText: "Older planned" })
            .getByRole("button", { name: "Edit", exact: true }).click();
          await p.locator("#name").fill("Edited older plan");
          await save(p);
          assert.deepEqual((await stored(p, "mw-plans")).map(({ id }) => id), order);
          assert.deepEqual(await names(), ["Newest planned", "Edited older plan"]);
          await p.reload();
          await filters.waitFor();
          await selectStatus("Planned");
          assert.deepEqual(await names(), ["Newest planned", "Edited older plan"]);
          await p.setViewportSize({ width: 320, height: 700 });
          await selectStatus("Completed");
          assert.deepEqual(await names(), ["Paid fixture"]);
          assert.equal(await filters.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true);
        } finally {
          await context.close();
        }
      },
    );
    await run(
      "Category rename/color/type follows historical purchases without changing amounts",
      async () => {
        await nav(page, "categories");
        await page
          .getByRole("button", { name: "Edit Food", exact: true })
          .click();
        await page.locator("#name").fill("Meals");
        await page.locator("#card-color-hex").fill("#FF8855");
        await save(page);
        assert.equal((await stored(page, "mw-category-aliases")).Food, "Meals");
        assert.equal(
          (await stored(page, "mw-category-meta")).Meals.color,
          "#FF8855",
        );
        await nav(page, "transactions");
        await page
          .getByRole("button", { name: "Clear filters", exact: true })
          .click();
        await choose(page, "Filter category", "Meals");
        assert.ok((await page.locator(".day-ledger").count()) > 0);
        await page
          .getByRole("button", { name: "Details", exact: true })
          .first()
          .click();
        assert.match(
          await page.locator(".entry-category-chip").first().innerText(),
          /Meals/,
        );
        await close(page);
      },
    );
    await run(
      "Global search, workspace preferences, reduced motion and persistent theme",
      async () => {
        await page.keyboard.press("Control+k");
        await page.locator("#space-command-query").fill("Café");
        await page.locator("#space-command-query").press("ArrowDown");
        await page.keyboard.press("Enter");
        await page.locator(".modal-backdrop").waitFor({ state: "detached" });
        assert.equal(
          await page.locator("#ledger-search").inputValue(),
          "2026-10-19",
        );
        await page
          .getByRole("button", { name: "Workspace menu", exact: true })
          .click();
        await page
          .getByRole("menuitem", { name: "Workspace preferences", exact: true })
          .click();
        await page.locator("#space-profile-name").fill("My money studio");
        await choose(page, "Reading comfort", "Compact · more on screen");
        await choose(page, "Motion preference", "Calm · reduced motion");
        await save(page);
        await page.getByLabel("Dark mode", { exact: true }).check();
        await page.reload();
        await page.locator("[data-page=transactions]").waitFor();
        await nav(page, "overview");
        assert.equal(
          await page.locator("body").getAttribute("data-motion"),
          "reduced",
        );
        assert.equal(
          await page.locator("body").getAttribute("data-density"),
          "compact",
        );
        assert.match(
          await page.locator(".space-breadcrumb").innerText(),
          /My money studio/,
        );
        assert.equal(
          await page
            .locator("body")
            .evaluate((node) => node.classList.contains("dark")),
          true,
        );
        await screenshot(page, "overview-dark");
      },
    );
    await run(
      "Profile menu previews an uploaded picture, preserves workspace preferences, and restores after reload",
      async () => {
        const { page: p, context: isolated } = await setup({
          "mw-workspace": { mode: "fresh", profile: { name: "My finance studio" } },
        }, { viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
        try {
          const profileMenu = p.getByRole("button", { name: "Workspace menu", exact: true });
          await profileMenu.click();
          await p.locator(".profile-menu-heading").getByText("My finance studio").waitFor();
          await p.getByRole("menuitem", { name: "Edit profile", exact: true }).click();
          const username = p.getByLabel("Username", { exact: true });
          await username.fill("sample@example.test");
          await p.getByRole("button", { name: "Save profile", exact: true }).click();
          await p.getByRole("alert").filter({ hasText: /leave out @/ }).waitFor();
          await username.fill("Sunny Ledger");
          const photo = await p.evaluate(() => {
            const canvas = document.createElement("canvas");
            canvas.width = 480;
            canvas.height = 640;
            const context = canvas.getContext("2d");
            context.fillStyle = "#2C8C94";
            context.fillRect(0, 0, 480, 640);
            return canvas.toDataURL("image/png").split(",")[1];
          });
          await p.getByLabel("Profile picture", { exact: true }).setInputFiles({
            name: "sample-profile.png", mimeType: "image/png", buffer: Buffer.from(photo, "base64"),
          });
          const preview = p.locator(".profile-editor-preview");
          await preview.getByText("Sunny Ledger", { exact: true }).waitFor();
          await preview.locator("img").waitFor();
          assert.match(await preview.locator("img").getAttribute("src"), /^data:image\/jpeg;base64,/);
          assert.deepEqual((await stored(p, "mw-workspace")).profile, { name: "My finance studio" });
          await save(p);
          await profileMenu.locator("img").waitFor();
          await nav(p, "settings");
          const profile = p.getByRole("region", { name: "Profile", exact: true });
          await profile.getByText("Sunny Ledger", { exact: true }).waitFor();
          await p.reload();
          await profile.locator("img").waitFor();
          await p.getByRole("button", { name: "Workspace preferences", exact: true }).first().click();
          await p.locator("#space-profile-name").fill("Everyday finance");
          await save(p);
          assert.equal((await stored(p, "mw-workspace")).profile.username, "Sunny Ledger");
          await profile.getByRole("button", { name: "Edit profile", exact: true }).click();
          await p.getByRole("button", { name: "Remove photo", exact: true }).click();
          await save(p);
          assert.deepEqual((await stored(p, "mw-workspace")).profile, { name: "Everyday finance", username: "Sunny Ledger" });
          assert.equal(await profileMenu.locator(".profile-avatar").innerText(), "SL");
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Phone drawer highlights the current page and closes with focus restored",
      async () => {
        const { page: p, context: isolated } = await setup({}, {
          viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true,
        });
        try {
          const trigger = p.getByRole("button", { name: "Open navigation", exact: true });
          const drawer = p.locator(".mobile-nav-drawer");
          assert.equal(await p.getByRole("navigation", { name: "Main navigation" }).count(), 0);
          await trigger.press("Enter");
          await drawer.waitFor();
          assert.equal(await p.locator(".mobile-nav-toggle").getAttribute("aria-expanded"), "true");
          assert.equal(await drawer.locator("[aria-current=page]").getAttribute("data-view"), "overview");
          assert.equal(await drawer.locator(".nav-item").count(), views.length);
          assert.equal(await drawer.locator("nav").evaluate((nav) =>
            [...nav.querySelectorAll(".nav-item")].every((item) =>
              item.getBoundingClientRect().width >= nav.clientWidth - 1,
            ),
          ), true);
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
          await p.keyboard.press("Escape");
          await drawer.waitFor({ state: "detached" });
          await p.waitForFunction(() => document.activeElement?.classList.contains("mobile-nav-toggle"));
          await nav(p, "calendar");
          await trigger.click();
          assert.equal(await drawer.locator("[aria-current=page]").getAttribute("data-view"), "calendar");
          await drawer.evaluate((element) => Promise.all(
            element.getAnimations().map((animation) => animation.finished),
          ));
          await p.locator(".mobile-nav-scrim").tap({ position: { x: 314, y: 275 } });
          await drawer.waitFor({ state: "detached" });
          await p.setViewportSize({ width: 1440, height: 900 });
          await p.locator(".mobile-nav-toggle").waitFor({ state: "detached" });
          await p.locator(".desktop-nav-rail [aria-current=page][data-view=calendar]").waitFor();
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "All nine pages work at 390/768 px, themed settings, centered icons and sticky topbar",
      async () => {
        for (const width of [390, 768]) {
          await page.setViewportSize({ width, height: 844 });
          for (const view of views) {
            await nav(page, view);
            assert.equal(
              await page.evaluate(
                () => document.documentElement.scrollWidth > innerWidth + 1,
              ),
              false,
              `${view} overflows ${width}px`,
            );
          }
          await nav(page, "overview");
        }
        await page.setViewportSize({ width: 390, height: 844 });
        await nav(page, "settings");
        const bg = await page
          .locator(".settings-data")
          .evaluate((node) => getComputedStyle(node).backgroundColor);
        assert.notEqual(bg, "rgb(255, 255, 255)");
        assert.equal(
          await page.locator(".space-header #save-backup-button").count(),
          0,
        );
        await nav(page, "overview");
        const centered = await page.locator(".mode-thumb").evaluate((node) => {
          const a = node.getBoundingClientRect(),
            b = node.querySelector(".mode-moon").getBoundingClientRect();
          return (
            Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < 1 &&
            Math.abs(a.y + a.height / 2 - b.y - b.height / 2) < 1
          );
        });
        assert.equal(centered, true);
        await screenshot(page, "mobile");
        await page.evaluate(() => scrollTo(0, 500));
        assert.equal(
          await page
            .locator(".space-header")
            .evaluate((node) => getComputedStyle(node).position),
          "sticky",
        );
        await page.setViewportSize({ width: 1440, height: 1050 });
      },
    );
    let savedSource, savedData;
    await run(
      "Backup download contains existing keys plus subscriptions and restores after confirmed fresh reset",
      async () => {
        await nav(page, "settings");
        const download = page.waitForEvent("download");
        await page.locator("#save-backup-button").click();
        savedSource = fs.readFileSync(await (await download).path(), "utf8");
        savedData = JSON.parse(
          JSON.parse(
            savedSource
              .trim()
              .split("\n")[1]
              .slice("window.MONEYWISE_BACKUP_JSON = ".length, -1),
          ),
        ).data;
        assert.deepEqual(Object.keys(savedData).sort(), keys.slice().sort());
        assert.equal(savedData["mw-workspace"].profile.name, "My money studio");
        await page.locator("#clear-data-button").click();
        await page.locator(".save-modal").click();
        assert.match(await page.getByRole("alert").innerText(), /CLEAR/);
        await page.locator("#clear-confirmation").fill("CLEAR");
        await save(page);
        await page.reload();
        await page.locator("[data-page=overview]").waitFor();
        assert.deepEqual(await stored(page, "mw-tx"), []);
        assert.deepEqual(await stored(page, "mw-cards"), []);
        assert.deepEqual(await stored(page, "mw-subscriptions"), []);
        assert.equal((await stored(page, "mw-workspace")).mode, "fresh");
        await nav(page, "cards");
        assert.equal(await page.locator("[data-space-card]").count(), 0);
        await nav(page, "overview");
        await load(page, savedSource);
        await page.waitForFunction(
          () => JSON.parse(localStorage.getItem("mw-tx")).length > 0,
        );
        assert.deepEqual(await raw(page), pack(savedData));
      },
    );
    await run(
      "Unsafe backup is rejected without execution or storage changes",
      async () => {
        const before = await raw(page);
        await load(page, 'window.MONEYWISE_BACKUP_JSON = alert("bad")');
        await page.waitForFunction(() =>
          document
            .querySelector("#ledger-notice")
            ?.textContent.includes("Could not load backup"),
        );
        assert.deepEqual(await raw(page), before);
      },
    );
    await run(
      "Storage failure leaves the form open and preserves the existing ledger",
      async () => {
        await nav(page, "transactions");
        const before = await raw(page);
        await page
          .getByRole("button", { name: "Add transaction", exact: true })
          .click();
        await page.locator("#amount").fill("12");
        await page.evaluate(() => {
          window.__originalStorageWrite = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key, value) {
            if (key === "mw-tx")
              throw new DOMException(
                "Synthetic quota failure",
                "QuotaExceededError",
              );
            return window.__originalStorageWrite.call(this, key, value);
          };
        });
        await page.locator(".save-modal").click();
        await page.getByRole("alert").waitFor();
        assert.equal(await page.getByRole("dialog").count(), 1);
        assert.deepEqual(await raw(page), before);
        await page.evaluate(() => {
          Storage.prototype.setItem = window.__originalStorageWrite;
          delete window.__originalStorageWrite;
        });
        await close(page);
      },
    );
    await run(
      "Reminders, keyboard menu, replay welcome and user reduced-motion choice",
      async () => {
        await page
          .getByRole("button", { name: "View payment reminders", exact: true })
          .click();
        await page.locator(".space-notification").first().waitFor();
        await close(page);
        await page
          .getByRole("button", { name: "Replay welcome", exact: true })
          .click();
        await page.locator(".react-intro").waitFor();
        await page
          .getByRole("button", { name: "Continue to workspace", exact: true })
          .click();
        await page.locator(".react-intro").waitFor({ state: "detached" });
      },
    );
    await context.close();
    const v1 = fixture();
    delete v1["mw-workspace"];
    delete v1["mw-budgets"];
    delete v1["mw-category-aliases"];
    delete v1["mw-tx-overrides"];
    v1["mw-card-overrides"]["base-0"] = {
      id: "base-0",
      name: "Saved workbook card",
      last4: "6310",
      kind: "cash",
      color: "#41756C",
      status: "Active",
    };
    v1["mw-plan-overrides"]["base-0"] = {
      id: "base-0",
      name: "Saved workbook plan",
      amount: 9000,
      months: 3,
      monthly: 3000,
      total: 9000,
      rate: 0,
      status: "Ongoing",
    };
    const guest = await setup({});
    await run(
      "Public build opens an empty guest ledger and excludes the private workbook",
      async () => {
        const p = guest.page;
        assert.deepEqual(await raw(p), {});
        assert.equal((await p.request.get(`${base}data.json`)).status(), 404);
        assert.equal(
          fs.readdirSync(path.join(root, "assets")).some((file) => /^data-[^/]+\.json$/.test(file)),
          false,
        );
        await nav(p, "cards");
        assert.equal(await p.locator("[data-space-card]").count(), 0);
        await nav(p, "installments");
        assert.equal(await p.locator(".plan-card").count(), 0);
        await nav(p, "settings");
        assert.match(await p.locator(".settings-counts").innerText(), /Transactions\s+0/);
        assert.deepEqual(await raw(p), {});
      },
    );
    const legacy = await setup({}, {}, { url: await startFixturePreview() });
    await run(
      "Private local preview loads workbook records, cards and plans without writing storage",
      async () => {
        assert.deepEqual(await raw(legacy.page), {});
        await nav(legacy.page, "cards");
        assert.equal(await legacy.page.locator("[data-space-card]").count(), snapshot.cardCycles.length);
        await nav(legacy.page, "installments");
        assert.equal(await legacy.page.locator(".plan-card").count(), snapshot.installments.length);
      },
    );
    await run(
      "Workbook payment comparison retains all three modes and configurable card maximum",
      async () => {
        const p = legacy.page;
        await nav(p, "overview");
        await p.locator(".workbook-history>summary").click();
        await p
          .getByRole("button", { name: "Payment trend", exact: true })
          .click();
        await p
          .getByRole("img", {
            name: "Monthly credit card payment comparison",
            exact: true,
          })
          .waitFor();
        await p
          .getByRole("button", { name: "Selected cards", exact: true })
          .click();
        await p.locator(".card-comparison-picker>summary").click();
        await choose(p, "Maximum comparison cards", "6 cards");
        assert.match(
          await p.locator(".card-comparison-picker>summary").innerText(),
          /6\/6/,
        );
        await choose(p, "History range", "6 months");
        await p.locator(".react-history-data summary").click();
        assert.equal(
          await p.locator(".react-history-data tbody tr").count(),
          6,
        );
        await p.getByRole("button", { name: "By card", exact: true }).click();
        assert.ok((await p.locator(".card-payment-row").count()) > 0);
      },
    );
    await run(
      "Imported mixed daily aggregates preserve income, expenses, categories and stable ID on edit",
      async () => {
        const p = legacy.page,
          row = Finance.records(snapshot.records).find(
            (row) => row.income > 0 && row.expense > 0,
          );
        await nav(p, "transactions");
        await choose(
          p,
          "Transaction month",
          new Date(row.date.slice(0, 7) + "-01T12:00:00").toLocaleDateString(
            "en-US",
            { month: "long", year: "numeric" },
          ),
        );
        await p.locator("#ledger-search").fill(row.date);
        await p.getByRole("button", { name: "Search", exact: true }).click();
        await p.getByRole("button", { name: "Details", exact: true }).click();
        await p.getByRole("button", { name: "Edit", exact: true }).click();
        assert.equal(await p.locator("[data-aggregate=true]").count(), 1);
        await p.locator("#note").fill("React imported edit");
        await save(p);
        const edited = (await stored(p, "mw-tx-overrides"))[row.id];
        assert.equal(edited.income, row.income);
        assert.equal(edited.expense, row.expense);
        assert.deepEqual(
          edited.categories,
          Object.fromEntries(
            Object.entries(row.categories)
              .filter(([, value]) => value)
              .map(([name, value]) => [name, Math.abs(value)]),
          ),
        );
        await p.reload();
        await p.locator("[data-page=transactions]").waitFor();
        assert.equal(
          (await stored(p, "mw-tx-overrides"))[row.id].note,
          "React imported edit",
        );
      },
    );
    await legacy.context.close();
    await run(
      "Original v1 backup restores saved records and workbook cards without the private workbook",
      async () => {
        const p = guest.page;
        await load(p, backup(v1, 1));
        await p.locator("#ledger-notice").getByText("Backup restored.", { exact: true }).waitFor();
        assert.equal((await stored(p, "mw-tx")).length, 25);
        assert.equal(
          (await stored(p, "mw-workspace")).mode,
          "workbook",
        );
        assert.equal(
          (await stored(p, "mw-cards"))[0].name,
          "Everyday Violet",
        );
        await p.locator("[data-page=overview]").waitFor();
        await nav(p, "settings");
        assert.match(await p.locator(".settings-counts").innerText(), /Transactions\s+25/);
        await p.getByText(/This workspace references an older workbook/).waitFor();
        await nav(p, "cards");
        await p.getByRole("button", { name: "Edit Saved workbook card", exact: true }).waitFor();
        assert.equal(await p.locator("[data-space-card]").count(), 2);
        await nav(p, "installments");
        await p.getByRole("heading", { name: "Saved workbook plan", exact: true }).waitFor();
        assert.equal(await p.locator(".plan-card").count(), 2);
      },
    );
    await run(
      "Recover plans adds missing older installments without replacing recent entries",
      async () => {
        const data = fixture();
        data["mw-workspace"].removedPlans = ["base-2"];
        data["mw-plans"].push({ ...data["mw-plans"][0], id: "base-0", name: "Current edited plan" });
        const { page: p, context: isolated } = await setup(data, { reducedMotion: "reduce" });
        const plan = { ...data["mw-plans"][0], id: "base-0", name: "Earlier plan edit" };
        const file = {
          name: "installment-recovery.json",
          mimeType: "application/json",
          buffer: Buffer.from(JSON.stringify({
            format: "moneywise-installment-recovery",
            version: 1,
            plans: [plan, { ...plan, id: "base-1", name: "Recovered device" }, { ...plan, id: "base-2", name: "Removed plan" }],
          })),
        };
        try {
          await nav(p, "settings");
          await p.getByRole("button", { name: "Recover plans", exact: true }).waitFor();
          const before = await raw(p);
          const picker = p.locator("#plan-recovery-file");
          await picker.setInputFiles(file);
          await p.locator("#ledger-notice").getByText("Recovered 1 installment plan.", { exact: true }).waitFor();
          const added = await stored(p, "mw-plans");
          assert.deepEqual(added.slice(0, -1), data["mw-plans"]);
          assert.equal(added.at(-1).name, "Recovered device");
          assert.deepEqual({ ...(await raw(p)), "mw-plans": before["mw-plans"] }, before);
          await picker.setInputFiles(file);
          await p.locator("#ledger-notice").getByText("This file has no missing workbook plans to recover.", { exact: true }).waitFor();
          assert.deepEqual(await stored(p, "mw-plans"), added);
          await nav(p, "installments");
          await p.getByRole("heading", { name: "Recovered device", exact: true }).waitFor();
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "System reduced motion and rapid fluid navigation leave exactly one active page",
      async () => {
        const p = guest.page,
          before = await raw(p);
        await p.emulateMedia({ reducedMotion: "reduce" });
        await p.waitForFunction(
          () => document.body.dataset.motion === "reduced",
        );
        for (const view of [
          "cards",
          "calendar",
          "subscriptions",
          "installments",
          "categories",
          "transactions",
          "overview",
        ])
          await nav(p, view);
        assert.deepEqual(await raw(p), before);
        await p.emulateMedia({ reducedMotion: "no-preference" });
        await p.waitForFunction(() => document.body.dataset.motion === "full");
        await p.setViewportSize({ width: 390, height: 844 });
        for (const view of [
          "transactions",
          "calendar",
          "subscriptions",
          "cards",
          "installments",
          "categories",
          "overview",
          "cards",
        ])
          await clickNav(p, view);
        await p.locator("[data-page=cards]").waitFor();
        assert.equal(await p.locator("[data-page]").count(), 1);
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          ),
          false,
        );
      },
    );
    await guest.context.close();
    await run(
      "Rich multi-month charts, reserved-name categories and narrow layouts keep exact ledger amounts",
      async () => {
        const rich = fixture(),
          names = [
            "Home",
            "Food",
            "Travel",
            "Health",
            "Shopping",
            "Other categories",
            "Phone",
            "Gifts",
          ],
          values = [9000, 5000, 3500, 1800, 900, 600, 250, 50];
        rich["mw-tx"] = [];
        rich["mw-category-meta"] = Object.fromEntries(
          names.map((name, i) => [
            name,
            {
              type: "Expense",
              color: [
                "#FFFFFF",
                "#000000",
                "#FFFF00",
                "#8D6BB4",
                "#6E97B5",
                "#AF7A57",
                "#99AB7C",
                "#D3A195",
              ][i],
            },
          ]),
        );
        for (const month of [
          "2026-05",
          "2026-06",
          "2026-07",
          "2026-08",
          "2026-09",
          "2026-10",
        ]) {
          rich["mw-tx"].push({
            id: `${month}-income`,
            date: `${month}-01`,
            income: 45000,
            expense: 0,
            categories: {},
            note: "Income",
          });
          names.forEach((name, i) =>
            rich["mw-tx"].push({
              id: `${month}-${name}`,
              date: `${month}-${String(i + 2).padStart(2, "0")}`,
              income: 0,
              expense: values[i],
              category: name,
              categories: { [name]: values[i] },
              card: "test-card",
              note: name,
            }),
          );
        }
        rich["mw-tx"].push({
          id: "unallocated",
          date: "2026-10-15",
          income: 0,
          expense: 123,
          categories: {},
          note: "Historical daily remainder",
        });
        const isolated = await setup(rich),
          p = isolated.page,
          before = await raw(p);
        assert.equal(
          await p
            .getByRole("slider", { name: "Explore cash flow periods" })
            .getAttribute("max"),
          "5",
        );
        assert.equal(await p.locator(".mosaic-tile").count(), 6);
        const white = p.locator(".mosaic-tile").filter({ hasText: "Home" });
        assert.equal(
          await white.evaluate((node) => getComputedStyle(node).color),
          "rgb(17, 17, 17)",
        );
        assert.equal(
          await p
            .getByRole("button", { name: /Other categories \(remaining\)/ })
            .count(),
          1,
        );
        await p
          .getByRole("button", { name: "Area chart", exact: true })
          .click();
        await p
          .getByRole("button", { name: "Category ring", exact: true })
          .click();
        await p
          .locator(".allocation-select")
          .filter({ hasText: "Other categories" })
          .focus();
        assert.match(
          await p.locator(".category-ring-center").innerText(),
          /600\.00/,
        );
        await p
          .getByRole("button", { name: "Category mosaic", exact: true })
          .click();
        await screenshot(p, "studio-rich-overview");
        await p
          .getByRole("button", { name: "View Home transactions", exact: true })
          .click();
        assert.match(
          await p.locator(".ledger-totals").innerText(),
          /1 matching records/,
        );
        assert.match(
          await p.locator(".ledger-totals").innerText(),
          /9,000\.00/,
        );
        for (const width of [320, 390, 768]) {
          await p.setViewportSize({ width, height: 844 });
          for (const view of views) {
            await nav(p, view);
            assert.equal(
              await p.evaluate(
                () => document.documentElement.scrollWidth > innerWidth + 1,
              ),
              false,
              `Rich ${view} overflows ${width}px`,
            );
            if (view === "subscriptions") {
              assert.equal(
                await p
                  .locator(".subscription-library > .react-segmented")
                  .evaluate((group) => {
                    const bounds = group.getBoundingClientRect();
                    return [...group.querySelectorAll("button")].every(
                      (button) =>
                        button.getBoundingClientRect().right <=
                        bounds.right + 1,
                    );
                  }),
                true,
                `Subscription status filters fit at ${width}px`,
              );
            }
          }
        }
        assert.deepEqual(await raw(p), before);
        await isolated.context.close();
      },
    );
    await run(
      "Empty dark workspace and welcome keep zero values, focus trapping and reduced motion",
      async () => {
        const isolated = await setup({
            "mw-workspace": { mode: "fresh", motion: "reduced" },
            "mw-theme": "dark",
          }),
          p = isolated.page,
          before = await raw(p);
        assert.equal(
          await p.locator(".heatmap-day.heatmap-level-0").count(),
          31,
        );
        assert.match(
          await p.locator(".studio-empty-chart").innerText(),
          /No spending to plot/,
        );
        assert.equal(
          await p.locator("body").getAttribute("data-motion"),
          "reduced",
        );
        await p.getByRole("button", { name: "Welcome", exact: true }).click();
        await p.locator(".welcome-photo").evaluate((img) => img.decode());
        assert.match(await p.locator(".welcome-month").innerText(), /฿0\.00/);
        if (process.env.MW_SCREENSHOT_DIR)
          await p.screenshot({
            path: path.join(
              process.env.MW_SCREENSHOT_DIR,
              "moneywise-studio-welcome-dark.png",
            ),
            animations: "disabled",
          });
        await p
          .getByRole("button", { name: "Continue to workspace", exact: true })
          .focus();
        await p.keyboard.press("Tab");
        assert.equal(
          await p.evaluate(
            () => !!document.activeElement?.closest(".welcome-page"),
          ),
          true,
        );
        await p
          .locator(".welcome-final")
          .getByRole("button", { name: "Add a transaction", exact: true })
          .click();
        await p.locator("#amount").waitFor();
        assert.equal(await p.locator(".welcome-page").count(), 0);
        await close(p);
        assert.deepEqual(await raw(p), before);
        await screenshot(p, "studio-empty-dark");
        await isolated.context.close();
      },
    );
    await run(
      "Calendar card reminders surface prior-month billing without duplicating spending",
      async () => {
        const state = fixture();
        const card = state["mw-cards"][0];
        card.statementDay = 26;
        card.dueDay = 15;
        for (const [date, expense] of [
          ["2026-11-11", 240.1],
          ["2026-11-26", 180.25],
          ["2026-11-27", 600],
        ]) {
          state["mw-tx"].push({
            id: `tx-billing-${date}`,
            date,
            expense,
            income: 0,
            card: card.id,
            categories: {},
          });
        }
        const isolated = await setup(state, { reducedMotion: "reduce" });
        const p = isolated.page;
        try {
          const before = await raw(p);
          await nav(p, "calendar");
          await choose(p, "Calendar month", "December 2026");
          const reminder = p.getByRole("button", {
            name: "Everyday Violet due, ฿420.35 in billing-period charges",
          });
          await reminder.click();
          const drawer = p.getByRole("complementary", { name: "Day details" });
          await drawer.getByRole("heading", { name: /December 15/ }).waitFor();
          assert.match(
            await drawer.locator(".drawer-billing").innerText(),
            /Billing-period charges\s+฿420\.35\s+Oct 27 – Nov 26/,
          );
          assert.match(
            await drawer.locator(".drawer-totals").innerText(),
            /Gross expenses\s+฿0\.00/,
          );
          assert.match(
            await drawer.locator(".drawer-card-totals").innerText(),
            /Recorded this month\s+฿0\.00/,
          );
          await closeDayPanel(p);
          await p.getByRole("button", { name: "Agenda", exact: true }).click();
          await p.getByRole("button", {
            name: /Everyday Violet due.*Billing-period charges.*฿420\.35/,
          }).waitFor();
          assert.deepEqual(await raw(p), before);
        } finally {
          await isolated.context.close();
        }
      },
    );
    await run(
      "A paid card bill keeps its payment account and amount without creating an expense",
      async () => {
        const state = fixture();
        const card = state["mw-cards"][0];
        card.statementDay = 26;
        card.dueDay = 15;
        state["mw-tx"].push({
          id: "tx-fixture-card-bill",
          date: "2026-09-14",
          expense: 198.25,
          income: 0,
          categories: {},
          card: card.id,
        });
        state["mw-workspace"].bankAccounts = [
          { id: "acct-default", name: "Savings", bank: "KBank", lastDigits: "0234", color: "#2C9B72", color2: "#17211F" },
          { id: "acct-bills", name: "Bills account", bank: "SCB", lastDigits: "1432", color: "#8562CB", color2: "#272445" },
        ];
        state["mw-workspace"].defaultAccountId = "acct-default";
        const { page: p, context } = await setup(state, { reducedMotion: "reduce" });
        try {
          const transactions = await stored(p, "mw-tx");
          await nav(p, "calendar");
          const monthTotals = p.getByRole("region", { name: "Calendar month totals" });
          const before = await monthTotals.innerText();
          const reminder = p.getByRole("button", { name: /Everyday Violet due.*฿198\.25/ });
          await reminder.click();
          const drawer = p.getByRole("complementary", { name: "Day details" });
          await drawer.getByRole("button", { name: "Record payment", exact: true }).click();
          const modal = p.getByRole("dialog", { name: "Record card payment" });
          assert.equal(await modal.getByLabel("Amount paid (THB)").inputValue(), "198.25");
          await choose(p, "Paid from", "Bills account · SCB · •••• 1432");
          await modal.getByLabel("Payment date", { exact: true }).fill("2026-10-15");
          await modal.getByLabel("Amount paid (THB)").fill("193.45");
          await modal.getByRole("button", { name: "Record payment", exact: true }).click();
          await modal.waitFor({ state: "detached" });
          const summary = drawer.getByRole("term").filter({ hasText: "Amount paid" });
          await summary.waitFor();
          assert.match(await drawer.locator(".drawer-card-payment").innerText(), /Amount paid\s+฿193\.45[\s\S]*Paid from\s+Bills account/);
          assert.equal(await monthTotals.innerText(), before);
          assert.deepEqual(await stored(p, "mw-tx"), transactions);
          await p.reload();
          await p.getByRole("button", { name: /Everyday Violet paid, ฿193\.45/ }).waitFor();

          await nav(p, "accounts");
          const account = p.getByRole("article", { name: "Bills account" });
          assert.match(await account.locator(".account-tile-metrics").innerText(), /Money out\s+฿193\.45/);
          await account.locator("summary").click();
          await account.getByRole("button", { name: /Everyday Violet.*Oct 15/ }).click();
          const edit = p.getByRole("dialog", { name: "Edit card payment" });
          assert.equal(await edit.getByLabel("Payment date", { exact: true }).inputValue(), "2026-10-15");
          await edit.getByLabel("Amount paid (THB)").fill("195.55");
          await edit.getByRole("button", { name: "Save payment", exact: true }).click();
          await edit.waitFor({ state: "detached" });
          assert.match(await account.locator(".account-tile-metrics").innerText(), /Money out\s+฿195\.55/);
          await account.getByRole("button", { name: /Everyday Violet.*Oct 15/ }).click();
          await edit.getByRole("button", { name: "Remove payment", exact: true }).click();
          await edit.locator(".record-delete-confirm").getByRole("button", {
            name: "Remove payment",
            exact: true,
          }).click();
          await edit.waitFor({ state: "detached" });
          assert.deepEqual(await stored(p, "mw-tx"), transactions);
          await nav(p, "calendar");
          await reminder.waitFor();
        } finally {
          await context.close();
        }
      },
    );
    await run(
      "Inline calendar totals, keyboard navigation, agenda, reload and Back preserve the ledger",
      async () => {
        const isolated = await setup(fixture()),
          p = isolated.page,
          before = await raw(p);
        await p.evaluate(() => document.fonts.ready);
        assert.equal(
          await p.evaluate(() =>
            [...document.fonts].some(
              (face) =>
                face.family.includes("Moneywise Inter") &&
                face.status === "loaded",
            ),
          ),
          true,
        );
        await nav(p, "calendar");
        assert.equal(new URL(p.url()).hash, "#/calendar");
        await p.locator('.planner-day[data-date="2026-10-21"]').focus();
        await p.keyboard.press("ArrowRight");
        await p.waitForFunction(
          () =>
            document.activeElement?.getAttribute("data-date") === "2026-10-22",
        );
        assert.match(
          await p.locator(".planner-selection-label").innerText(),
          /October 22/,
        );
        await p.keyboard.press("Enter");
        const drawer = p.locator(".calendar-inspector");
        await drawer.getByRole("heading", { name: /October 22/ }).waitFor();
        assert.equal(await p.getByRole("dialog").count(), 0);
        await p.waitForFunction(() => {
          const calendar = document
            .querySelector(".planner-main")
            .getBoundingClientRect();
          const panel = document
            .querySelector(".calendar-inspector")
            .getBoundingClientRect();
          return (
            panel.left >= calendar.right &&
            Math.abs(panel.top - calendar.top) < 2
          );
        });
        assert.deepEqual(
          await drawer.locator(".drawer-totals dd").allTextContents(),
          ["฿121.00", "฿0.00", "−฿121.00"],
        );
        assert.match(
          await drawer.locator(".planner-plans").innerText(),
          /Studio laptop/,
        );
        await drawer
          .getByRole("button", { name: "Next day", exact: true })
          .click();
        await drawer.getByRole("heading", { name: /October 23/ }).waitFor();
        assert.equal(
          await drawer.locator(".drawer-totals dd").first().innerText(),
          "฿122.00",
        );
        await drawer
          .getByRole("button", { name: "Previous day", exact: true })
          .click();
        await drawer.getByRole("heading", { name: /October 22/ }).waitFor();
        await drawer
          .getByRole("button", { name: "New subscription", exact: true })
          .focus();
        await p.keyboard.press("Tab");
        assert.equal(
          await p.evaluate(
            () => !!document.activeElement?.closest(".calendar-inspector"),
          ),
          false,
        );
        await screenshot(p, "calendar-inline-details");
        await drawer.getByRole("button", { name: "Close day details" }).focus();
        await p.keyboard.press("Escape");
        await drawer.waitFor({ state: "detached" });
        await p.waitForFunction(
          () =>
            document.activeElement?.getAttribute("data-date") === "2026-10-22",
        );
        const grid = p.getByRole("grid", { name: "October 2026" });
        await p.getByRole("button", { name: "Agenda", exact: true }).click();
        await p.locator(".planner-agenda-day").first().waitFor();
        assert.equal(await grid.count(), 0);
        await p.locator(".planner-agenda .planner-event-row").first().click();
        await drawer.getByRole("heading", { name: /October 1,/ }).waitFor();
        assert.equal(
          await drawer.locator(".drawer-totals dd").nth(1).innerText(),
          "฿30,000.00",
        );
        await closeDayPanel(p);
        await p.getByRole("button", { name: "Month", exact: true }).click();
        await grid.waitFor();
        await screenshot(p, "workbench-calendar");
        await p.goBack();
        await p.locator("[data-page=overview]").waitFor();
        await p.goForward();
        await p.locator("[data-page=calendar]").waitFor();
        await p.reload();
        await p.locator("[data-page=calendar]").waitFor();
        assert.deepEqual(await raw(p), before);
        await p.setViewportSize({ width: 320, height: 680 });
        await screenshot(p, "workbench-calendar-mobile");
        await p.locator('.planner-day[data-date="2026-10-21"]').click();
        const footer = drawer.locator(".calendar-drawer-actions");
        await footer
          .getByRole("button", { name: "New subscription", exact: true })
          .waitFor();
        await p.waitForFunction(() => {
          const bounds = document
            .querySelector(".calendar-inspector")
            ?.getBoundingClientRect();
          return (
            bounds &&
            bounds.left >= 0 &&
            bounds.right <= innerWidth &&
            bounds.top >=
              document.querySelector(".planner-main").getBoundingClientRect()
                .bottom &&
            document.documentElement.scrollWidth === innerWidth
          );
        });
        const footerButtons = await footer.getByRole("button").all();
        const [expense, subscription] = await Promise.all(
          footerButtons.map((button) => button.boundingBox()),
        );
        assert.ok(expense.x + expense.width <= subscription.x);
        await screenshot(p, "calendar-inline-details-mobile");
        await closeDayPanel(p);
        assert.deepEqual(await raw(p), before);
        await isolated.context.close();
      },
    );
    await run(
      "Subscriptions schedule, record, link, skip, restore and pause without duplicate spending",
      async () => {
        const isolated = await setup(fixture()),
          p = isolated.page,
          before = await raw(p);
        await nav(p, "subscriptions");
        assert.match(
          await p.locator(".subscription-empty").innerText(),
          /No subscriptions yet/,
        );
        async function addSubscription(name, amount, date) {
          await p
            .getByRole("button", { name: "Add subscription", exact: true })
            .click();
          await p.locator("#subscription-name").fill(name);
          await p.locator("#subscription-amount").fill(amount);
          await p.locator("#subscription-date").fill(date);
          await save(p);
        }
        await addSubscription("Studio Music", "179.50", "2026-10-21");
        await addSubscription("Home Internet", "99.00", "2026-10-22");
        assert.equal((await raw(p))["mw-tx"], before["mw-tx"]);
        assert.match(
          await p.locator(".recurring-summary").innerText(),
          /278\.50/,
        );
        assert.equal(await p.locator(".horizon-day.has-renewal").count(), 2);
        await screenshot(p, "workbench-subscriptions");
        const studio = p
          .locator(".subscription-row")
          .filter({ hasText: "Studio Music" });
        const internet = p
          .locator(".subscription-row")
          .filter({ hasText: "Home Internet" });
        await studio.locator(".subscription-next").click();
        await p
          .getByRole("button", { name: "Record charge", exact: true })
          .click();
        assert.equal(await p.locator("#amount").inputValue(), "179.5");
        await p.locator("#date").fill("2026-10-20");
        await p.locator("#amount").fill("179.75");
        await save(p);
        const recorded = (await stored(p, "mw-tx")).at(-1);
        assert.equal(recorded.expense, 179.75);
        assert.equal(recorded.date, "2026-10-20");
        assert.equal(recorded.renewal.scheduledFor, "2026-10-21");
        await internet.locator(".subscription-next").click();
        await p.locator(".renewal-link-picker summary").click();
        await p
          .getByRole("combobox", { name: "Existing expense", exact: true })
          .click();
        await p
          .getByRole("option", { name: /Oct 22.*Everyday meal 22/ })
          .click();
        await p
          .getByRole("button", { name: "Link expense", exact: true })
          .click();
        assert.match(
          await p.getByRole("dialog").innerText(),
          /Recorded charge/,
        );
        const linked = await stored(p, "mw-tx");
        assert.equal(linked.length, 26);
        assert.equal(
          linked.find((row) => row.id === "tx-sample-21").expense,
          121,
        );
        assert.equal(
          linked.find((row) => row.id === "tx-sample-21").renewal.scheduledFor,
          "2026-10-22",
        );
        await close(p);
        await studio.locator(".subscription-next").click();
        await p
          .getByRole("button", { name: "Skip this date", exact: true })
          .click();
        await p.locator(".modal-backdrop").waitFor({ state: "detached" });
        assert.deepEqual(
          (await stored(p, "mw-subscriptions")).find(
            (sub) => sub.name === "Studio Music",
          ).skippedDates,
          ["2026-11-21"],
        );
        await p
          .getByRole("button", { name: "Open renewal calendar", exact: true })
          .click();
        await p.locator("[data-page=calendar]").waitFor();
        await choose(p, "Calendar month", "November 2026");
        await p.locator('.planner-day[data-date="2026-11-21"]').click();
        await p
          .locator('.calendar-inspector [data-event-kind="renewal"]')
          .getByText("Skipped renewal")
          .click();
        await p
          .getByRole("heading", { name: "Edit subscription", exact: true })
          .waitFor();
        assert.equal(
          await p.locator("#subscription-name").inputValue(),
          "Studio Music",
        );
        await close(p);
        await p
          .locator(".calendar-inspector")
          .getByRole("button", { name: "Review charge", exact: true })
          .click();
        await p
          .getByRole("button", { name: "Restore renewal", exact: true })
          .click();
        await p.locator(".modal-backdrop").waitFor({ state: "detached" });
        assert.deepEqual(
          (await stored(p, "mw-subscriptions")).find(
            (sub) => sub.name === "Studio Music",
          ).skippedDates,
          [],
        );
        assert.deepEqual(await stored(p, "mw-tx"), linked);
        await nav(p, "subscriptions");
        await p
          .getByRole("button", { name: "Edit Studio Music", exact: true })
          .click();
        await p
          .getByRole("switch", { name: "Active", exact: true })
          .press("Space");
        await save(p);
        await p
          .getByRole("group", { name: "Subscription status filter" })
          .getByRole("button", { name: "Paused", exact: true })
          .click();
        assert.equal(await p.locator(".subscription-row").count(), 1);
        assert.equal(await studio.locator(".subscription-next").count(), 0);
        assert.deepEqual(await stored(p, "mw-tx"), linked);
        await isolated.context.close();
      },
    );
    await run(
      "Ambient motion, theme reveal and tablet wallet controls stay interactive",
      async () => {
        const isolated = await setup(fixture()),
          p = isolated.page,
          before = await raw(p);
        await p.mouse.move(120, 300);
        await p.waitForFunction(() => {
          const scene = document.querySelector(".atmosphere-drift");
          return (
            scene &&
            new DOMMatrixReadOnly(getComputedStyle(scene).transform).m41 < -5
          );
        });
        assert.equal(
          await p
            .locator(".workspace-atmosphere")
            .evaluate((node) => getComputedStyle(node).pointerEvents),
          "none",
        );
        await p.evaluate(() => {
          const root = document.documentElement;
          const animate = root.animate.bind(root);
          root.animate = (frames, options) => {
            if (options?.pseudoElement === "::view-transition-new(root)") {
              root.dataset.testThemeReveal = getComputedStyle(
                document.querySelector("#app"),
              ).viewTransitionName;
            }
            return animate(frames, options);
          };
        });
        const theme = p.getByRole("switch", { name: "Dark mode" });
        await theme.click();
        await p.waitForFunction(() => document.body.classList.contains("dark"));
        if (
          await p.evaluate(
            () => typeof document.startViewTransition === "function",
          )
        ) {
          await p.waitForFunction(
            () => document.documentElement.dataset.testThemeReveal === "none",
          );
        }
        await p.waitForFunction(
          () => !document.documentElement.classList.contains("theme-revealing"),
        );
        assert.deepEqual(await raw(p), { ...before, "mw-theme": '"dark"' });
        await screenshot(p, "fluid-atmosphere-dark");
        await p.emulateMedia({ reducedMotion: "reduce" });
        await p.waitForFunction(
          () => document.body.dataset.motion === "reduced",
        );
        assert.equal(
          await p
            .locator(".atmosphere-violet")
            .evaluate((node) => getComputedStyle(node).animationName),
          "none",
        );
        await p.evaluate(
          () => delete document.documentElement.dataset.testThemeReveal,
        );
        await theme.uncheck();
        assert.equal(
          await p.locator("html").getAttribute("data-test-theme-reveal"),
          null,
        );
        assert.deepEqual(await raw(p), before);
        await p.setViewportSize({ width: 768, height: 900 });
        await nav(p, "cards");
        const list = p.locator(".wallet-activity-rows").first();
        assert.equal(await list.getByRole("button").count(), 3);
        assert.equal(
          await list.evaluate((node) => {
            const last = node.lastElementChild.getBoundingClientRect();
            const link = node.nextElementSibling.getBoundingClientRect();
            return (
              node.scrollHeight <= node.clientHeight + 1 &&
              last.bottom <= link.top
            );
          }),
          true,
        );
        await screenshot(p, "fluid-wallet-tablet");
        await isolated.context.close();
      },
    );
    await run(
      "Themed date and month pickers, steppers, and search work at phone and desktop widths",
      async () => {
        const isolated = await setup({ ...fixture(), "mw-theme": "dark" }),
          p = isolated.page,
          before = await raw(p);
        await p.setViewportSize({ width: 320, height: 700 });
        await nav(p, "transactions");
        const search = p.getByRole("searchbox", { name: "Search entries" });
        await search.fill("Lunch");
        await p.getByRole("button", { name: "Clear search entries" }).click();
        assert.equal(await search.inputValue(), "");
        assert.equal(
          await search.evaluate(
            (node) =>
              document.activeElement === node &&
              getComputedStyle(node).appearance === "none",
          ),
          true,
        );
        await p
          .getByRole("button", { name: "Add transaction", exact: true })
          .click();
        await p.locator("#date").fill("2026-10-31");
        assert.ok((await p.locator("#date").boundingBox()).width > 140);
        const picker = p.locator(".date-picker-popover");
        const trigger = p.getByRole("button", {
          name: "Choose date",
          exact: true,
        });
        await trigger.click();
        await picker.getByRole("grid", { name: "October 2026" }).waitFor();
        assert.equal(
          await picker.evaluate((node) => {
            const border = node.getBoundingClientRect();
            const style = getComputedStyle(node);
            return (
              border.left >= 0 &&
              border.right <= innerWidth &&
              style.backgroundColor ===
                getComputedStyle(document.querySelector(".react-modal"))
                  .backgroundColor
            );
          }),
          true,
        );
        await p.keyboard.press("ArrowRight");
        await picker.getByRole("grid", { name: "November 2026" }).waitFor();
        await picker.locator('.date-picker-cell[tabindex="0"]:focus').waitFor();
        await screenshot(p, "appearance-date-picker-phone");
        await p.keyboard.press("Enter");
        await picker.waitFor({ state: "detached" });
        assert.equal(await p.locator("#date").inputValue(), "2026-11-01");
        await trigger.click();
        await p.keyboard.press("Escape");
        await picker.waitFor({ state: "detached" });
        await p.locator(".react-modal").waitFor();
        await close(p);
        await p.setViewportSize({ width: 1280, height: 900 });
        await nav(p, "installments");
        await p
          .locator(".plan-card")
          .getByRole("button", { name: "Edit", exact: true })
          .click();
        await p
          .getByRole("button", {
            name: "Choose first payment month",
            exact: true,
          })
          .click();
        await picker
          .getByRole("button", { name: "Next year", exact: true })
          .click();
        await screenshot(p, "appearance-month-picker-dark");
        await picker
          .getByRole("button", { name: "February 2027", exact: true })
          .click();
        assert.equal(await p.locator("#plan-start").inputValue(), "2027-02");
        const paid = p.locator("#plan-paid");
        await paid.fill("11");
        await p.getByRole("button", { name: "Increase payments made" }).click();
        assert.equal(await paid.inputValue(), "12");
        assert.equal(
          await p
            .getByRole("button", { name: "Increase payments made" })
            .isDisabled(),
          true,
        );
        await p.getByRole("button", { name: "Decrease payments made" }).click();
        assert.equal(await paid.inputValue(), "11");
        await close(p);
        assert.deepEqual(await raw(p), before);
        await isolated.context.close();
      },
    );
    await run(
      "Installment glyph and cover framing match the preview and persist independently",
      async () => {
        const data = fixture();
        data["mw-plans"].push({
          ...data["mw-plans"][0],
          id: "plan-other",
          name: "Weekend cabin",
          emoji: "🧳",
        });
        const isolated = await setup(data),
          p = isolated.page,
          before = await raw(p);
        await nav(p, "installments");
        const laptop = p
          .locator(".plan-card")
          .filter({ hasText: "Studio laptop" });
        const other = p
          .locator(".plan-card")
          .filter({ hasText: "Weekend cabin" });
        await other.locator("[data-plan-glyph=suitcase]").waitFor();
        await laptop.getByRole("button", { name: "Edit", exact: true }).click();
        await p.getByText("Choose a glyph", { exact: true }).click();
        await p.getByRole("button", { name: "Laptop", exact: true }).click();
        const file = p.locator("#plan-cover-file");
        await file.setInputFiles({
          name: "unsupported.svg",
          mimeType: "image/svg+xml",
          buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"),
        });
        await p
          .getByText("Choose a JPEG, PNG, or WebP photo.", { exact: true })
          .waitFor();
        const photo = await p.evaluate(() => {
          const canvas = document.createElement("canvas");
          canvas.width = 1000;
          canvas.height = 520;
          const context = canvas.getContext("2d");
          const gradient = context.createLinearGradient(0, 0, 1000, 520);
          gradient.addColorStop(0, "#201545");
          gradient.addColorStop(1, "#26a995");
          context.fillStyle = gradient;
          context.fillRect(0, 0, 1000, 520);
          return canvas.toDataURL("image/png").split(",")[1];
        });
        await file.setInputFiles({
          name: "cover.png",
          mimeType: "image/png",
          buffer: Buffer.from(photo, "base64"),
        });
        const preview = p.locator(".plan-art-preview img");
        await preview.waitFor();
        assert.equal(
          await preview.evaluate(async (node) => {
            await node.decode();
            return node.naturalWidth;
          }),
          768,
        );
        await p.locator("#plan-cover-zoom").fill("2");
        const viewport = p.locator(".plan-cover-viewport");
        await viewport.scrollIntoViewIfNeeded();
        const bounds = await viewport.boundingBox();
        await p.mouse.move(
          bounds.x + bounds.width * 0.4,
          bounds.y + bounds.height * 0.4,
        );
        await p.mouse.down();
        await p.mouse.move(
          bounds.x + bounds.width * 0.6,
          bounds.y + bounds.height * 0.57,
          { steps: 5 },
        );
        await p.mouse.up();
        await viewport.press("ArrowDown");
        const framing = (node) => {
          const style = getComputedStyle(node);
          return {
            position: style.objectPosition,
            zoom: new DOMMatrixReadOnly(style.transform).m11,
          };
        };
        const previewFrame = await preview.evaluate(framing);
        assert.equal(previewFrame.zoom, 2);
        assert.notEqual(previewFrame.position, "50% 50%");
        assert.deepEqual(await raw(p), before);
        await save(p);
        const updated = (await stored(p, "mw-plans")).find(
          (plan) => plan.id === "plan-test",
        );
        assert.equal(updated.glyph, "laptop");
        assert.equal(updated.coverFrame.zoom, 2);
        assert.ok(updated.coverFrame.x < 0.5 && updated.coverFrame.y < 0.5);
        assert.match(updated.coverPhoto, /^data:image\/jpeg;base64,/);
        assert.ok(updated.coverPhoto.length <= 140000);
        assert.equal((await raw(p))["mw-tx"], before["mw-tx"]);
        await p.reload();
        await laptop.locator(".plan-cover-image").waitFor();
        assert.equal(
          await laptop.locator("[data-plan-glyph=laptop]").count(),
          1,
        );
        assert.deepEqual(
          await laptop.locator(".plan-cover-image").evaluate(framing),
          previewFrame,
        );
        assert.equal(await other.locator(".plan-cover-image").count(), 0);
        assert.equal(
          await other.locator("[data-plan-glyph=suitcase]").count(),
          1,
        );
        await screenshot(p, "appearance-plan-cover");
        await laptop.getByRole("button", { name: "Edit", exact: true }).click();
        await p
          .getByRole("button", { name: "Remove photo", exact: true })
          .click();
        await save(p);
        assert.equal(await laptop.locator(".plan-cover-image").count(), 0);
        assert.equal(
          await laptop.locator("[data-plan-glyph=laptop]").count(),
          1,
        );
        assert.equal(
          (await stored(p, "mw-plans")).find((plan) => plan.id === "plan-test")
            .coverPhoto,
          undefined,
        );
        assert.equal(
          (await stored(p, "mw-plans")).find((plan) => plan.id === "plan-test")
            .coverFrame,
          undefined,
        );
        await isolated.context.close();
      },
    );
    await run(
      "Touch can tap the wallet card to open and close its back",
      async () => {
        const isolated = await setup(fixture(), {
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
          reducedMotion: "reduce",
        });
        const p = isolated.page,
          before = await raw(p);
        await p.goto(`${base}#/cards`);
        const stage = p.locator(
          "[data-space-card=test-card] .wallet-card-stage",
        );
        await stage.tap();
        await stage.getByRole("button", { name: "View activity" }).waitFor();
        await stage.tap({ position: { x: 115, y: 75 } });
        await p.waitForFunction(
          () => document.querySelector(".react-card-face")?.inert === false,
        );
        assert.deepEqual(await raw(p), before);
        await isolated.context.close();
      },
    );
    await run(
      "Website icons stay local after lookup and carry through Calendar, the timeline, and search",
      async () => {
        const isolated = await setup(fixture()),
          p = isolated.page,
          before = await raw(p);
        const redIcon = await p.evaluate(() => {
          const canvas = document.createElement("canvas");
          canvas.width = 48;
          canvas.height = 32;
          const context = canvas.getContext("2d");
          context.fillStyle = "#ff0000";
          context.fillRect(0, 0, 48, 32);
          context.fillStyle = "#ffffff";
          context.beginPath();
          context.moveTo(18, 8);
          context.lineTo(34, 16);
          context.lineTo(18, 24);
          context.fill();
          return canvas.toDataURL().split(",")[1];
        });
        const requests = [];
        await p.route("https://icon.horse/icon/*", async (route) => {
          const url = route.request().url();
          requests.push(url);
          const headers = { "access-control-allow-origin": "*" };
          if (url === "https://icon.horse/icon/youtube.com") {
            await route.fulfill({
              status: 200,
              contentType: "image/png",
              headers,
              body: Buffer.from(redIcon, "base64"),
            });
          } else {
            await route.fulfill({ status: 404, headers, body: "Missing" });
          }
        });
        await nav(p, "installments");
        await p
          .locator(".plan-card")
          .getByRole("button", { name: "Edit", exact: true })
          .click();
        await p
          .locator("#plan-site")
          .fill("https://youtube.com/watch?v=keep-local");
        await p
          .locator(".plan-art-preview [data-icon-host='youtube.com']")
          .waitFor();
        await save(p);
        const plans = await stored(p, "mw-plans");
        assert.equal(plans[0].siteIcon.host, "youtube.com");
        assert.match(plans[0].siteIcon.image, /^data:image\/png;base64,/);

        await nav(p, "subscriptions");
        await p
          .getByRole("button", { name: "Add subscription", exact: true })
          .click();
        await p.locator("#subscription-name").fill("Video membership");
        await p.locator("#subscription-amount").fill("129");
        await p.locator("#subscription-site").fill("youtube.com");
        await p
          .locator(".site-icon-swatch [data-icon-host='youtube.com']")
          .waitFor();
        await save(p);
        await p
          .locator(".subscription-monogram [data-icon-host='youtube.com']")
          .waitFor();
        await nav(p, "calendar");
        const date = p.locator('.planner-day[data-date="2026-10-21"]');
        await p
          .locator(".planner-cell")
          .filter({ has: date })
          .locator("[data-icon-host='youtube.com']")
          .waitFor();
        await date.click();
        const drawer = p.locator(".calendar-inspector");
        await drawer
          .locator(".planner-plans [data-icon-host='youtube.com']")
          .waitFor();
        await drawer
          .getByRole("button", { name: "Renewals · 1", exact: true })
          .click();
        await drawer
          .locator(".planner-event-icon [data-icon-host='youtube.com']")
          .waitFor();
        await closeDayPanel(p);
        await nav(p, "overview");
        const timelineIcon = p
          .getByRole("region", { name: "Next 30 days", exact: true })
          .getByRole("button", { name: /Video membership/ })
          .locator("[data-icon-host='youtube.com']");
        await timelineIcon.waitFor();
        await p.reload();
        await timelineIcon.waitFor();
        await p.keyboard.press("Control+k");
        await p.locator("#space-command-query").fill("youtube.com");
        assert.equal(
          await p
            .locator(".space-command-result [data-icon-host='youtube.com']")
            .count(),
          2,
        );
        await close(p);
        assert.deepEqual(requests, [
          "https://icon.horse/icon/youtube.com",
          "https://icon.horse/icon/youtube.com",
        ]);
        await nav(p, "subscriptions");
        await p
          .getByRole("button", { name: "Edit Video membership", exact: true })
          .click();
        await p.locator("#subscription-site").fill("missing.example.org");
        await p
          .getByText("Icon unavailable. Your fallback stays visible.", {
            exact: true,
          })
          .waitFor();
        await save(p);
        assert.equal(
          await p.locator(".subscription-monogram").innerText(),
          "VI",
        );
        assert.deepEqual((await stored(p, "mw-subscriptions"))[0].siteIcon, {
          host: "missing.example.org",
        });
        assert.equal((await raw(p))["mw-tx"], before["mw-tx"]);
        await isolated.context.close();
      },
    );
    await run(
      "Spending pace uses matched days and drills through without writing data at 320 px",
      async () => {
        const data = fixture();
        data["mw-theme"] = "dark";
        data["mw-tx"].push({
          ...data["mw-tx"][0],
          id: "prior-meal",
          date: "2026-09-01",
          expense: 40.25,
          categories: { Food: 40.25 },
        });
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 320, height: 780 },
          reducedMotion: "reduce",
        });
        try {
          const before = await raw(p);
          await p
            .getByRole("button", { name: "Spending pace", exact: true })
            .click();
          const slider = p.getByRole("slider", {
            name: "Explore spending pace by day",
          });
          assert.equal(await slider.inputValue(), "21");
          assert.match(
            await slider.getAttribute("aria-valuetext"),
            /Oct 21: ฿2,310\.00; Sep 21: ฿40\.25/,
          );
          await slider.press("Home");
          assert.equal(
            await p.locator(".pace-difference").innerText(),
            "฿59.75 higher",
          );
          const chart = p.locator(".pace-canvas");
          const bounds = await chart.boundingBox();
          await chart.click({
            position: { x: bounds.width - 4, y: bounds.height / 2 },
          });
          await p.mouse.move(8, 140);
          assert.equal(await slider.inputValue(), "24");
          await slider.press("Home");
          await p
            .getByRole("button", { name: "View day", exact: true })
            .click();
          assert.match(
            await p.getByRole("dialog").innerText(),
            /Everyday meal 1/,
          );
          await close(p);
          await p
            .getByRole("button", { name: "Previous month", exact: true })
            .click();
          assert.match(
            await p.locator(".pace-readout").innerText(),
            /August 2026\s+No entries/,
          );
          assert.equal(await p.locator(".pace-line.previous").count(), 0);
          assert.equal(
            await p.evaluate(() => document.documentElement.scrollWidth),
            320,
          );
          assert.deepEqual(await raw(p), before);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Command palette keeps keyboard focus, opens quick actions, and jumps to a wallet card from a cold route",
      async () => {
        const data = fixture();
        data["mw-cards"].push({
          ...data["mw-cards"][0],
          id: "lunch-cash",
          name: "Lunch cash card",
          kind: "cash",
          last4: "9026",
        });
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 390, height: 720 },
        });
        try {
          const before = await raw(p);
          const trigger = p.getByRole("button", {
            name: "Search your finances",
            exact: true,
          });
          await trigger.click();
          const query = p.getByRole("combobox", {
            name: "Search all your finances",
          });
          await p.waitForFunction(
            () => document.activeElement?.id === "space-command-query",
          );
          await query.press("ArrowDown");
          assert.equal(
            await p
              .getByRole("option", { name: "Add expense" })
              .getAttribute("aria-selected"),
            "true",
          );
          await query.press("ArrowDown");
          assert.equal(
            await p
              .getByRole("option", { name: "Add income" })
              .getAttribute("aria-selected"),
            "true",
          );
          assert.equal(
            await query.evaluate((node) => node === document.activeElement),
            true,
          );
          await query.press("Enter");
          await p
            .getByRole("heading", { name: "Add income", exact: true })
            .waitFor();
          await close(p);
          await p.waitForFunction(
            () =>
              document.activeElement?.getAttribute("aria-label") ===
              "Search your finances",
          );
          await p.keyboard.press("Control+k");
          await query.fill("not a record 12345");
          assert.match(
            await p.locator(".command-empty").innerText(),
            /No matches/,
          );
          await p.getByRole("button", { name: "Clear search query" }).click();
          assert.equal(await query.inputValue(), "");
          await query.fill("lunch 9026");
          await p.getByRole("option", { name: /Lunch cash card/ }).waitFor();
          await query.press("Enter");
          await p.locator("[data-page=cards]").waitFor();
          await p.locator(".modal-backdrop").waitFor({ state: "detached" });
          await p.waitForFunction(() => {
            const target = document.getElementById("wallet-lunch-cash");
            const bounds = target?.getBoundingClientRect();
            return (
              bounds &&
              scrollY > 100 &&
              bounds.top > 100 &&
              bounds.bottom <= innerHeight
            );
          });
          assert.deepEqual(await raw(p), before);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "All four record types delete through editors while transaction history stays intact",
      async () => {
        const data = fixture();
        data["mw-workspace"].pinnedPlans = ["plan-test"];
        data["mw-subscriptions"] = [
          {
            id: "sub-shared",
            name: "Studio subscription",
            amount: 100,
            cadence: "monthly",
            startDate: "2026-10-21",
            status: "active",
            card: "test-card",
            category: "Food",
          },
        ];
        data["mw-tx"][20].renewal = {
          subscriptionId: "sub-shared",
          scheduledFor: "2026-10-21",
        };
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 390, height: 760 },
        });
        try {
          for (const [view, edit, label] of [
            ["installments", "Edit", "Delete installment plan"],
            [
              "subscriptions",
              "Edit Studio subscription",
              "Delete subscription",
            ],
            ["categories", "Edit Food", "Delete category"],
            ["cards", "Edit Everyday Violet", "Delete card"],
          ]) {
            await nav(p, view);
            await p.getByRole("button", { name: edit, exact: true }).click();
            const remove = p.getByRole("button", { name: label, exact: true });
            await remove.click();
            await p
              .getByRole("button", { name: "Keep record", exact: true })
              .click();
            await remove.click();
            await remove.click();
            await p.locator(".modal-backdrop").waitFor({ state: "detached" });
          }
          assert.deepEqual(await stored(p, "mw-plans"), []);
          assert.deepEqual(await stored(p, "mw-cards"), []);
          assert.deepEqual(await stored(p, "mw-subscriptions"), []);
          assert.deepEqual((await stored(p, "mw-workspace")).pinnedPlans, []);
          const expected = structuredClone(data["mw-tx"]);
          delete expected[20].renewal;
          assert.deepEqual(await stored(p, "mw-tx"), expected);
          await p.reload();
          await p.locator("[data-page=cards]").waitFor();
          assert.equal(await p.locator(".react-wallet").count(), 0);
          await nav(p, "categories");
          assert.equal(
            await p
              .getByRole("button", { name: "Edit Food", exact: true })
              .count(),
            0,
          );
          await nav(p, "transactions");
          await choose(p, "Filter payment", "Everyday Violet");
          assert.match(
            await p.locator(".ledger-totals").innerText(),
            /2,676\.00/,
          );
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Statement simulator uses saved card days, the cutoff and optional posting date",
      async () => {
        const { page: p, context: isolated } = await setup(fixture());
        try {
          await nav(p, "cards");
          await p
            .getByRole("button", { name: "Edit Everyday Violet", exact: true })
            .click();
          await p.locator("#statement-day").fill("1");
          await p.locator("#due").fill("5");
          await choose(p, "Card finish", "Contour lines");
          assert.equal(
            await p
              .locator('#card-preview .wallet-material[data-finish="contour"]')
              .count(),
            1,
          );
          await save(p);
          await p.reload();
          await p.locator("[data-page=cards]").waitFor();
          const card = p.locator(".react-wallet");
          assert.equal((await card.boundingBox()).width <= 352, true);
          const before = await raw(p);
          await p
            .getByRole("button", { name: "Simulate purchase", exact: true })
            .click();
          assert.equal(
            await p.locator("#simulate-closing-day").inputValue(),
            "1",
          );
          assert.equal(await p.locator("#simulate-due-day").inputValue(), "5");
          const result = p.locator(".statement-result");
          await p.locator("#statement-purchase").fill("2026-10-01");
          assert.equal(
            await result.locator("time").getAttribute("datetime"),
            "2026-10-05",
          );
          assert.match(await result.innerText(), /Within cutoff/);
          await p.locator("#statement-posted").fill("2026-10-02");
          assert.equal(
            await result.locator("time").getAttribute("datetime"),
            "2026-11-05",
          );
          assert.match(await result.innerText(), /After cutoff/);
          await screenshot(p, "statement-simulator");
          assert.deepEqual(await raw(p), before);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Subscription options drive forecasts and Calendar links open the correct editor",
      async () => {
        const { page: p, context: isolated } = await setup(fixture());
        try {
          await nav(p, "settings");
          await p.locator("#default-reminder-days").fill("7");
          await p
            .getByRole("button", { name: "Save reminder", exact: true })
            .click();
          await nav(p, "subscriptions");
          await p
            .getByRole("button", { name: "Add subscription", exact: true })
            .click();
          await p.locator("#subscription-name").fill("Shared Studio");
          await p.locator("#subscription-amount").fill("1200");
          await p
            .getByRole("switch", { name: "Free trial", exact: true })
            .press("Space");
          await p.locator("#subscription-date").fill("2026-10-25");
          await p
            .getByRole("switch", { name: "Split with others", exact: true })
            .press("Space");
          await p.locator("#subscription-split").fill("3");
          await p
            .getByRole("switch", { name: "Has an end", exact: true })
            .press("Space");
          await p.locator("#subscription-end").fill("2026-11-01");
          await p
            .getByRole("switch", { name: "Notes", exact: true })
            .press("Space");
          await p.locator("#subscription-note").fill("Shared household bill");
          assert.match(
            await p
              .getByRole("combobox", { name: "Reminder timing" })
              .innerText(),
            /7 days before/,
          );
          await save(p);
          const subscription = (await stored(p, "mw-subscriptions"))[0];
          assert.deepEqual(
            [
              subscription.trial,
              subscription.splitCount,
              subscription.endDate,
              subscription.note,
            ],
            [true, 3, "2026-11-01", "Shared household bill"],
          );
          assert.equal(
            await p.locator(".subscription-next time").getAttribute("datetime"),
            "2026-10-25",
          );
          assert.match(
            await p.locator(".subscription-cost").innerText(),
            /400\.00/,
          );
          await p
            .getByRole("button", {
              name: "View payment reminders",
              exact: true,
            })
            .click();
          assert.match(
            await p.getByRole("dialog").innerText(),
            /Shared Studio/,
          );
          await close(p);
          await nav(p, "calendar");
          await p
            .getByRole("button", {
              name: "Edit Shared Studio subscription",
              exact: true,
            })
            .click();
          assert.equal(
            await p.locator("#subscription-name").inputValue(),
            "Shared Studio",
          );
          await p
            .getByRole("switch", {
              name: "Remind me about this item",
              exact: true,
            })
            .press("Space");
          await save(p);
          await p.getByRole("button", { name: "Agenda", exact: true }).click();
          await p
            .locator('.planner-agenda [data-event-kind="renewal"]')
            .filter({ hasText: "Shared Studio" })
            .click();
          assert.equal(
            await p.locator("#subscription-split").inputValue(),
            "3",
          );
          await close(p);
          await choose(p, "Calendar month", "November 2026");
          assert.equal(
            await p
              .locator('.planner-agenda [data-event-kind="renewal"]')
              .count(),
            0,
          );
          assert.equal(
            (await stored(p, "mw-subscriptions"))[0].reminderDays,
            null,
          );
          assert.deepEqual(await stored(p, "mw-tx"), fixture()["mw-tx"]);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Category Compare shows exact month changes and opens the matching ledger month",
      async () => {
        const data = fixture();
        data["mw-tx"].push(
          {
            id: "previous-food",
            date: "2026-09-02",
            expense: 4000.5,
            income: 0,
            categories: { Food: 4000.5 },
            category: "Food",
            note: "September food",
          },
          {
            id: "previous-gift",
            date: "2026-09-05",
            expense: 51.25,
            income: 0,
            categories: { Gifts: 51.25 },
            category: "Gifts",
            note: "September gift",
          },
        );
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 320, height: 875 },
        });
        try {
          await p.getByRole("button", { name: "Compare", exact: true }).click();
          const change = p.getByRole("button", {
            name: "Food: −฿1,324.50 change",
          });
          await change.waitFor();
          assert.equal(await change.getAttribute("aria-pressed"), "true");
          assert.equal(
            await change.locator("[data-direction=less]").count(),
            1,
          );
          assert.match(
            await p.locator(".category-change-detail").innerText(),
            /4,000\.50[\s\S]+2,676\.00/,
          );
          assert.equal(
            await p.evaluate(() => document.documentElement.scrollWidth),
            320,
          );
          await p
            .getByRole("button", { name: "Gifts: −฿51.25 change" })
            .click();
          await p.getByRole("button", { name: "View September 2026" }).click();
          await p.locator("[data-page=transactions]").waitFor();
          assert.match(
            await p
              .getByRole("combobox", { name: "Transaction month" })
              .innerText(),
            /September 2026/,
          );
          assert.match(
            await p.locator("[data-page=transactions]").innerText(),
            /51\.25/,
          );
          assert.deepEqual(await raw(p), pack(data));
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Monthly recap opens from search and exports a local 1200 by 1080 PNG",
      async () => {
        const initial = fixture();
        const { page: p, context: isolated } = await setup(initial, {
          viewport: { width: 390, height: 840 },
          reducedMotion: "reduce",
        });
        try {
          assert.equal(await p.locator(".overview-sculpture").count(), 0);
          await p.getByRole("button", { name: "Search your finances" }).click();
          await p.locator("#space-command-query").fill("monthly recap");
          await p.getByRole("option", { name: "Monthly recap" }).click();
          const recap = p.getByRole("region", {
            name: "October 2026 recap preview",
          });
          assert.match(
            await recap.innerText(),
            /27,324\.00[\s\S]+30,000\.00[\s\S]+2,676\.00/,
          );
          assert.doesNotMatch(await recap.innerText(), /Everyday meal/);
          const pending = p.waitForEvent("download");
          await p.getByRole("button", { name: "Download PNG" }).click();
          const downloaded = await pending;
          assert.equal(
            downloaded.suggestedFilename(),
            "moneywise-recap-2026-10.png",
          );
          const png = fs.readFileSync(await downloaded.path());
          assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
          assert.equal(png.readUInt32BE(16), 1200);
          assert.equal(png.readUInt32BE(20), 1080);
          await p.keyboard.press("Escape");
          await p.getByRole("dialog").waitFor({ state: "hidden" });
          assert.deepEqual(await raw(p), pack(initial));
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Save sounds are opt-in and only play after a record saves",
      async () => {
        const { page: p, context: isolated } = await setup(fixture());
        try {
          await p.addInitScript(() => {
            window.AudioContext = class {
              state = "running";
              destination = {};
              get currentTime() {
                return performance.now() / 1000;
              }
              createGain() {
                return {
                  gain: {
                    setValueAtTime() {},
                    exponentialRampToValueAtTime() {},
                  },
                  connect() {},
                  disconnect() {},
                };
              }
              createOscillator() {
                return {
                  frequency: {},
                  connect(gain) {
                    return gain;
                  },
                  disconnect() {},
                  stop() {},
                  start() {
                    sessionStorage.setItem(
                      "test-tones",
                      String(Number(sessionStorage.getItem("test-tones")) + 1),
                    );
                  },
                };
              }
            };
          });
          await p.reload();
          await nav(p, "settings");
          const toggle = p.getByRole("switch", { name: "Save sounds" });
          assert.equal(await toggle.getAttribute("aria-checked"), "false");
          await toggle.click();
          assert.equal((await stored(p, "mw-workspace")).soundEffects, true);
          const played = () =>
            p.evaluate(() => Number(sessionStorage.getItem("test-tones")));
          assert.equal(await played(), 0);
          await nav(p, "overview");
          await p
            .getByRole("button", { name: "Add transaction", exact: true })
            .click();
          await p.locator(".save-modal").click();
          await p
            .locator(".modal-error")
            .filter({ hasText: /amount/i })
            .waitFor();
          assert.equal(await played(), 0);
          await p.locator("#amount").fill("80.25");
          await save(p);
          assert.equal(await played(), 2);
          await nav(p, "settings");
          assert.equal(await toggle.getAttribute("aria-checked"), "true");
          await toggle.click();
          await nav(p, "overview");
          await p
            .getByRole("button", { name: "Add transaction", exact: true })
            .click();
          await p.locator("#amount").fill("81.75");
          await save(p);
          assert.equal(await played(), 2);
          await nav(p, "settings");
          await p.getByRole("button", { name: "Preview sound" }).click();
          assert.equal(await played(), 4);
          assert.equal(await toggle.getAttribute("aria-checked"), "false");
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "GSAP swipes in both directions and stages the arrival of all nine pages",
      async () => {
        const { page: p, context: isolated } = await setup(
          fixture(),
          { viewport: { width: 320, height: 850 } },
          { stepAnimationClock: true },
        );
        try {
          await p
            .locator("[data-page-arriving]")
            .waitFor({ state: "detached" });
          for (const next of [...views.slice(1), "overview"]) {
            const direction = next === "overview" ? -1 : 1;
            const observed = await p.evaluate(
              ({ next, direction }) =>
                new Promise((resolve) => {
                  const data = {
                    left: false,
                    arrived: false,
                    rose: false,
                    staggered: false,
                    inert: true,
                    overflow: false,
                    copies: 0,
                  };
                  const shift = (node, axis) => {
                    if (!node) return 0;
                    const matrix = new DOMMatrixReadOnly(
                      node.style.transform || "none",
                    );
                    return axis === "x" ? matrix.m41 : matrix.m42;
                  };
                  const stage = document.querySelector(".page-stage");
                  const surface = stage.querySelector(".page-surface");
                  const findIncoming = () =>
                    stage
                      .querySelector(`[data-page="${next}"]`)
                      ?.closest(".page-arrival");
                  function sampleMotion(incoming) {
                    if (surface.hasAttribute("data-page-leaving")) {
                      data.left ||= shift(surface, "x") * direction < -6;
                      data.inert &&= surface.inert;
                    }
                    const items = incoming?.querySelectorAll(
                      '[data-page-enter="item"]',
                    );
                    data.arrived ||= shift(incoming, "x") * direction > 6;
                    data.rose ||= shift(items?.[0], "y") > 6;
                    data.staggered ||=
                      Math.abs(
                        shift(items?.[0], "y") - shift(items?.[1], "y"),
                      ) > 3;
                  }
                  // GSAP can apply and clear transforms between sampled frames.
                  const swipeObserver = new MutationObserver(() =>
                    sampleMotion(findIncoming()),
                  );
                  swipeObserver.observe(stage, {
                    childList: true,
                    subtree: true,
                    attributeFilter: ["style"],
                  });
                  const start = Date.now();
                  function sample() {
                    const incoming = findIncoming();
                    sampleMotion(incoming);
                    data.overflow ||=
                      document.documentElement.scrollWidth > innerWidth;
                    data.copies = Math.max(
                      data.copies,
                      document.querySelectorAll("[data-page]").length,
                    );
                    if (
                      (incoming &&
                        data.arrived &&
                        !incoming.hasAttribute("data-page-arriving")) ||
                      Date.now() - start > 2200
                    ) {
                      swipeObserver.disconnect();
                      resolve(data);
                    } else requestAnimationFrame(sample);
                  }
                  window.location.hash = `#/${next}`;
                  requestAnimationFrame(sample);
                }),
              { next, direction },
            );
            assert.ok(
              observed.left && observed.arrived && observed.rose,
              `${next}: ${JSON.stringify(observed)}`,
            );
            assert.ok(observed.inert && !observed.overflow);
            assert.equal(observed.copies, 1);
            if (next === "calendar")
              assert.ok(
                observed.staggered,
                "Calendar weeks should rise in sequence",
              );
          }

          // A swipe already in progress can reverse to the original page.
          await p.evaluate(
            () =>
              new Promise((resolve, reject) => {
                const to = (view) => { window.location.hash = `#/${view}`; };
                const start = Date.now();
                to("calendar");
                function reverse() {
                  const outgoing = document.querySelector(
                    "[data-page-leaving]",
                  );
                  if (
                    outgoing?.style.transform &&
                    outgoing.style.transform !== "translate(0, 0)"
                  ) {
                    to("overview");
                    resolve();
                  } else if (Date.now() - start > 1000)
                    reject(Error("The outgoing page never moved"));
                  else requestAnimationFrame(reverse);
                }
                requestAnimationFrame(reverse);
              }),
          );
          await p
            .locator("[data-page-settling], [data-page-leaving]")
            .waitFor({ state: "detached" });
          assert.equal(await p.locator("[data-page=overview]").count(), 1);
          assert.equal(
            await p
              .locator(".page-surface")
              .evaluate((node) => node.style.transform),
            "",
          );
          await p.emulateMedia({ reducedMotion: "reduce" });
          await p.waitForFunction(
            () => document.body.dataset.motion === "reduced",
          );
          await nav(p, "calendar");
          assert.equal(
            await p
              .locator("[data-page-arriving], [data-page-leaving]")
              .count(),
            0,
          );
          assert.deepEqual(await raw(p), pack(fixture()));
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Overview chapters follow native scrolling and land below the sticky controls",
      async () => {
        const data = fixture();
        const { page: p, context: isolated } = await setup(data);
        try {
          const terrain = p.locator(
            ".overview-terrain-canvas[data-drawn=true]",
          );
          await terrain.waitFor({ state: "attached" });
          await p
            .locator("[data-page-arriving]")
            .waitFor({ state: "detached" });
          const nav = p.getByRole("navigation", { name: "Overview sections" });
          const current = nav.locator('[aria-current="location"]');
          assert.match(await current.innerText(), /Cash flow/);
          await p.getByRole("region", { name: "Cash flow preview" }).waitFor();

          await p.locator("#overview-spending-chapter").evaluate((node) => {
            scrollTo({
              top: node.getBoundingClientRect().top + scrollY - 92,
              behavior: "instant",
            });
          });
          await p.getByRole("region", { name: "Spending preview" }).waitFor();
          assert.match(await current.innerText(), /Spending/);
          assert.match(
            await p
              .getByRole("region", { name: "Spending preview" })
              .innerText(),
            /Food\s+100\.0%/,
          );
          const pinnedTop = (await nav.boundingBox()).y;

          await nav
            .getByRole("button", { name: "Activity", exact: true })
            .press("Enter");
          await p.getByRole("region", { name: "Activity preview" }).waitFor();
          assert.match(await current.innerText(), /Activity/);
          assert.equal(
            await p.evaluate(() => document.activeElement.id),
            "overview-activity",
          );
          assert.ok(Math.abs((await nav.boundingBox()).y - pinnedTop) < 2);

          await p.setViewportSize({ width: 320, height: 850 });
          await p.emulateMedia({ reducedMotion: "reduce" });
          await p.waitForFunction(
            () => document.body.dataset.motion === "reduced",
          );
          await nav
            .getByRole("button", { name: "Spending", exact: true })
            .press("Enter");
          await current.filter({ hasText: "Spending" }).waitFor();
          assert.match(await current.innerText(), /Spending/);
          const section = await p
            .getByRole("region", { name: "Spending report" })
            .boundingBox();
          const bar = await nav.boundingBox();
          assert.ok(
            section.y >= bar.y + bar.height,
            "the chapter starts after the navigation bar",
          );
          assert.equal(
            await p.evaluate(() => document.documentElement.scrollWidth),
            320,
          );
          assert.equal(
            await terrain.evaluate((node) => getComputedStyle(node).transform),
            "none",
          );
          assert.deepEqual(await raw(p), pack(data));
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Lenis eases wheel input, gives Welcome native scrolling, and respects reduced motion",
      async () => {
        const data = fixture();
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 1440, height: 820 },
        });
        try {
          await p
            .locator("[data-page-arriving]")
            .waitFor({ state: "detached" });
          await p.locator("html.lenis").waitFor({ state: "attached" });
          await p.bringToFront();
          await p.evaluate(async () => {
            await document.fonts.ready;
          });
          const hero = await p.locator(".overview-spread").boundingBox();
          assert.ok(hero);
          await p.evaluate(() => {
            const scroll = { samples: [], intercepted: false };
            window.moneywiseScrollTest = scroll;
            window.addEventListener(
              "scroll",
              () => scroll.samples.push(window.scrollY),
              { passive: true },
            );
            window.addEventListener(
              "wheel",
              (event) => {
                requestAnimationFrame(() => {
                  scroll.intercepted = event.defaultPrevented;
                });
              },
              { once: true, passive: true },
            );
          });
          await p.mouse.move(hero.x + hero.width / 2, hero.y + hero.height / 3);
          await p.mouse.wheel(0, 540);
          await p.waitForFunction(
            () =>
              scrollY >= 535 &&
              !document.documentElement.classList.contains("lenis-smooth"),
          ).catch(async (error) => {
            console.log("Wheel diagnostic", await p.evaluate(() => ({
              scrollY,
              classes: document.documentElement.className,
              ...window.moneywiseScrollTest,
            })));
            throw error;
          });
          const wheel = await p.evaluate(() => window.moneywiseScrollTest);
          assert.ok(wheel.intercepted);
          assert.ok(
            new Set(wheel.samples.filter((y) => y > 0 && y < 535)).size >= 3,
          );
          await p.waitForFunction(
            () =>
              new DOMMatrixReadOnly(
                getComputedStyle(
                  document.querySelector(".overview-terrain-canvas"),
                ).transform,
              ).m42 > 20,
          );

          await p.locator(".studio-welcome-link").click();
          const welcome = p.locator(".welcome-page");
          await welcome.waitFor();
          const background = await p.evaluate(() => scrollY);
          await p.mouse.move(790, 550);
          await p.mouse.wheel(0, 410);
          await p.waitForFunction(
            () => document.querySelector(".welcome-page")?.scrollTop > 150,
          );
          assert.equal(await p.evaluate(() => scrollY), background);
          await p.keyboard.press("Escape");
          await welcome.waitFor({ state: "detached" });
          await p.emulateMedia({ reducedMotion: "reduce" });
          await p.locator("html.lenis").waitFor({ state: "detached" });
          await p.waitForFunction(
            () => document.body.dataset.motion === "reduced",
          );
          assert.equal(
            await p
              .locator(".overview-terrain-canvas")
              .evaluate((canvas) => getComputedStyle(canvas).transform),
            "none",
          );
          assert.deepEqual(await raw(p), pack(data));
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "ScrollTrigger reveals ledger rows below the fold and clears animated styles",
      async () => {
        const data = fixture();
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 1280, height: 730 },
        });
        try {
          await nav(p, "transactions");
          await p
            .locator("[data-page-arriving]")
            .waitFor({ state: "detached" });
          const row = p.locator(".day-ledger[data-scroll-reveal]").nth(5);
          await row.evaluate((node) => {
            window.moneywiseRevealedRow = false;
            const observer = new MutationObserver(() => {
              if (!node.style.getPropertyValue("--scroll-rise")) return;
              window.moneywiseRevealedRow = true;
              observer.disconnect();
            });
            observer.observe(node, {
              attributes: true,
              attributeFilter: ["style"],
            });
          });
          const step = await row.evaluate((node) =>
            Math.round(node.getBoundingClientRect().top - innerHeight * 0.78),
          );
          assert.ok(step > 25);
          await p.mouse.move(1260, 550);
          await p.mouse.wheel(0, step);
          await p.waitForFunction(() => window.moneywiseRevealedRow);
          await p.waitForFunction(
            () =>
              !Array.from(
                document.querySelectorAll(".day-ledger[data-scroll-reveal]"),
              ).some((node) => node.style.getPropertyValue("--scroll-rise")),
          );
          assert.equal(
            await row.evaluate((node) => getComputedStyle(node).clipPath),
            "none",
          );
          await nav(p, "overview");
          assert.equal(await p.evaluate(() => scrollY), 0);
          assert.deepEqual(await raw(p), pack(data));
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Overview story animates monthly spending and opens the correct ledger and calendar dates",
      async () => {
        const data = fixture();
        data["mw-tx"].push({
          id: "story-transport", date: "2026-10-08", income: 0, expense: 300,
          category: "Transport", categories: { Transport: 300 }, note: "Train tickets",
        });
        data["mw-subscriptions"] = [{
          id: "sub-story-shared", name: "Shared Studio", amount: 1200, splitCount: 3,
          status: "active", cadence: "monthly", startDate: "2026-10-25",
        }];
        const { page: p, context: isolated } = await setup(data);
        try {
          await p.locator("[data-page-arriving]").waitFor({ state: "detached" });
          const story = p.getByRole("navigation", { name: "Overview sections" });
          const ribbons = p.locator(".spending-flow-ribbon");
          assert.equal(await ribbons.count(), 2);
          const initialShape = await ribbons.last().getAttribute("d");
          await story.getByRole("button", { name: "Spending", exact: true }).click();
          await p.waitForFunction((initial) => document.querySelector(".spending-flow-ribbon:last-child")?.getAttribute("d") !== initial, initialShape);
          assert.match(await p.locator(".spending-flow-total").innerText(), /2,976\.00/);
          await p.getByRole("button", { name: "Open Transport in Transactions", exact: true }).click();
          await p.locator('[data-page="transactions"]').waitFor();
          assert.match(await p.getByRole("combobox", { name: "Filter category" }).innerText(), /Transport/);
          assert.match(await p.locator("[data-page=transactions]").innerText(), /300\.00/);

          await nav(p, "overview");
          await p.setViewportSize({ width: 320, height: 850 });
          await p.emulateMedia({ reducedMotion: "reduce" });
          await story.getByRole("button", { name: "Next 30 days", exact: true }).press("Enter");
          const rail = p.getByRole("group", { name: "30-day timeline dates" });
          assert.equal(await rail.getByRole("button").count(), 30);
          await rail.getByRole("button", { name: /October 25, 2026, 2 events/ }).focus();
          await p.keyboard.press("End");
          assert.match(await rail.locator('[aria-pressed="true"]').getAttribute("aria-label"), /November 19, 2026/);
          await p.keyboard.press("Home");
          assert.match(await rail.locator('[aria-pressed="true"]').getAttribute("aria-label"), /October 21, 2026, today/);
          await p.getByRole("button", { name: "Next event day", exact: true }).click();
          const timeline = p.getByRole("region", { name: "Next 30 days", exact: true });
          assert.match(await timeline.locator(".payment-timeline-amount").innerText(), /400\.00/);
          await timeline.getByRole("button", { name: /Everyday Violet.*Card due date/ }).waitFor();
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
          await timeline.getByRole("button", { name: /Shared Studio.*400\.00/ }).click();
          await p.locator('[data-page="calendar"] .planner-selected[data-date="2026-10-25"]').waitFor();
          assert.deepEqual(await raw(p), pack(data));
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Wallet catalog and framed uploads open in the shared preview and survive a reload",
      async () => {
        const data = fixture();
        const { page: p, context: isolated } = await setup({ ...data, "mw-theme": "dark" });
        try {
          await nav(p, "cards");
          await p.getByRole("button", { name: "Add credit card", exact: true }).click();
          await p.locator("#name").fill("Travel Sample");
          await p.locator("#last4").fill("8230");
          const catalog = p.getByRole("group", { name: "Card artwork library" });
          await choose(p, "Artwork collection", "Studio designs");
          assert.equal(await catalog.getByRole("button").count(), 4);
          const jade = catalog.getByRole("button", { name: /Jade Ridge/ });
          await jade.click();
          assert.equal(await jade.getAttribute("aria-pressed"), "true");
          const preview = p.locator("#card-preview");
          await p.waitForFunction(() => document.querySelector("#card-preview .wallet-artwork img")?.naturalWidth === 960);
          assert.equal(await preview.getAttribute("data-artwork"), "catalog");
          assert.doesNotMatch(await preview.innerText(), /Travel Sample|8230/);
          assert.match(await p.getByRole("link", { name: "KBank PLUSTINUM" }).getAttribute("href"), /kasikornbank\.com/);
          await save(p);
          const added = (await stored(p, "mw-cards")).find(({ name }) => name === "Travel Sample");
          assert.deepEqual(added.artwork, { kind: "catalog", id: "kbank-plustinum-jade" });
          await p.reload();
          const wallet = p.locator(`#wallet-${added.id}`);
          await wallet.locator('[data-artwork="catalog"]').waitFor();
          await p.getByRole("button", { name: "Edit Travel Sample", exact: true }).click();
          assert.equal(await jade.getAttribute("aria-pressed"), "true");
          const photo = await p.evaluate(() => {
            const canvas = document.createElement("canvas");
            canvas.width = 640;
            canvas.height = 360;
            const context = canvas.getContext("2d");
            context.fillStyle = "#2C8C94";
            context.fillRect(0, 0, 640, 360);
            return canvas.toDataURL("image/png").split(",")[1];
          });
          await p.getByLabel("Card artwork image").setInputFiles({
            name: "sample.png", mimeType: "image/png", buffer: Buffer.from(photo, "base64"),
          });
          await preview.locator('img[src^="data:image/jpeg;base64,"]').waitFor();
          assert.doesNotMatch(await preview.innerText(), /Travel Sample|8230/);
          await p.getByRole("slider", { name: "Zoom", exact: true }).press("ArrowRight");
          await p.getByRole("slider", { name: "Horizontal position", exact: true }).press("ArrowRight");
          assert.equal(await preview.getAttribute("data-artwork"), "upload");
          await save(p);
          await p.reload();
          await wallet.locator('[data-artwork="upload"]').waitFor();
          const cards = await stored(p, "mw-cards");
          assert.deepEqual(cards.find(({ id }) => id === "test-card"), data["mw-cards"][0]);
          assert.deepEqual(cards.find(({ id }) => id === added.id).artwork.frame, { zoom: 1.05, x: 0.51, y: 0.5 });
          await p.setViewportSize({ width: 320, height: 850 });
          await p.getByRole("button", { name: "Edit Travel Sample", exact: true }).click();
          assert.equal(await preview.getAttribute("data-artwork"), "upload");
          await p.getByRole("button", { name: "Use gradient", exact: true }).click();
          assert.equal(await preview.locator(".wallet-artwork").count(), 0);
          await save(p);
          assert.equal((await stored(p, "mw-cards")).find(({ id }) => id === added.id).artwork, undefined);
          assert.deepEqual(await stored(p, "mw-tx"), data["mw-tx"]);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Illustrated bank patterns show editable card details on the back in both orientations",
      async () => {
        const data = fixture();
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 390, height: 850 },
          reducedMotion: "reduce",
        });
        try {
          await nav(p, "cards");
          await p.getByRole("button", { name: "Add credit card", exact: true }).click();
          await p.getByLabel("Card name", { exact: true }).fill("Lazada test card");
          await p.getByLabel("Last 4 digits", { exact: true }).fill("9831");
          const gallery = p.getByRole("group", { name: "Card artwork library" });
          assert.equal(await gallery.getByRole("button").count(), 60);
          const front = p.locator("#card-preview");
          await choose(p, "Artwork collection", "Bangkok Bank");
          assert.equal(await gallery.getByRole("button").count(), 3);
          await gallery.getByRole("button", { name: /M Legend/ }).click();
          assert.equal(await front.getAttribute("data-card-pattern"), "landscape");
          assert.equal(await front.locator(".pattern-network [data-network=visa]").count(), 1);
          assert.match(await front.locator(".wallet-artwork img").getAttribute("src"), /bbl-m-legend.*\.webp$/);
          await choose(p, "Artwork collection", "KBank");
          await gallery.getByRole("button", { name: /The Wisdom Visa Infinite/ }).click();
          assert.doesNotMatch(await front.innerText(), /Lazada test card|9831/);
          const previewSides = p.getByRole("group", { name: "Card preview side" });
          const previewBack = p.locator("#card-preview-back");
          await previewSides.getByRole("button", { name: "Back", exact: true }).click();
          assert.equal(await previewBack.getAttribute("data-card-orientation"), "landscape");
          const [wisdomFace, wisdomNumber] = await Promise.all([
            previewBack.boundingBox(), previewBack.locator(".wallet-back-number").boundingBox(),
          ]);
          assert.ok(wisdomNumber.y + wisdomNumber.height <= wisdomFace.y + wisdomFace.height - 2);
          await choose(p, "Artwork collection", "UOB");
          assert.equal(await gallery.getByRole("button").count(), 11);
          await p.getByRole("searchbox", { name: "Find a card design" }).fill("Lazada");
          await gallery.getByRole("button", { name: /Lazada/ }).click();
          assert.equal(await front.getAttribute("data-card-pattern"), "portrait");
          await p.waitForFunction(() => {
            const front = document.querySelector("#card-preview");
            const img = front?.querySelector(".wallet-artwork img");
            const box = front?.getBoundingClientRect();
            return img?.naturalHeight === 1000 && img?.naturalWidth === 632 &&
              getComputedStyle(img).objectFit === "contain" && Math.abs(box.width / box.height - .632) < .01;
          });
          assert.equal(await front.locator(".pattern-chip").count(), 1);
          assert.equal(await front.locator(".pattern-network [data-network=mastercard]").count(), 1);
          assert.doesNotMatch(await front.innerText(), /Lazada test card|9831/);
          assert.equal(await p.getByLabel("Card issuer (optional)").inputValue(), "UOB");
          const illustration = await front.locator(".wallet-artwork img").getAttribute("src");
          await previewSides.getByRole("button", { name: "Back", exact: true }).click();
          const portraitBack = await previewBack.boundingBox();
          assert.ok(Math.abs(portraitBack.width / portraitBack.height - .632) < .01);
          const number = previewBack.locator('.wallet-back-number [aria-hidden="true"]');
          assert.equal(await number.innerText(), "XXXX 9831");
          await p.getByLabel("Last 4 digits", { exact: true }).fill("4726");
          assert.equal(await number.innerText(), "XXXX 4726");
          await previewSides.getByRole("button", { name: "Front", exact: true }).click();
          await choose(p, "Card network", "Visa");
          assert.doesNotMatch(await front.innerText(), /Lazada test card|4726/);
          assert.equal(await front.locator(".pattern-network [data-network=visa]").count(), 1);
          assert.equal(await front.locator(".wallet-artwork img").getAttribute("src"), illustration);
          await screenshot(p, "illustrated-card-mobile");
          await save(p);
          const card = (await stored(p, "mw-cards")).find(({ name }) => name === "Lazada test card");
          assert.deepEqual(card.artwork, { kind: "catalog", id: "uob-lazada" });
          assert.equal(card.network, "visa");
          await p.reload();
          const savedWallet = p.locator(`#wallet-${card.id}`);
          await savedWallet.locator('[data-card-pattern="portrait"]').waitFor();
          assert.doesNotMatch(await savedWallet.locator(".wallet-front").innerText(), /Lazada test card|4726/);
          await savedWallet.getByRole("button", { name: "Show details for Lazada test card", exact: true }).press("Enter");
          const back = savedWallet.locator(".space-card-back");
          assert.equal(await back.locator(".wallet-back-identity strong").innerText(), "Lazada test card");
          assert.equal(await back.locator('.wallet-back-number [aria-hidden="true"]').innerText(), "XXXX 4726");
          const activity = back.getByRole("button", { name: "View activity", exact: true });
          await activity.waitFor();
          const [faceBox, actionBox] = await Promise.all([back.boundingBox(), activity.boundingBox()]);
          assert.ok(actionBox.y + actionBox.height <= faceBox.y + faceBox.height);
          const [identityBox, toggleBox] = await Promise.all([
            back.locator(".wallet-back-identity").boundingBox(),
            savedWallet.locator(".wallet-keyboard-toggle").boundingBox(),
          ]);
          assert.ok(identityBox.y >= toggleBox.y + toggleBox.height + 2);
          assert.deepEqual(await stored(p, "mw-tx"), data["mw-tx"]);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Statement CSV previews both directions, preserves the ledger, and skips duplicates",
      async () => {
        const data = fixture();
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 390, height: 850 },
          reducedMotion: "reduce",
        });
        try {
          await nav(p, "transactions");
          const csv = [
            "Date,Description,Deposit,Withdrawal,Balance",
            ",Opening balance,,,1200",
            "25/10/2569,Coffee,0,125.25,1074.75",
            "25/10/2569,Payroll,4300.50,0,5375.25",
            "25/10/2569,Transfer to savings,0,300,5075.25",
          ].join("\n");
          async function openImport() {
            await p.getByRole("button", { name: "Import statement", exact: true }).click();
            await p.getByLabel("Statement file").setInputFiles({
              name: "SCB-2026.csv", mimeType: "text/csv", buffer: Buffer.from(csv),
            });
            await p.getByRole("combobox", { name: "Statement bank" }).waitFor();
            assert.match(await p.getByRole("combobox", { name: "Statement bank" }).innerText(), /SCB/);
            await p.getByLabel("Account ending").fill("9202");
            await p.getByRole("button", { name: "Review transactions", exact: true }).click();
          }
          await openImport();
          await p.getByRole("checkbox", { name: "Skip possible transfers (1)" }).check();
          const preview = p.getByRole("region", { name: "Statement review" });
          assert.match(await preview.locator(".statement-summary").innerText(), /4,300\.50/);
          assert.match(await preview.locator(".statement-summary").innerText(), /125\.25/);
          assert.match(await preview.innerText(), /Running balances match 3 movements/);
          assert.deepEqual(await raw(p), pack(data));
          await choose(p, "Statement expense category", "Food");
          await preview.getByRole("button", { name: "Import 2 transactions", exact: true }).click();
          await p.locator(".modal-backdrop").waitFor({ state: "detached" });
          const saved = await stored(p, "mw-tx");
          assert.deepEqual(saved.slice(0, data["mw-tx"].length), data["mw-tx"]);
          const imported = saved.slice(data["mw-tx"].length);
          assert.deepEqual(imported.map(({ income, expense }) => [income, expense]), [[0, 125.25], [4300.5, 0]]);
          assert.deepEqual(imported[0].categories, { Food: 125.25 });
          assert.equal(imported[0].statement.accountLast4, "9202");
          assert.match(await p.getByRole("combobox", { name: "Filter statement bank" }).innerText(), /SCB/);
          assert.match(await p.locator(".ledger-totals").innerText(), /2 matching records/);
          await openImport();
          await preview.getByText(/2 already imported/).first().waitFor();
          assert.equal(await preview.locator('[data-existing="true"] input:disabled').count(), 2);
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
          await close(p);
          assert.deepEqual(await stored(p, "mw-tx"), saved);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "A password-protected PDF and a multi-sheet XLSX import locally with their bank metadata",
      async () => {
        const data = fixture();
        const account = { id: "acct-kbank", name: "KBank savings", bank: "KBank", lastDigits: "03812", color: "#248475", color2: "#17211F" };
        data["mw-workspace"].bankAccounts = [account];
        data["mw-workspace"].defaultAccountId = account.id;
        const { page: p, context: isolated } = await setup(data);
        try {
          await nav(p, "transactions");
          async function upload(name) {
            await p.getByRole("button", { name: "Import statement", exact: true }).click();
            await p.getByLabel("Statement file").setInputFiles(path.join(__dirname, "fixtures", name));
          }
          await upload("bank-statement-sample.pdf");
          await p.getByLabel("PDF password").fill("incorrect");
          await p.getByRole("button", { name: "Unlock PDF" }).click();
          await p.getByRole("alert").filter({ hasText: "password did not match" }).waitFor();
          await p.getByLabel("PDF password").fill("sample2026");
          await p.getByRole("button", { name: "Unlock PDF" }).click();
          await p.getByText(/Detected bank account statement · KBank · •••• 3812/).waitFor();
          assert.match(await p.getByRole("combobox", { name: "Destination bank account" }).innerText(), /KBank savings/);
          await p.getByRole("button", { name: "Review transactions" }).click();
          const review = p.getByRole("region", { name: "Statement review" });
          await review.getByText("Running balances match 2 movements.", { exact: true }).waitFor();
          assert.match(await review.locator(".statement-summary").innerText(), /900\.50/);
          await review.getByRole("button", { name: "Import 2 transactions" }).click();
          await p.locator(".modal-backdrop").waitFor({ state: "detached" });
          await upload("bank-statement-sample.xlsx");
          const worksheet = p.getByRole("combobox", { name: "Worksheet" });
          await worksheet.waitFor();
          assert.match(await worksheet.innerText(), /Account transactions/);
          await choose(p, "Statement bank", "Krungsri");
          await p.getByRole("button", { name: "Review transactions" }).click();
          await review.getByRole("button", { name: "Import 2 transactions" }).click();
          await p.locator(".modal-backdrop").waitFor({ state: "detached" });
          const imported = (await stored(p, "mw-tx")).filter((row) => row.statement);
          assert.deepEqual(imported.map(({ statement, expense, income }) => [statement.bank, expense, income]), [
            ["KBank", 450.25, 0], ["KBank", 0, 900.5], ["Krungsri", 210.25, 0], ["Krungsri", 0, 5000],
          ]);
          assert.equal(imported[0].account, account.id);
          assert.equal(imported[0].statement.kind, "bank");
          assert.equal(imported[0].statement.accountLast4, "3812");
          assert.equal(imported[2].account, undefined);
          await choose(p, "Filter statement bank", "KBank");
          assert.match(await p.locator(".ledger-totals").innerText(), /2 matching records/);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Bank account creation, gradient, default, ledger activity, archive, and reload",
      async () => {
        const data = fixture();
        const { page: p, context: isolated } = await setup(data, {
          viewport: { width: 390, height: 850 },
          reducedMotion: "reduce",
        });
        try {
          await nav(p, "accounts");
          async function addAccount(name, bank, digits) {
            await p.getByRole("button", { name: "Add account", exact: true }).click();
            await p.getByLabel("Account nickname").fill(name);
            await choose(p, "Bank", bank);
            await p.getByLabel("Last 4 or 5 digits (optional)").fill(digits);
            await p.getByLabel("Gradient end HEX").fill("#433C92");
            assert.match(await p.getByLabel("Account cover preview").innerText(), new RegExp(digits));
            await p.getByRole("button", { name: "Save account", exact: true }).click();
            await p.locator(".modal-backdrop").waitFor({ state: "detached" });
          }
          await addAccount("Everyday Savings", "KBank", "03812");
          await addAccount("Monthly Bills", "SCB", "2095");
          const savings = p.getByRole("article", { name: "Everyday Savings" });
          const bills = p.getByRole("article", { name: "Monthly Bills" });
          assert.match(await savings.innerText(), /Default/);
          await bills.getByRole("button", { name: "Set as default" }).click();
          assert.match(await bills.innerText(), /Default/);
          await nav(p, "transactions");
          await p.getByRole("button", { name: "Add transaction", exact: true }).click();
          assert.match(await p.getByRole("combobox", { name: "Payment method" }).innerText(), /Monthly Bills.*default/);
          await p.locator("#amount").fill("123.45");
          await p.getByLabel("Note", { exact: true }).fill("Account fixture expense");
          await save(p);
          const workspace = await stored(p, "mw-workspace");
          assert.equal(workspace.bankAccounts[0].color2, "#433C92");
          const rows = await stored(p, "mw-tx");
          assert.deepEqual(rows.slice(0, data["mw-tx"].length), data["mw-tx"]);
          assert.equal(rows.at(-1).account, workspace.defaultAccountId);
          assert.equal(rows.at(-1).expense, 123.45);
          await nav(p, "accounts");
          assert.match(await bills.innerText(), /123\.45/);
          await screenshot(p, "bank-accounts-mobile");
          await bills.getByRole("button", { name: "Activity", exact: true }).click();
          await p.locator("[data-page=transactions]").waitFor();
          assert.match(await p.getByRole("combobox", { name: "Filter bank account" }).innerText(), /Monthly Bills/);
          assert.match(await p.locator(".ledger-totals").innerText(), /1 matching record/);
          await nav(p, "accounts");
          await bills.getByRole("button", { name: "Edit", exact: true }).click();
          await p.getByRole("button", { name: "Archive account", exact: true }).click();
          await p.getByRole("button", { name: "Archive account", exact: true }).click();
          await p.locator(".modal-backdrop").waitFor({ state: "detached" });
          await p.reload();
          await p.getByRole("region", { name: "Archived accounts" }).getByRole("article", { name: "Monthly Bills" }).waitFor();
          assert.match(await savings.innerText(), /Default/);
          assert.deepEqual(await stored(p, "mw-tx"), rows);
          await bills.getByRole("button", { name: "Restore", exact: true }).click();
          await p.getByRole("region", { name: "Active accounts" }).getByRole("article", { name: "Monthly Bills" }).waitFor();
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
        } finally {
          await isolated.close();
        }
      },
    );
    await run(
      "Card PDF rejects a bank account and a mismatched card and posts charges exactly once",
      async () => {
        const data = fixture();
        data["mw-workspace"].bankAccounts = [
          { id: "acct-cardx-fixture", name: "Test bank account", bank: "SCB", lastDigits: "4812", color: "#2C9B72", color2: "#17211F" },
        ];
        data["mw-cards"][0].issuer = "CardX";
        data["mw-cards"].push({ ...data["mw-cards"][0], id: "user-other-card", name: "Other CardX", last4: "0003" });
        const { page: p, context: isolated } = await setup(data, { reducedMotion: "reduce" });
        try {
          async function uploadCardPdf() {
            await p.getByLabel("Statement file").setInputFiles(path.join(__dirname, "fixtures", "credit-card-statement-sample.pdf"));
            await p.getByText(/Detected card statement · CardX · •••• 4812/).waitFor();
          }
          const reviewButton = p.getByRole("button", { name: "Review transactions" });
          const review = p.getByRole("region", { name: "Statement review" });
          await nav(p, "accounts");
          await p.getByRole("button", { name: "Import statement", exact: true }).click();
          await uploadCardPdf();
          await reviewButton.click();
          await p.getByRole("alert").filter({ hasText: /matching statement type/ }).waitFor();
          await choose(p, "Statement type", "Card statement");
          await choose(p, "Destination card", "Other CardX · •••• 0003");
          await reviewButton.click();
          await p.getByRole("alert").filter({ hasText: /selected destination ends in 0003/ }).waitFor();
          assert.deepEqual(await stored(p, "mw-tx"), data["mw-tx"]);
          await close(p);
          await nav(p, "cards");
          await p.getByRole("button", { name: "Import statement for Everyday Violet" }).click();
          await uploadCardPdf();
          await reviewButton.click();
          await review.getByText("2 card adjustments excluded", { exact: true }).waitFor();
          assert.match(await review.locator(".statement-summary").innerText(), /585\.25/);
          await screenshot(p, "credit-card-statement");
          await review.getByRole("button", { name: "Import 2 transactions" }).click();
          await p.locator(".modal-backdrop").waitFor({ state: "detached" });
          await p.locator("[data-page=transactions]").waitFor();
          const saved = await stored(p, "mw-tx");
          assert.deepEqual(saved.slice(data["mw-tx"].length).map(({ card, account, expense, income, statement }) =>
            [card, account, expense, income, statement.kind],
          ), [["test-card", undefined, 475.25, 0, "card"], ["test-card", undefined, 110, 0, "card"]]);
          await p.getByRole("button", { name: "Import statement", exact: true }).click();
          await uploadCardPdf();
          await reviewButton.click();
          await review.getByText(/2 already imported/).first().waitFor();
          assert.deepEqual(await stored(p, "mw-tx"), saved);
        } finally {
          await isolated.close();
        }
      },
    );
    assert.deepEqual(errors, [], "Browser runtime errors");
    assert.deepEqual(external, [], "All assets must be bundled locally");
    console.log(
      `\n${checks} React browser checks passed. All nine pages, public and local ledgers, backups and GitHub Pages subpath verified.`,
    );
  } finally {
    if (browser) await browser.close();
    if (vite) await vite.close();
    if (localServer) await new Promise((resolve) => localServer.close(resolve));
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
