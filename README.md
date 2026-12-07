# Moneywise — Personal Income & Expense

A personal-finance workspace built with **React + TypeScript + Vite**, with Overview, Transactions, Calendar, Cards, Subscriptions, Installments, Categories, and Settings.

## What stays compatible

The app reads the eleven original `mw-*` localStorage keys in place. A separate optional `mw-subscriptions` key holds recurring plans. Backups include plans and links to recorded renewals. Existing v1 and v2 backups still restore, with an empty tracker when the subscription key is absent.

Use **http://localhost:8766/** to continue using this browser's guest ledger. A guest ledger belongs to the browser and address where it was saved. Use **Settings → Data & backups** to make a portable copy. Both v1 and v2 `savedata.js` backups import as data only. A connected Supabase project enables account sign-in and cross-device ledger sync.

## Run locally

Use Node.js **22.12+** (the tested environment uses Node 24) and pnpm **11.25.0**:

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

Open **http://localhost:8766/**. Vite compiles TSX and refreshes the page as source files change. Do not open `index.html` directly or serve the source folder using Python; browsers cannot run the uncompiled TSX entry.

The local preview can read an optional private `data.json` snapshot beside `package.json` for an older workbook workspace. Keep that file local. Git ignores it and the production build omits it.

On Windows, double-click **Start-Preview.cmd** to start or reuse a hidden, loopback-only Vite server on port 8766. The launcher verifies both the Moneywise document and Vite runtime and retries transient startup delays. It uses installed Node or the bundled Codex Node runtime. Install dependencies once before using it.

### Start at Windows sign-in

`Set-PreviewStartup.ps1` adds **Moneywise Local Preview** to the current user's Windows Startup folder. It runs the quiet launcher when you sign in, independently of Codex. Both startup paths reuse the same server on port 8766.

