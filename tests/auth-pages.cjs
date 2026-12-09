/* Builds an account-enabled copy in a temp directory. Supabase requests are
   intercepted with a disposable fixture, including the PKCE link exchange. */
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const provider = "https://moneywise-auth-fixture.invalid";
const publicKey = "sb_publishable_moneywise_test_fixture";
const prefix = "/IncomeExpenseAnalyzer/";
const email = "moneywise-fixture@example.test";
const password = "fixture-only-passphrase";
const newPassword = "another-fixture-only-passphrase";
const userId = "c7c06885-1c70-429f-8fd4-f724640b1418";
const user = {
  id: userId,
  email,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {},
  created_at: "2026-11-12T00:00:00.000Z",
};
const accountKey = (key) =>
  `mw-account:${new URL(provider).host}:${userId}:${key}`;
const contentType = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

function token() {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: userId, email, exp, aud: "authenticated" })}.fixture`,
    refresh_token: "fixture-refresh-token",
    expires_in: 3600,
    expires_at: exp,
    token_type: "bearer",
    user,
  };
}

async function main() {
  const temp = path.resolve(os.tmpdir());
  const directory = await fs.mkdtemp(path.join(temp, "moneywise-auth-"));
  process.env.VITE_SUPABASE_URL = provider;
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = publicKey;
  let browser, server;
  try {
    const { build } = await import("vite");
    await build({
      mode: "auth-test",
      logLevel: "error",
      build: { outDir: directory, emptyOutDir: false },
    });
    server = http.createServer(async (request, response) => {
      const uri = new URL(request.url, "http://127.0.0.1").pathname;
      const file = path.resolve(
        directory,
        decodeURIComponent(uri.slice(prefix.length)) || "index.html",
      );
      if (!uri.startsWith(prefix) || !file.startsWith(directory + path.sep)) {
        response.writeHead(404).end();
        return;
      }
      try {
        const body = await fs.readFile(file);
        response
          .writeHead(200, {
            "Content-Type":
              contentType[path.extname(file)] || "application/octet-stream",
          })
          .end(body);
      } catch {
        response.writeHead(404).end();
      }
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${server.address().port}${prefix}`;
    browser = await chromium.launch({
      channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
    });
    let registeredPassword = null;
    let verified = false;
    const codes = new Map();
    const failures = [];
    const offline = new WeakSet();
    let cloud = null;

    async function setup(options = {}) {
      const context = await browser.newContext({
        acceptDownloads: true,
        reducedMotion: "reduce",
        ...options,
      });
      await context.addInitScript(() => {
        window.showSaveFilePicker = undefined;
        if (!localStorage.getItem("mw-workspace")) {
          localStorage.setItem(
            "mw-workspace",
            JSON.stringify({
              mode: "fresh",
              profile: { name: "Guest test ledger" },
            }),
          );
        }
      });
      await context.route("**/*", async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === new URL(base).origin) return route.continue();
        if (url.origin !== provider) {
          failures.push(`Unexpected origin ${url.origin}`);
          return route.abort();
        }
        const headers = {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, POST, PUT, PATCH, OPTIONS",
          "access-control-allow-headers": "*",
          "content-type": "application/json",
        };
        const send = (json, status = 200) =>
          route.fulfill({ status, headers, json });
        if (request.method() === "OPTIONS")
          return route.fulfill({ status: 204, headers });
        try {
          assert.equal(request.headers().apikey, publicKey);
          const body = request.postDataJSON() || {};
          const grant = url.searchParams.get("grant_type");
          if (url.pathname === "/rest/v1/moneywise_ledgers") {
            if (offline.has(context)) return route.abort("internetdisconnected");
            const jwt = request.headers().authorization.slice("Bearer ".length);
            const claims = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url"));
            assert.equal(claims.sub, userId);
            const method = request.method();
            if (method === "POST") {
              assert.equal(body.user_id, userId);
              if (cloud) return send({ code: "23505", message: "Ledger exists" }, 409);
              cloud = { revision: body.revision, snapshot: body.snapshot };
              return send([{ revision: cloud.revision }], 201);
            }
            assert.equal(url.searchParams.get("user_id"), "eq." + userId);
            const revision = url.searchParams.get("revision");
            if (!cloud || (revision && revision !== "eq." + cloud.revision))
              return send([]);
            if (method === "PATCH") {
              assert.ok(revision, "Cloud writes must compare the previous revision");
              cloud = { revision: body.revision, snapshot: body.snapshot };
              return send([{ revision: cloud.revision }]);
            }
            assert.equal(method, "GET");
            return send(
              url.searchParams.get("select") === "snapshot"
                ? [{ snapshot: cloud.snapshot }]
                : [{ revision: cloud.revision }],
            );
          }
          if (["/auth/v1/signup", "/auth/v1/recover"].includes(url.pathname)) {
            assert.equal(body.email, email);
            assert.equal(body.code_challenge_method, "s256");
            const redirect = new URL(url.searchParams.get("redirect_to"));
            assert.equal(redirect.origin + redirect.pathname, base);
            const signup = url.pathname.endsWith("signup");
            const code = signup
              ? "fixture-signup-code"
              : "fixture-recovery-code";
            redirect.searchParams.set("code", code);
            codes.set(code, {
              redirect: redirect.href,
              challenge: body.code_challenge,
            });
            if (signup) registeredPassword = body.password;
            return send(signup ? user : {});
          }
          if (url.pathname === "/auth/v1/token" && grant === "pkce") {
            const code = codes.get(body.auth_code);
            assert.ok(code);
            assert.equal(
              createHash("sha256")
                .update(body.code_verifier)
                .digest("base64url"),
              code.challenge,
            );
            verified = true;
            return send(token());
          }
          if (url.pathname === "/auth/v1/token" && grant === "password") {
            if (
              !verified ||
              body.email !== email ||
              body.password !== registeredPassword
            )
              return send(
                {
                  code: "invalid_credentials",
                  msg: "Invalid login credentials",
                },
                400,
              );
            return send(token());
          }
          if (url.pathname === "/auth/v1/logout")
            return route.fulfill({ status: 204, headers });
          if (url.pathname === "/auth/v1/user") {
            if (request.method() === "PUT") registeredPassword = body.password;
            return send(user);
          }
          failures.push(
            `Unexpected account request ${request.method()} ${url.pathname}`,
          );
          return send({}, 404);
        } catch (error) {
          failures.push(error.message);
          return send({ msg: "Test fixture rejected this request" }, 400);
        }
      });
      const page = await context.newPage();
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(`${base}#/settings`);
      await page.locator(".settings-account").waitFor();
      return page;
    }

    async function navigate(page, view) {
      const menu = page.getByRole("button", { name: "Open navigation", exact: true });
      if (await menu.isVisible()) await menu.click();
      await page.locator(`.nav-item[data-view=${view}]`).click();
      await page.locator(`[data-page=${view}]`).waitFor();
      await page.locator(".mobile-nav-drawer").waitFor({ state: "detached" });
    }
    async function addExpense(page, amount, note) {
      await navigate(page, "overview");
      await page.getByRole("button", { name: "Add transaction", exact: true }).click();
      await page.locator("#amount").fill(amount);
      await page.locator("#note").fill(note);
      await page.locator(".save-modal").click();
      await page.locator(".modal-backdrop").waitFor({ state: "detached" });
      await navigate(page, "settings");
      await page.locator(".settings-sync").waitFor();
    }
    const openSync = (page) => page.locator(".settings-sync");
    async function expectIdentity(page, name) {
      await page.locator(".settings-account").getByText(name, { exact: true }).waitFor();
      assert.equal(await page.getByText(email, { exact: true }).count(), 0);
    }
    const waitSynced = (page) => openSync(page).getByText(/^Synced\./).waitFor();
    const waitForEntry = (page, note) =>
      page.waitForFunction(
        ({ key, note }) =>
          JSON.parse(localStorage.getItem(key) || "[]").some((row) => row.note === note),
        { key: accountKey("mw-tx"), note },
      );

    const first = await setup();
    await first.getByRole("button", { name: "Register", exact: true }).click();
    await first.getByLabel("Email", { exact: true }).fill(email);
    await first.getByLabel("Password", { exact: true }).fill(password);
    await first
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    await first.getByText(/Check your email/).waitFor();
    await first.goto(`${codes.get("fixture-signup-code").redirect}#/settings`);
    await expectIdentity(first, "Moneywise account");
    assert.match(
      await first.locator(".space-breadcrumb").innerText(),
      /My workspace/,
    );
    const username = "Sunny Ledger";
    await first.getByRole("button", { name: "Edit profile", exact: true }).click();
    await first.getByLabel("Username", { exact: true }).fill(username);
    const photo = await first.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 32;
      const context = canvas.getContext("2d");
      context.fillStyle = "#2C8C94";
      context.fillRect(0, 0, 32, 32);
      return canvas.toDataURL("image/png").split(",")[1];
    });
    await first.getByLabel("Profile picture", { exact: true }).setInputFiles({
      name: "profile.png", mimeType: "image/png", buffer: Buffer.from(photo, "base64"),
    });
    await first.locator(".profile-editor-preview img").waitFor();
    await first.getByRole("button", { name: "Save profile", exact: true }).click();
    await first.locator(".modal-backdrop").waitFor({ state: "detached" });
    await expectIdentity(first, username);
    const avatar = await first.locator(".settings-profile img").getAttribute("src");
    assert.match(avatar, /^data:image\/jpeg;base64,/);

    await addExpense(first, "12.50", "Account fixture expense");
    assert.equal(
      await first.evaluate(
        (key) => JSON.parse(localStorage.getItem(key))[0].expense,
        accountKey("mw-tx"),
      ),
      12.5,
    );
    assert.equal(
      await first.evaluate(() => localStorage.getItem("mw-tx")),
      null,
    );

    const download = first.waitForEvent("download");
    await first.getByRole("button", { name: "Save data", exact: true }).click();
    const backup = await fs.readFile(await (await download).path(), "utf8");
    assert.match(backup, /Account fixture expense/);
    assert.ok(backup.includes(username) && backup.includes(avatar));
    for (const privateValue of [
      password,
      "fixture-refresh-token",
      "Guest test ledger",
      email,
    ])
      assert.equal(backup.includes(privateValue), false);
    await first.reload();
    await expectIdentity(first, username);

    const second = await setup({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    await second.getByLabel("Email", { exact: true }).fill(email);
    await second
      .getByLabel("Password", { exact: true })
      .fill("incorrect-fixture-password");
    await second
      .getByRole("button", { name: "Sign in to Moneywise", exact: true })
      .click();
    await second
      .getByRole("alert")
      .filter({ hasText: "Invalid login credentials" })
      .waitFor();
    await second.getByLabel("Password", { exact: true }).fill(password);
    await second
      .getByRole("button", { name: "Sign in to Moneywise", exact: true })
      .click();
    await expectIdentity(second, "Moneywise account");
    assert.equal(
      await second.evaluate(
        (key) => localStorage.getItem(key),
        accountKey("mw-tx"),
      ),
      null,
    );
    assert.equal(cloud, null, "Sync requires opt-in before any ledger upload");
    await first.getByRole("button", { name: "Enable sync", exact: true }).click();
    await waitSynced(first);
    assert.ok(cloud.snapshot.includes("Account fixture expense"));
    assert.ok(!cloud.snapshot.includes("fixture-refresh-token"));
    assert.ok(!cloud.snapshot.includes("Guest test ledger"));
    await second.reload();
    await waitForEntry(second, "Account fixture expense");
    await waitSynced(second);
    await expectIdentity(second, username);
    assert.equal(await second.locator(".settings-profile img").getAttribute("src"), avatar);
    const savedRevision = cloud.revision;
    await second.evaluate((prefix) => {
      for (const key of Object.keys(localStorage))
        if (key.startsWith(prefix) && key !== prefix + "mw-sync-cursor")
          localStorage.removeItem(key);
    }, accountKey(""));
    await second.reload();
    await waitForEntry(second, "Account fixture expense");
    await waitSynced(second);
    assert.equal(cloud.revision, savedRevision, "A missing device cache must not replace the cloud ledger");
    const installLink = await second.locator('link[rel="manifest"]').getAttribute("href");
    const manifestUrl = new URL(installLink, base);
    const manifest = await (await second.request.get(manifestUrl.href)).json();
    assert.equal(new URL(manifest.id, manifestUrl).href, base);
    assert.equal(new URL(manifest.start_url, manifestUrl).href, base);
    assert.equal(new URL(manifest.scope, manifestUrl).href, base);
    assert.equal(manifest.display, "standalone");
    const tabIcons = second.locator('link[rel="icon"]');
    const types = await tabIcons.evaluateAll((links) => links.map((link) => link.type));
    assert.deepEqual(types, ["image/x-icon", "image/svg+xml"]);
    for (const link of await tabIcons.all()) {
      const url = new URL(await link.getAttribute("href"), base);
      assert.ok(url.href.startsWith(base), "The favicon must resolve inside the project path");
      const icon = await second.request.get(url.href);
      assert.ok(icon.ok(), "The favicon file must exist");
      assert.equal(icon.headers()["content-type"], await link.getAttribute("type"));
    }
    const touch = second.locator('link[rel="apple-touch-icon"]');
    assert.deepEqual(manifest.icons.map((icon) => icon.sizes), ["192x192", "512x512"]);
    const launchIcons = [
      { href: new URL(await touch.getAttribute("href"), base).href, size: "180x180" },
      ...manifest.icons.map((icon) => ({
        href: new URL(icon.src, manifestUrl).href,
        size: icon.sizes,
      })),
    ];
    for (const { href, size } of launchIcons) {
      assert.ok(href.startsWith(base), "The launch icon must resolve inside the project path");
      const dimensions = await second.evaluate(async (source) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        return `${image.naturalWidth}x${image.naturalHeight}`;
      }, href);
      assert.equal(dimensions, size);
    }

    await addExpense(second, "6.25", "Phone fixture expense");
    await waitSynced(second);
    await first.getByRole("button", { name: "Sync now", exact: true }).click();
    await waitForEntry(first, "Phone fixture expense");
    await waitSynced(first);

    offline.add(first.context());
    await addExpense(first, "8.25", "Offline desktop expense");
    await openSync(first).getByText(/Sync paused/).waitFor();
    await addExpense(second, "9.25", "Newer phone expense");
    await waitSynced(second);
    const phoneRevision = cloud.revision;
    offline.delete(first.context());
    await first.getByRole("button", { name: "Sync now", exact: true }).click();
    await openSync(first).getByText(/different copies/).waitFor();
    await waitForEntry(first, "Offline desktop expense");
    assert.equal(cloud.revision, phoneRevision);
    first.once("dialog", (dialog) => dialog.accept());
    await first.getByRole("button", { name: "Use cloud copy", exact: true }).click();
    await waitForEntry(first, "Newer phone expense");
    await waitSynced(first);

    await first.getByRole("button", { name: "Sign out", exact: true }).click();
    await first
      .getByRole("button", { name: "Sign in to Moneywise", exact: true })
      .waitFor();
    assert.match(
      await first.locator(".space-breadcrumb").innerText(),
      /Guest test ledger/,
    );
    await second.reload();
    await expectIdentity(second, username);

    await first
      .getByRole("button", { name: "Forgot password?", exact: true })
      .click();
    await first.getByLabel("Email", { exact: true }).fill(email);
    await first
      .getByRole("button", { name: "Send reset link", exact: true })
      .click();
    await first.getByText(/a reset link will arrive/).waitFor();
    await first.goto(codes.get("fixture-recovery-code").redirect);
    await first.getByLabel("New password", { exact: true }).fill(newPassword);
    await first
      .getByRole("button", { name: "Update password", exact: true })
      .click();
    await first.getByText("Password updated.", { exact: true }).waitFor();
    assert.equal(registeredPassword, newPassword);
    assert.deepEqual(failures, []);
    console.log(
      "PASS: account flows, private profile display, profile and ledger sync, cache recovery, Home Screen URLs, and offline conflict protection.",
    );
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise((resolve) => server.close(resolve));
    if (path.dirname(directory) === temp)
      await fs.rm(directory, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
