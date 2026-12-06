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

    async function setup() {
      const context = await browser.newContext({
        acceptDownloads: true,
        reducedMotion: "reduce",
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
          "access-control-allow-methods": "GET, POST, PUT, OPTIONS",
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

    const first = await setup();
    await first.getByRole("button", { name: "Register", exact: true }).click();
    await first.getByLabel("Email", { exact: true }).fill(email);
    await first.getByLabel("Password", { exact: true }).fill(password);
    await first
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    await first.getByText(/Check your email/).waitFor();
    await first.goto(`${codes.get("fixture-signup-code").redirect}#/settings`);
    await first.getByText(email, { exact: true }).waitFor();
    assert.match(
      await first.locator(".space-breadcrumb").innerText(),
      /My workspace/,
    );

    await first.locator(".nav-item[data-view=overview]").click();
    await first
      .getByRole("button", { name: "Add transaction", exact: true })
      .click();
    await first.locator("#amount").fill("12.50");
    await first.locator("#note").fill("Account fixture expense");
    await first.locator(".save-modal").click();
    await first.locator(".modal-backdrop").waitFor({ state: "detached" });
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

    await first.locator(".nav-item[data-view=settings]").click();
    const download = first.waitForEvent("download");
    await first.getByRole("button", { name: "Save data", exact: true }).click();
    const backup = await fs.readFile(await (await download).path(), "utf8");
    assert.match(backup, /Account fixture expense/);
    for (const privateValue of [
      password,
      "fixture-refresh-token",
      "Guest test ledger",
      email,
    ])
      assert.equal(backup.includes(privateValue), false);
    await first.reload();
    await first.getByText(email, { exact: true }).waitFor();

    const second = await setup();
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
    await second.getByText(email, { exact: true }).waitFor();
    assert.equal(
      await second.evaluate(
        (key) => localStorage.getItem(key),
        accountKey("mw-tx"),
      ),
      null,
    );

    await first.getByRole("button", { name: "Sign out", exact: true }).click();
    await first
      .getByRole("button", { name: "Sign in to Moneywise", exact: true })
      .waitFor();
    assert.match(
      await first.locator(".space-breadcrumb").innerText(),
      /Guest test ledger/,
    );
    await second.reload();
    await second.getByText(email, { exact: true }).waitFor();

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
      "PASS: registration, PKCE confirmation and recovery, sign-in across browsers, local sign-out, and account ledger separation.",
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