Run the installer from this repository in PowerShell. Use `-Remove` to remove the shortcut. Run the installer again after moving the repository so the shortcut points to its new location. [Windows Startup documentation](https://support.microsoft.com/en-us/windows/experience/startup-boot/configure-startup-applications-in-windows)

### Automatic preview in Codex

The parent Codex project (`D:\Money Income and Expense Personal`) has a local `.codex/hooks.json` SessionStart hook for startup/resume, calling `Start-Preview.ps1 -Quiet`. The existing command is unchanged; the launcher now starts Vite instead of Python.

Review/trust the hook once in Codex. Untrusted hooks are skipped. This runs when a Codex session starts/resumes, not every File Explorer folder click. It is not a Windows startup service. The hook is outside this Git repository; update its absolute path if moving the project. See the [official hook/trust documentation](https://learn.chatgpt.com/docs/hooks).

## Build and publish on GitHub Pages

```powershell
pnpm build
pnpm preview
```

The deployable website is **dist/**, not the TypeScript source tree. Vite uses relative asset URLs so the same build works beneath `/IncomeExpenseAnalyzer/`. There is no server requirement for the built website.

A build/test/deploy workflow is provided in [.github/workflows/pages.yml](.github/workflows/pages.yml). Before your next publication, set **GitHub repository → Settings → Pages → Source → GitHub Actions**, then push your changes to `main` when ready. The workflow installs the lockfile, runs data checks, builds, tests the built pages, and publishes only `dist/`. Do not keep the old “Deploy from branch / root” setting for the new TSX source. See [Vite deployment guidance](https://vite.dev/guide/static-deploy.html#github-pages).

Share the [Moneywise Pages site](https://sunnysidemydream.github.io/IncomeExpenseAnalyzer/) to let friends start with an empty guest ledger. Account sign-in remains optional for cross-device sync. Returning visitors keep their saved entries at the same address and can restore a `savedata.js` backup through Settings. The public site omits original workbook rows.

## Connect your Supabase project

1. Create a project from your Supabase account. In the project, enable email sign-in and new sign-ups, and keep **Confirm email** enabled. [New project](https://supabase.com/dashboard/new) · [Password-based Auth](https://supabase.com/docs/guides/auth/passwords)
2. In **Authentication → URL Configuration**, use your published app's base URL as the **Site URL**. If you are testing locally first, use `http://localhost:8766/`. Add the exact localhost URL and the exact published base URL to **Redirect URLs**, including the trailing slash. Leave the default confirmation and password reset templates in place. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
3. Copy the **Project URL** and **publishable key** from **Connect**. Create `.env.local` beside `package.json` using `.env.example` and fill in these two values. Use the key that begins with `sb_publishable_`. Keep the database password, `sb_secret_` key, and `service_role` key private. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_public_key
   ```

4. Restart the local preview. Open **Settings → Account → Register**. Test with your Supabase team email, then open the confirmation link in the same browser. After confirmation, sign in with the same email and password in another browser. Supabase's default email sender delivers to project team addresses. Set up custom SMTP if you want registration and recovery for other addresses. [Supabase email delivery](https://supabase.com/docs/guides/auth/auth-smtp)
5. For GitHub Pages, add the same two values under **GitHub repository → Settings → Secrets and variables → Actions → Variables**. Publish the updated app using the existing Pages workflow. The local preview and published build recognize the same accounts when both point to the same Supabase project. [GitHub Actions variables](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables)

6. Open your project's **SQL Editor** and run [the Moneywise ledger migration](supabase/migrations/20261207000000_moneywise_ledgers.sql). It creates a revisioned ledger with row-level policies tied to the signed-in user's ID. [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)

### Sync the desktop and iPhone ledger

1. Save a backup on each device that has entries you want to keep. Open the current [Moneywise Pages site](https://sunnysidemydream.github.io/IncomeExpenseAnalyzer/) on your desktop and sign in through **Settings → Account**.
2. In an empty account ledger, select **Copy guest ledger** to bring in this browser's guest ledger, or **Load data** to restore the `savedata.js` copy you want to use.
3. Select **Enable sync**. When the account panel shows **Synced**, open Moneywise from the iPhone Home Screen and sign in with the same account. If the shortcut opens an old address, add the current Pages URL from Safari.
4. If two devices make changes before syncing, the account panel offers both copies. Save the device copy if you need it, then choose which ledger to keep in sync.

## Daily workflow

- Pages swipe in the direction of the navigation order. Titles and controls arrive first, followed by totals, calendar weeks, cards, or lists. **Workspace preferences → Motion preference → Calm** and the system reduced-motion setting switch pages immediately. [GSAP timelines](https://gsap.com/docs/v3/GSAP/Timeline/)
- In Fluid mode, Lenis eases mouse-wheel and trackpad scrolling across the workspace. ScrollTrigger reveals panels as they come into view and links Overview’s contour movement to your scroll position. Touch gestures, editors, and scrollable menus use their own native scrolling. Calm and system reduced motion use native page scrolling. [Lenis](https://github.com/darkroomengineering/lenis) · [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)
- **Overview** follows the selected month through **Cash flow**, **Spending**, and **Activity**, then shows **Next 30 days** from today. The sticky preview changes with the report in view on wide screens. Spending ribbons separate by proportion as you scroll, and selecting a named category opens its transactions. Choose **Spending pace** for a same-day comparison or **Compare** for category changes across months. [Abatable layout reference](https://abatable.com/)
- **Next 30 days** shows scheduled subscription charges and card due dates across month boundaries. Select a date or jump between days with events. A renewal shows your share of the charge, and each event opens its date and filter in Calendar.
- **Monthly recap** opens from Overview or search. It previews the selected month's net balance, income, spending, and top four categories. **Download PNG** renders a 1200 × 1080 image in the browser using those aggregate amounts.
- Transactions: daily summaries or monthly totals, combined filters, day sorting, ten-day pages, colored details, add/edit/duplicate/delete with Undo, and CSV export across all matching pages.
- **Accounts** stores a nickname, bank, optional last four or five digits, and two cover colors. Set an active account as the default for new transactions. Monthly figures show recorded money in, money out, and net activity. Archiving keeps past transactions and their account labels available.
- **Import statement** accepts THB CSV, TSV, XLSX, and text PDFs with recognizable transaction tables. Open it from Transactions, an account, or a card. For PDFs, confirm the detected statement type and select its destination. Moneywise checks a recognized issuer and masked ending against the selected account or card before showing a preview. Enter the PDF password when prompted.
- Krungsri First Choice PDFs use a dedicated reader for their statement layout. The preview keeps transaction and posting dates and lists card repayments separately from purchases.
- Bank previews include deposits, withdrawals, and available balance checks. Card previews show purchases and fees, with repayments, credits, refunds, and cash advances listed separately. Bank rows that look like a card repayment start unchecked. Review the dates, amounts, categories, and selection before saving. Reimports of matching rows are skipped for the destination. The browser reads the file locally. Backups include the imported entries and source labels.
- **Calendar** has month and agenda views. Click a date or press Enter on it to open the day panel beside the calendar on wide screens or below it on phones. The calendar stays interactive. Select a renewal to edit its subscription, or use **Review charge** in the day panel to record, link, or skip an occurrence. Arrow keys move between dates, Page Up and Page Down change months, and Escape inside Calendar closes the panel.
- **Cards** offers brushed metal, prism glass, and contour finishes in either card section, alongside the gradient and network controls. Hover briefly to see the back, tap on a touchscreen, or focus the card and press Enter. Save an optional closing day and payment due day for either a credit card or cash card. Use **Simulate purchase** to estimate the statement and due date from a purchase or posting date. The estimate includes the closing day and clamps short months to their last day. [KBank statement and due date definitions](https://www.kasikornbank.com/th/Download/Level4_doc/CreditCardManual.pdf)
- Under **Add card or Edit → Card design**, browse 56 illustrated card patterns by issuer or choose from four studio designs. Your card name and masked ending appear on the back. Use **Front** or **Back** in the live preview to see either face. Portrait cards keep their upright shape on both sides. You can also upload and frame a JPEG, PNG, or WebP image or use a gradient. Backups carry the selected artwork and custom framing. [Artwork catalog](Assets/credit-card-patterns/catalog.json)
- **Subscriptions** supports weekly, monthly, quarterly, and yearly schedules, free trials, split charges, end dates, notes, and in-app reminders. The first renewal date is the first paid charge when a free trial is enabled. Forecasts and suggested expenses use your share of a split charge. The list shows the month and day of the next charge.
- **Installments** calculates flat monthly interest and tracks the first month, linked card, and paid progress. In **Edit → Plan appearance**, choose a glyph or website icon and optionally import a JPEG, PNG, or WebP cover. Zoom and drag the live preview to frame the photo. The cover and framing are included in backups.
- Categories: editable names, income/expense/both types and arbitrary colors. Renames follow historical entries without changing source amounts.
- **Ctrl/Cmd K** opens search and quick actions from any page. Add income or an expense, open today in Calendar, or find pages and records by name, note, date, card digits, or a saved website. Use arrow keys and Enter or select a result. Right-click transaction days or entries for additional actions.
- Workspace preferences store your name, reading density, and motion preference. The light and dark themes have a localized animated background and a short reveal on browsers that support View Transitions. Calm mode keeps the contour artwork still. **Settings → Workspace → Save sounds** enables an optional chime after a successful save. **Preview sound** plays the chime on demand. [LottieFiles motion design](https://github.com/LottieFiles/motion-design-skill)
- Open **Edit** to delete a card, plan, subscription, or category. Confirm the deletion in the editor. Recorded transactions and their historical labels remain available.
- **Settings** holds **Save data**, **Load data**, **Clear data**, the default subscription reminder, workspace preferences, and account sign-in. Loading validates and confirms before replacing the open ledger. Clearing requires typing **CLEAR**. Use a Moneywise backup for restore and CSV for spreadsheets.
- **Welcome** and **Replay welcome** open the optional photographic introduction with page shortcuts. Its monthly summary includes the Three.js balance ribbon on wide screens with WebGL2 and CSS artwork in Calm mode and on smaller screens. [Three.js](https://threejs.org/)

Workbook rows are daily aggregates, not individual receipts. Card due dates are reminders, not confirmed balances. Installment progress is manual and does not automatically create transaction expenses. Do not double-count purchases and repayments.

Entering a website in either editor looks up the icon using its public hostname. The app stores a small PNG with the record for reuse in Calendar, search, and backups. [Icon Horse](https://icon.horse/)

## Source map

- `src/main.tsx`, `src/App.tsx` — bootstrap, responsive shell and lazy-loaded pages.
- `src/pages/` — the eight React pages, including Settings.
- `src/context.tsx`, `src/lib/model.ts`, `src/types.ts` — typed shared state, compatible storage/backup operations and selectors.
- `finance-core.js` — retained original integer-cent calculations, transaction IDs, validation, filters and CSV.
- `src/components/` — controlled forms, Radix dialogs/selects/menus, theme-aware color picker and shadcnspace adaptations.
- `space.css`, `src/styles.css`, `src/studio.css`, and `src/workbench.css` — shadcnspace base, React bindings, and the current type, layout, theme, and motion rules.
- `src/components/CashFlowExplorer.tsx`, `SpendingInsights.tsx`, `src/lib/charts.ts` — exact real-data chart exploration, category allocation and spending calendar.
- `src/lib/recurring.ts`, `src/lib/calendar.ts`, and `src/lib/routes.ts` — recurring dates and statuses, calendar projections, and bookmarkable workspace routes.
- `src/components/CalendarDetails.tsx`, `Atmosphere.tsx`, and `ThemeSwitch.tsx` — inline day panel, ambient background, and theme reveal.
- `src/lib/statement.ts`, `src/auth.tsx` — statement estimates and the optional Supabase session.
- `src/components/ui/date-picker.tsx` and `src/controls.css` — themed form controls, date and month popups, and responsive artwork.
- `Assets/credit-card-patterns/` holds the illustrated WebPs, product layout catalog, and Canvas drawings organized by issuer. Run `node Assets/credit-card-patterns/source/render.cjs` to regenerate the illustrations using the browser installed for the Playwright suite.
- `src/components/WelcomePage.tsx`, `Assets/moneywise-welcome.png` — lazy-loaded welcome and original local photograph; see [UI-DIRECTION.md](UI-DIRECTION.md) for design rationale and generation prompt.
- `Assets/shadcnspace asset/` — preserved downloaded examples; see [ASSET-INTEGRATION.md](ASSET-INTEGRATION.md).
- `legacy.html` and the original JS/CSS files — retained reference implementation, not part of the production build.
- [project.md](project.md), [MIGRATION.md](MIGRATION.md) — project history, migration safeguards and validation.

## Verification

The latest build passed **75 data and calculation checks**, **53 browser scenarios**, and the account and sync suite against a simulated Supabase service. [Validation history](project.md#validation-completed)

```powershell
pnpm typecheck
pnpm test
pnpm build
pnpm test:pages
pnpm test:auth
```

The React browser suite exercises the production build across all nine pages, with guest ledgers, backups, mobile layouts, keyboard controls, themes, and GitHub Pages paths. Workbook compatibility uses a synthetic fixture in a separate loopback preview. The sign-in suite builds a temporary configured copy and uses disposable browser profiles. Both default to Microsoft Edge. To use Chromium, install it with `pnpm exec playwright install chromium` and set `PLAYWRIGHT_CHANNEL=chromium`. Set `MW_SCREENSHOT_DIR` to an existing directory to save page screenshots.

Windows-only `node tests/preview-startup.cjs` checks the parent-project hook command, cold startup, slow runtime readiness, reuse, concurrent launches, and occupied-port safety on temporary ports.

Earlier browser-smoke/real-world/space-ui suites are historical tests for `legacy.html`, not React coverage. The active React suite is `tests/react-pages.cjs`.

## Asset attribution

The self-hosted Inter variable font uses the SIL Open Font License. See [font provenance and license](Assets/fonts/README.md).

Keep notices and licenses with the supplied examples. Recasting a downloaded component does not grant a new blanket license. The local brand and landscape SVGs are project-created. Retained bubble/GSAP/ASCII effects are not loaded by the React app; the bubble source retains its GPL-2.0 license. Verify redistribution terms for any retained asset without a license before republishing it.
