# Moneywise — Project Notes

Last updated 2026-11-22

## Project goal

Moneywise is a personal income and expense application for organizing everyday finances in a clearer and more visual way than the original spreadsheet.

The application is based on the manually maintained workbook:

`D:\Money Income and Expense Personal\My Income Expense.xlsx`

The long-term goal is to make it easy to record transactions, understand spending patterns, track card usage and recurring bills, plan installment purchases, and review monthly financial health from one readable workspace.

The app now supports a fresh personal workspace: **Clear data → optionally download a backup → type CLEAR → confirm**. This removes finance records for this site in this browser and keeps the bundled workbook history excluded on subsequent visits. The source Excel file and repository snapshot are unchanged. Clearing or testing the app does not automatically clear data in the user's normal browser profile.

## Core functions

### 1. Monthly overview

- Select a month to review.
- Review net balance, income, spending, budget usage, and installment commitments directly beneath the month controls. Scroll through Cash flow, Spending, and Activity to see the selected month, then explore the 30-day timeline from today.
- View income, spending, net balance, and tracked card count.
- Compare monthly workbook card-payment totals by card, review the highest payment, and explore total or selected-card trends.
- Browse card-payment months independently from the main overview month; separate workbook payment totals from card-tagged transaction spending.
- Review the largest expense categories.
- Review average daily spending, highest spending day, active installment commitments, and the next card due date.
- Use quick Income / Expense entry, navigate months with arrows, and see the last recorded transaction date.
- Set a monthly spending budget, view remaining room, compare spending against the previous month when records exist, and open recent activity details.
- Review live card-tagged purchases with direct links into filtered transactions. Imported workbook payment history is kept in a separate expandable section.
- Explore grouped bars or bounded smooth areas for monthly/daily cash flow, with pointer inspection, a keyboard range control, exact totals and period drill-through.
- Choose **Spending pace** to compare cumulative recorded spending with the previous month through the same day. The chart initially selects today for the current month. A shorter previous month uses its closing total when you move past its last day. The chart shows when comparison history is missing. **View day** opens the selected date's entries.
- Switch category allocation between a proportional mosaic and segmented ring; use exact amounts to open matching whole records. A local-date spending heatmap opens day details or a new expense for an empty day.
- Select a summary metric to open the relevant transactions or installment plans.

### 2. Transactions

- Add income or expense transactions.
- Import a THB statement from CSV, TSV, XLSX, or a text PDF. Confirm the statement type, select its bank account or card and review the mapped rows before saving. A text PDF requires a saved destination.
- Compare imported totals by bank for the selected month. Filter transactions by statement bank and inspect the bank and masked account ending in day details.
- Choose a date, amount, category, payment method, and note. New entries preselect the default bank account when there is no card or account selected in the current workflow.
- View transactions as a daily summary so a busy day is represented by one readable row.
- View monthly totals.
- Paginate daily activity.
- Open day details to see the individual transactions recorded for that date.
- Edit, duplicate, or delete any local transaction or imported daily record; Undo the most recent deletion until the next transaction change or reload.
- Search by note, category, account name, card name, or date. Combine type, category, payment and statement bank filters.
- Sort days newest-first, oldest-first, or highest-spending-first.
- Export matching records to CSV, including exact amounts, category breakdowns, and notes.
- Monthly overview, ledger totals, and card spending now derive from the same effective transaction records, including edits and deletions.

### Bank accounts

- Create an account with a nickname, bank, last four or five digits if available, and two gradient colors. The Account cover preview updates while editing.
- Choose the default in **Accounts**. Each account shows recorded income, spending, and net activity for the selected month, with links to add a transaction, open account activity, or import its statement.
- Archive or restore an account with the history linked throughout. If the default is archived, an active account takes over. Account records and defaults are carried in Moneywise backups.

### 3. Cards

- Select the wallet month above the card sections. A section with one card shows recorded monthly purchases, daily-volume bars, recent entries, and an activity link. **Open card calendar** passes the chosen month to Calendar and selects the Cards filter.

- Display tracked cards in separate **Credit cards** and **Cash cards** sections. Both types support brushed metal, prism glass, and contour finishes. Each card uses a compact face with larger lettering, centered digits, and a reflective layer that follows the pointer.
- Choose gradient start and end colors, each with HEX input, presets, and RGB sliders. The gradient and finish appear in the live preview and travel with backups.
- Store a friendly card name and mock last four digits.
- Save the optional statement closing day and payment due day on a credit card or cash card. **Simulate purchase** estimates the applicable statement, billing period, and due date from the purchase or posting date. The estimate includes purchases posted on the closing day. It rolls a due day into the next month when the calculated date falls on or before the statement closes. [KBank statement definitions](https://www.kasikornbank.com/th/Download/Level4_doc/CreditCardManual.pdf)
- Hover for 160 ms to start the flip. Touch users can tap, and keyboard users can focus the card and press Enter. The separate Reveal control shows purchases below the card.
- Preview a gradient, a personal image, a studio design, or one of 56 illustrated patterns across seven issuers. Zoom and position uploads inside the frame. Each pattern is drawn from shapes, curves, textures, and lettering in `Assets/credit-card-patterns/source` while the reference images live in `Assets/Cards`. The card name and masked ending appear on the back, and the live editor previews both faces in landscape or portrait.
- Choose a translucent Mastercard, Visa, UnionPay, or JCB mark in the live preview, or select No network mark. Older cards use the original Mastercard-style mark until edited.
- Use the themed color controls in either light or dark mode; invalid HEX values prevent saving.
- View card spending by month.
- View card spending and payment dates in a calendar layout.
- Open a card's filtered transaction history from its spending chip. In Calendar, select a date to see purchases or add an expense on that day.
- View monthly recorded purchase totals, transaction counts, and the number of cards used. These represent logged purchases, not a reconciled bank statement balance.
- Due days are stored independently and clamp to the last day of shorter months; the overview lists upcoming dates from today.
- Delete a card from its editor. Its reminders stop and existing purchases keep their historical card label.

### 4. Installments

- Add, edit, and delete installment plans. Deleting a plan also removes its pin and tracked progress.
- Select a term from `1, 3, 4, 6, 10, 12, 15, 18, 24, 36 months`.
- Select a monthly interest rate from `0%, 0.59%, 0.65%, 0.69%, 0.74%`.
- Automatically calculate monthly payment without interest.
- Automatically calculate monthly payment with interest.
- Automatically calculate total payment with interest.
- Edit purchase name, original amount, term, interest rate, and status.
- Open a detailed breakdown for each plan.
- Set a first payment month, link a card, and enter payments already made.
- Use **Mark month paid** to advance progress; the plan becomes Completed after the last payment. This updates the plan tracker without automatically creating an expense.
- In **Plan appearance**, choose an outline glyph from Tech, Home, Travel, or Lifestyle. Older emoji selections display as their matching glyphs.
- Import, replace, or remove a JPEG, PNG, or WebP cover. Use the zoom slider and drag the preview or use its arrow keys to reframe the photo. The editor and saved card use the same aspect ratio. The browser saves a bounded JPEG and the zoom and position values.

### 5. Categories

- Create new categories.
- Edit category name, type, and color.
- Delete a category to remove it from new entry choices. Recorded allocations retain the label for reporting and filtering.
- Support `Expense`, `Income`, and `Both` category types.
- Reuse category colors in charts, summaries, and visual indicators.
- Add an optional starter set after a fresh start, or create categories individually.
- Renaming preserves existing transaction category displays through a saved alias map; duplicate category names are rejected.
- See each category's entry count and income/spending amount for the selected overview month. Category color editing now uses the themed HEX/preset/RGB control.

### 6. Calendar

- Switch between a month grid and a chronological agenda. Selecting a date opens a panel that slides into a separate column on the right. On phones the panel appears below the calendar. Both views remain interactive while the panel is open.
- The panel shows gross expenses, income, net cash flow, card purchases, reminders, and renewal events. Select a subscription from the grid, agenda, or panel to edit it. **Review charge** opens the occurrence workflow.
- Recorded income and spending have their own totals. Expected renewals have a separate forecast, card due dates appear as reminders, and installment estimates appear by month because the plan records a month instead of a due day.
- On a focused date, use arrows to move by days or weeks, Home and End for the week, and Page Up or Page Down for months. Enter opens the panel. Escape within Calendar closes it and returns focus to the trigger.

### 7. Subscriptions

- Add a name, amount, first charge date, frequency, category, and optional payment method. The editor supports a free trial, equal split by headcount, an inclusive last billable date, notes, and custom or default reminder timing. Pause, archive, or delete a schedule from its editor. Recorded expenses survive deletion.
- **Next charge** shows the month and day prominently. Forecasts and suggested expenses use your rounded share of a split charge. In-app reminders use the default from Settings unless the subscription overrides or disables them.
- Weekly, monthly, quarterly, and yearly forecasts use the first charge as the anchor. A schedule anchored on the 31st moves to the last day of a short month and returns to the 31st where available.
- Review the interactive 30-day forecast. From a renewal, record an expense, link an existing local expense, or skip the occurrence. A skipped occurrence can be restored. The original amount and date of a linked expense remain authoritative for the ledger.
- Enter an optional website in the subscription or installment editor to reuse its icon in Calendar, details, and search. Lookups send the hostname to Icon Horse and save a small PNG locally. A failed lookup keeps the fallback and offers a retry. [Icon Horse](https://icon.horse/)
- Month and agenda views follow patterns from Monarch and Rocket Money. Confirmation, linking, and skipping follow the scheduled-entry workflow in Actual Budget. [Monarch recurring calendar](https://help.monarch.com/hc/en-us/articles/4890751141908-Tracking-Recurring-Expenses-and-Bills) · [Rocket Money recurring views](https://help.rocketmoney.com/en/articles/3117398-where-can-i-view-my-subscriptions-and-bills) · [Actual Budget schedules](https://actualbudget.org/docs/schedules/)

### 8. Settings and accounts

- Save or load a backup, clear the open ledger, set the default subscription reminder, and open workspace preferences from Settings.
- Connect a Supabase project for email registration, sign-in, and password reset. The same project recognizes your account from different browsers. Guest and signed-in ledgers are scoped to their own browser storage. The setup guide is in [README.md](README.md#connect-your-supabase-project).

### 9. Visual experience

- A persistent desktop rail groups ledger views and management tools. On mobile, a compact header and scrollable tabs keep the active page in reach. Bookmarkable routes work with browser Back and Forward.
- Self-hosted Inter pairs a larger type scale with clear supporting labels. Directional page swipes, a moving navigation highlight, and a budget marker respond to actual navigation and values. Calm mode and system reduced motion simplify these effects.
- A localized violet and mint background drifts behind the workspace and follows a fine pointer through two springs. The theme switch uses a short reveal anchored at the switch when the browser supports View Transitions. [Apple Designing Fluid Interfaces](https://developer.apple.com/videos/play/wwdc2018/803/) · [Wix Studio loop animation](https://support.wix.com/en/article/studio-editor-adding-a-loop-animation)
- A cohesive light/dark palette, violet accents, restrained translucent header, solid readable panels, larger amounts, and stronger supporting-text contrast.
- React/TypeScript adaptation of every supplied component family; see `ASSET-INTEGRATION.md` for the source-to-feature map. Original downloads remain intact; adapted TSX components are compiled by Vite.
- Global search (Ctrl/Cmd K) groups pages and records and adds shortcuts for income, expenses, and today's Calendar. Arrow keys move through results while focus stays in the search field. A card match scrolls to the correct wallet card after that page loads. [beUI Command Palette](https://beui.dev/components/blocks/command-palette)
- The compact Overview pairs large amounts with a pointer-responsive contour background and an adjacent budget gauge. The effect uses local CSS and Motion and stays still in Calm mode. [Refero finance layouts](https://styles.refero.design/style/367c0c6e-73a7-441c-a8ff-91d139ac60dc) · [Scroll Shaders contour references](https://scrollshaders.com/) · [60fps finance motion](https://60fps.design/shots/revolut-card-ready-animation)
- An optional photographic welcome opens from the rail or workspace settings and links directly to the main workflows.
- 3D wallet flips, purchase visibility controls, and gold chip artwork. The hidden face becomes interactive only after the visible face settles.
- Product-style installment cards with saved pins, progress, edit/details, and manual payment actions.
- Numbered daily pagination and keyboard-accessible context menus for day/transaction actions.
- Themed selects with keyboard selection, type-to-find, Escape handling, and focus restoration; segmented controls retain a moving selected marker.
- Color-coded day details and category chips; a centered SVG sun/moon switch.
- Workspace name, reading density, and reduced-motion preferences persist and travel with backups.
- Motion springs and shared-layout indicators handle local interactions. GSAP handles directional navigation and staggered arrivals. The outgoing route becomes inert during the swipe. Calm pages and dialogs switch directly.

## Current implementation

The active application is **React + TypeScript + Vite**. The frontend deploys as a static site and can connect directly to a configured Supabase Auth project.

- `index.html` / `src/main.tsx` — React entry, local snapshot loading and startup error handling.
- `src/App.tsx` — responsive rail and topbar, theme, and global navigation.
- `src/components/WorkspacePages.tsx` — lazy page loading, interruptible GSAP swipes, and each page's arrival timeline.
- `src/lib/scroll.ts` — Lenis document scrolling, shared GSAP timing, and per-page ScrollTrigger reveals that clean up on exit.
- `src/pages/` — Overview, Transactions, Calendar, Cards, Subscriptions, Installments, Categories, and Settings.
- `src/auth.tsx` and `src/components/AccountSettings.tsx` — optional Supabase session, registration, sign-in, and password recovery.
- `src/context.tsx` / `src/lib/model.ts` / `src/types.ts` — typed shared store, compatible selectors, storage operations, backup validation and rollback.
- `src/lib/recurring.ts` / `src/lib/calendar.ts` / `src/lib/routes.ts` — recurrence math, calendar events, and hash routes.
- `finance-core.js` — original integer-cent math, stable transaction identities, validation, filters and CSV; shared with the original tests.
- `src/components/Dialogs.tsx` — controlled React forms and detail/search/reminder/settings dialogs.
- `src/components/ui/` — themed Radix selects/menus/dialog support and shared controls.
- `src/components/shadcnspace/` — genuine React adaptations of the supplied card, text, splash and pagination components.
- `space.css`, `src/styles.css`, `src/studio.css`, and `src/workbench.css` — shadcnspace foundation, React bindings, editorial design, and responsive workbench refinements.
- `src/components/CashFlowExplorer.tsx`, `SpendingInsights.tsx`, `Reveal.tsx` and `src/lib/charts.ts` — interactive real-data charts, proportional allocations, daily heatmap and motion boundaries.
- `src/components/OverviewTerrain.tsx`, `src/components/OverviewGuide.tsx`, and `src/overview.css` — original D3 contour artwork, editorial monthly spread, and sticky chapter navigation with previews from recorded data.
- `src/components/BalanceArtwork.tsx` and `src/lib/balance-sculpture.ts` — pointer-responsive Three.js ribbon in the optional Welcome, loaded as a separate chunk with a CSS fallback.
- `src/components/CategoryChange.tsx`, `MonthlyRecap.tsx`, and `src/lib/recap.ts` — month-over-month allocation comparison, transaction drill-through, and an in-browser PNG recap.
- `src/components/WelcomePage.tsx` / `Assets/moneywise-welcome.png` — optional photographic welcome with real workspace totals and direct page/entry actions. It is lazy-loaded and never gates startup; open Welcome on desktop or Replay welcome in the footer.
- `data.json` — unchanged published workbook snapshot, bundled as a local build asset.
- `Assets/shadcnspace asset/` — preserved original examples; see `ASSET-INTEGRATION.md`.
- `Start-Preview.ps1` / `Start-Preview.cmd` — hidden loopback-only Vite launcher with identity/runtime checks and concurrent-start protection.
- `.github/workflows/pages.yml` — lockfile installation, data tests, build, production browser tests and Pages deployment for future authorized pushes.
- `tests/model.test.ts` / `tests/charts.test.ts` / `tests/recurring.test.ts` / `tests/react-pages.cjs` — compatibility, financial visualization, recurrence math, and production workflows.
- `legacy.html` and the original JS/CSS files — retained reference implementation; not included in the production build.

Downloaded bubble/GSAP/ASCII effects and earlier CSS layers remain on disk. They are not loaded by the active React shell.

User-created changes are stored in browser `localStorage` using these keys:

- `mw-tx` — added transactions.
- `mw-tx-overrides` — edits and deletion markers for imported daily records; the published snapshot is never modified by these actions.
- `mw-cards` — added credit and cash cards.
- `mw-plans` — added installment plans.
- `mw-category-meta` — category names, types, and colors.
- `mw-card-overrides` — edits to imported card records.
- `mw-plan-overrides` — edits to imported installment records.
- `mw-theme` — selected light or dark mode.
- `mw-workspace` — workspace mode (`workbook` or `fresh`), fresh-start timestamp, profile name, reading density, motion and sound preferences, and pinned installment IDs. It travels with backups so a fresh ledger restores in fresh mode.
- `mw-budgets` — spending limit keyed by month.
- `mw-category-aliases` — persistent category rename mappings used when displaying and exporting earlier records.
- `mw-subscriptions` — optional recurring plans, their statuses, and skipped dates. A recorded renewal link is part of its transaction in `mw-tx`.

The application does not currently write changes back to the source Excel workbook.

For local Windows development, double-click `Start-Preview.cmd` to start or reuse the preview at `http://localhost:8766/`. `Start-Preview.ps1` uses installed Node.js or the bundled Codex Node runtime and starts the local Vite CLI. Run `pnpm install --frozen-lockfile` once before launching. The **Moneywise Local Preview** shortcut, installed by `Set-PreviewStartup.ps1`, runs the same quiet launcher at Windows sign-in. Run the installer with `-Remove` to disable startup for this account.

Use **Settings → Data & backups → Save data** to export a portable `savedata.js` backup. **Load data** imports it after confirmation and replaces the open browser ledger. The app reads the data-only JavaScript wrapper as text. When the browser supports a save picker, it can prompt for the destination. Otherwise it uses the browser's download folder.

Exports use the v2 data-only JavaScript wrapper and include workspace mode, budgets, category aliases, transaction overrides, and subscriptions. Earlier v1 and v2 backups restore with an empty tracker if the subscription key is absent. V1 defaults to workbook mode if workspace settings are absent. Import checks the wrapper against the payload version, validates before writing, and attempts rollback if storage fails. Use CSV for spreadsheets and Save data for restorable backups.

Imported transaction IDs use the source date plus its occurrence on that date. Local legacy entries receive index-based IDs that are persisted before mutation. Keep the source snapshot stable: changing the ordering of multiple source rows on the same date requires an explicit ID migration.

## Completed issues and solutions

### Statement import and bank totals

The importer reads local files, including password-protected text PDFs, and supports Thai and English transaction columns and Buddhist-era dates. The editor allows a choice of worksheet, date format, deposit and withdrawal columns, or a signed amount column. Running balances help identify questionable rows. PDF recognition uses text positions and table headings. CSV or XLSX is suitable for scanning-only PDFs and unfamiliar formats. [KBank sample statement](https://www.kasikornbank.com/en/personal/Digital-banking/statement/Documents/eStatement-Current_Portrait_Edm_EN.pdf) · [SCB historical statement guide](https://www.scb.co.th/getmedia/32601a9d-2b8b-45c7-91cf-a4966c14f5bf/account-summary-historical-statement.pdf)

The ledger writes the selected rows in a batch. Each row has a bank label, an optional four-digit account ending, and a fingerprint so a second import can identify matching rows. Transfers can be excluded in the preview. The bank filter and monthly summaries use these same saved transactions.

### Monthly story, payment timeline, and card artwork

The sticky Overview preview changes through cash flow, spending, activity, and upcoming dates. ScrollTrigger separates the spending ribbons by proportion, and named categories link to their matching transactions in the selected month. The 30-day timeline uses the same renewal and due-day rules as Calendar. It totals scheduled renewal shares and links each event to its date and filter.

The Wallet and its editor share the same card face. Four studio designs ship in `Assets/card-art/` and 56 illustrated issuer patterns ship in `Assets/credit-card-patterns/`. A saved card stores a stable artwork ID or a compressed local upload with its framing. Each issuer pattern defines its own placement for the chip and card details. The studio styles link to their design references. [KBank PLUSTINUM](https://www.kasikornbank.com/th/personal/creditcard/pages/plustinum.aspx) · [SCB PLANET](https://www.scb.co.th/th/personal-banking/cards/prepaid-cards/planet-scb-card) · [Krungsri NOW Platinum](https://www.krungsricard.com/th/product/creditcard/now) · [KTC JCB Platinum](https://www.ktc.co.th/credit-card/generic/ktc-jcb-platinum)

### Smooth document scrolling and section reveals

Lenis eases wheel input on the main document and follows the same animation clock as GSAP. Page and report jumps use the scroll controller so they can take over from an in-progress glide. ScrollTrigger reveals sections as they enter the viewport and links Overview's contours to scroll position. Nested lists, menus, editors, and touch gestures scroll natively. Calm and system reduced motion disable the new effects. [Lenis integration](https://github.com/darkroomengineering/lenis#gsap-scrolltrigger) · [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)

### Editorial overview and scroll-led previews

The monthly balance, budget and installments share an outlined grid over original topographic lines. GSAP reveals page titles after a swipe, and Overview's contour drifts as you scroll. The report index uses native sticky positioning. As you scroll, its preview switches between monthly net, category allocations, and the days with the most records. Each chapter has a stationary scroll target so its heading stays visible as the content animates. The index is the compact version of the layout on narrower screens. [Abatable](https://abatable.com/) · [Abatable design case study](https://www.ethansuero.com/work/abatable/)

### Visual hierarchy, category comparisons, and monthly recap

Overview now gives monthly balance its own reading space and puts budget and installment amounts in a separate strip. The Three.js ribbon follows spring-driven cursor input, and a CSS illustration covers small screens, unavailable WebGL, and reduced motion. Navigation and scroll reveals leave content readable during short transitions. Cards reuse their reflection springs for a small perspective tilt.

The category mosaic uses D3's squarified treemap. Compare aligns category allocations by identity across the selected and preceding calendar months, keeps real categories separate from unallocated spending, and drills into the matching month in Transactions. The recap uses the same recorded data as Overview and renders a local PNG. The optional save chime is stored in workspace preferences and plays after the record saves. [D3 hierarchy](https://github.com/d3/d3-hierarchy) · [Three.js](https://github.com/mrdoob/three.js) · [LottieFiles motion design](https://github.com/LottieFiles/motion-design-skill)

### Record removal, calendar layout, and account setup

Editors now confirm deletions and remove the record from future choices and schedules. The ledger retains the amounts and names needed to read historical transactions. Deleting a schedule detaches the renewal link from each recorded expense. Deleting a workbook card or plan records its removal in the workspace so the bundled snapshot does not reintroduce it.

The Calendar previously opened day information in a modal covering the grid. The day panel now uses its own layout column or a stacked region, so the grid, filters, and agenda remain usable. The main subscription links open their editors while the occurrence actions remain available through **Review charge**.

Settings now owns backup, reset, preferences, and account actions. The hosted identity provider supplies cross-device credentials. Workspace data remains local, scoped by the signed-in user, and transfers through backups.

### Overview and search took extra steps

The separate overview heading and tall budget illustration pushed the charts down the page. Month controls now share the heading, and the budget gauge sits beside the balance. The new pace view compares equal elapsed periods using the ledger's existing daily totals. Wallet search now hands the target card to the Cards page, so the scroll happens after the card renders even on the first visit.

### Card clipping and browser-styled inputs

The card back was fixed to the face aspect ratio, and the magnetic stripe, margins, details, and actions exceeded that height. At 320 px, the action row extended 45 px beyond the clipped face. The back now lays out its details and actions together and gives narrow cards enough height for both controls.

Date and month popups now use the same light and dark tokens as the editor. They support keyboard grid navigation and return focus to the field's trigger. The due-day and paid-count arrows use themed buttons, and the search box and color editors use the app's surfaces and focus styles. [Radix Popover](https://www.radix-ui.com/primitives/docs/components/popover) · [WAI-ARIA date-picker interaction](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)

Card marks, plan emoji, and cover photos are optional fields in the existing card and plan records. Plan progress preserves artwork, and Save data includes it alongside the other ledger values. Cover import resizes images in the browser and accepts local raster photo files.

### Wallet rows and sliding highlights

At 768 px, the wallet list had 200 px of content in a 140 px scroll area. The third row's bounds extended beneath the activity link while the row itself was clipped. All three rows now fit in the normal flow. The moving selection highlight also intercepted an adjacent Calendar tab at mid-transition. The shared selection marker now sits behind every label and ignores pointer input.

### Local preview readiness on 2026-11-09

**Summary.** Localhost was unreachable when port 8766 had no listener. The launcher restarted Vite on the same port, then reported a false failure during its runtime check. The fix on `main` makes startup wait for the Vite client to become ready.

**Symptom.** Requests to `localhost:8766` and `127.0.0.1:8766` timed out. The launcher then reported `Port 8766 is not serving the Vite development runtime` while the new Node process was listening. Follow-up requests returned HTTP 200 for the page and JavaScript for `/@vite/client`. The reason the original listener stopped is unknown.

**Root cause.** `Test-MoneywisePreview` accepted the Moneywise HTML, then classified every exception from its two-second `/@vite/client` probe as an incompatible server. A temporary delay in serving the module could therefore fail the Codex hook even after Vite had bound the correct port. Earlier startup coverage checked immediate readiness and unrelated occupied ports. It lacked a response that first timed out and then succeeded.

**Fix.** `Start-Preview.ps1` checks for a loopback listener before launching. Once the port is open, it verifies the HTML and Vite runtime, retrying transient runtime failures within a 35-second readiness window. It rejects conflicting servers and keeps the existing mutex and detached Windows launch.

**Validation.** `node tests/preview-startup.cjs` delays the first runtime response past the probe timeout and checks that a later JavaScript response succeeds. The same suite verifies a real cold Vite start, quiet exit, reuse, simultaneous invocations, and unrelated-port refusal. The live preview at `http://localhost:8766/` returned HTTP 200.

### Workbench layout at narrow widths

The new Overview placed card spending beside recent activity. The original full-width card row reserved more column space than its new panel provided and overflowed at tablet widths. The row now fits the name and amount on one line and gives the spending bar its own line. The budget ring and its marker share the same spring value so the marker follows the end of the arc. The production browser suite checks both layout and marker placement.

### Wallet actions during a card flip

During the 3D rotation, Edge sometimes delivered a click to the rotating surface even when `elementFromPoint` returned the back-face button. The wallet now unlocks a face's controls after applying the final rotation. The browser suite checks the transform at the moment the back becomes interactive and then opens the card's filtered activity. Focused checks also covered rapid reversals and reduced motion.

### Issue: Equal visual weight and basic charts made the workspace harder to scan

Solution (2026-10-21 interface refinement):

- Applied `frontend-skill` to flatten routine dashboard containers, strengthen type hierarchy, and separate operating information from the optional welcome. `apple-design` informed immediate press feedback, interruptible springs, section reveals, scroll progress and cursor-responsive wallet lighting.
- Rebuilt cash flow as bar/area exploration. Category mosaic/ring views preserve exact allocations; excess allocations and unallocated residuals are explained rather than silently changing totals. The heatmap derives every date from the selected local month.
- Added exact-value, keyboard and day/category navigation paths alongside the charts. User-selected tile colors choose light/dark text by luminance. Sparse wallets show real activity beside the card.
- Created a local, original welcome photograph with the built-in image generator. The full-bleed welcome has an explicit close action, keyboard focus handling, actual workspace totals and page/entry actions. No artificial loading timer or new persistence key was introduced.
- Preserved all financial workflows, all eleven storage keys, workbook/fresh mode, IDs, backups, and the existing model and finance core. See `UI-DIRECTION.md` for design rationale and the exact image prompt.

### Issue: Migrating the framework must not lose existing finance data or workflows

Solution (2026-10-21 React migration):

- Rebuilt all five pages as controlled React/TypeScript components using Vite, Motion, Lucide and Radix. Supplied shadcnspace examples now inform genuine TSX components rather than only a native-JS adaptation.
- Kept all eleven storage keys, stable imported/local IDs, fresh/workbook mode, aliases, budgets, gradients, pins, preferences and strict v1/v2 backup compatibility. No automatic rewrite or clearing occurs on startup.
- Retained the original calculation core and source snapshot, plus `legacy.html` for reference. Existing unrelated worktree changes were preserved.
- Added a typed transactional external store, rollback checks, lazy page chunks, explicit input validation and portable data-only backup restore.
- Scoped motion so ongoing decoration cannot retain an old route. Full-motion pages spring into place; calm pages/dialogs switch directly. Menus, card flips, charts and active navigation have independent lifecycles.
- Updated the same-origin port-8766 preview launcher from Python to Vite, keeping the existing Codex hook command/trust requirement.
- Added production workflow tests for every page, existing backups and GitHub Pages subpath assets. See `MIGRATION.md` and `MIGRATION-TEST-LOG.md` for safeguards and test evidence.
- Added a Pages build workflow and instructions. No GitHub push, deployment or account setting was changed.


### Issue: Reopening the Codex project still required manually restarting localhost

Solution (2026-10-21):

- Added a project-local `SessionStart` hook for `startup`/`resume` at `D:\Money Income and Expense Personal\.codex\hooks.json`, matching the saved Codex project's parent-folder root.
- The hook runs `IncomeExpenseAnalyzer\Start-Preview.ps1 -Quiet` through Windows PowerShell, with a 45-second timeout. The launcher checks the actual served application and reuses a healthy preview rather than opening another server.
- Added the optional `-Quiet` switch for non-interactive startup; normal manual launcher messages remain unchanged. The server stays loopback-only on port 8766.
- Hook trust is a required one-time user action; no trust bypass, Windows startup entry, recurring automation, or global hook was installed. A session start/resume is the trigger, not every project-name click.
- The hook configuration is outside the Git repository because Codex opens the parent directory. Moving the project requires updating its absolute launcher path.
- Startup testing reproduced a restricted Windows CIM/network-listener query returning Access denied while HTTP 200 and netstat confirmed an existing preview. The previous SilentlyContinue behavior treated that as an absent listener and could start a duplicate. HTTP identity/readiness checks and a per-port mutex replace that query.
- The hidden server now launches with ShellExecute so it does not retain the hook's output pipes after the launcher finishes. Existing servers and unrelated occupied ports are not stopped or replaced.
- `node tests/preview-startup.cjs` passed using the actual hook command and temporary ports: cold start, quiet output/closed pipes, correct source folder, repeated/concurrent reuse, and unrelated-port safety. Only test-owned processes were cleaned up; the normal port-8766 preview remained available.
- Automatic lifecycle dispatch still requires the user to trust the hook and reopen/resume the chat. It has not been claimed as verified before that approval.

### Issue: Supplied shadcnspace assets use a different framework

Solution (2026-10-19 redesign):

- Inspected the TSX imports and adapted each component family into the static application instead of introducing an incomplete React dependency graph.
- Rebuilt all five page surfaces and the shell with one design system while retaining financial calculations, state keys, data-only backup validation, fresh mode, and existing form workflows.
- Recast unrelated place, event, product, and sign-in demos as budget, due-date, installment, and local personalization interfaces.
- Removed the old runtime search-shortcut conflict so the topbar opens one global search dialog. Updated card activity tests to flip before accessing the intentionally hidden back face.
- Updated the preview launcher's page identification so the new document title is accepted without weakening the check to an arbitrary HTTP 200.
- Added a dedicated isolated interaction suite for the redesign; original finance/workflow suites remain active.

### Issue: Old workbook data returned when trying to start a real personal ledger

Solution (2026-10-19):

- Added a Clear data control in the header and Settings, with an optional backup action and typed CLEAR confirmation.
- Reset transactions, both card types, plans, categories, budgets, rename aliases, and overrides together; keep the selected theme and unrelated site storage.
- Store a persistent fresh-workspace mode so imported records, cards, plans, categories, and payment schedules remain excluded after reload.
- Include the mode in v2 backups and support explicit restoration of earlier v1 workbook-based backups.
- Added fresh-workspace empty states and opt-in starter categories; no previous records are fabricated or carried into the fresh ledger.

### Issue: Day-to-day workflows and text were too hard to follow

Solution (2026-10-19):

- Renamed the navigation item to Cards and enlarged the heading, amount, form, and detail typography.
- Added quick income/expense entry, month navigation, monthly budgets, live card activity, recent entries, and upcoming due reminders.
- Added calendar entry/detail actions and short-month due-day handling.
- Added installment start month, card association, manual progress, and remaining-payment detail. Progress changes do not duplicate transaction spending.
- Resolved category renames on existing entries and added category usage totals and duplicate-name checks.
- Kept the imported-history section open across chart-mode changes and limited browser test animation waits to visible running animations.

### Issue: The card wallet needed to distinguish cash cards from credit cards

Solution (2026-10-14):

- Kept the existing cards in a dedicated Credit cards section and added a Cash cards section below it.
- Added a type field in the shared add/edit form; existing cards default to credit cards.
- Kept the circular appearance for credit cards and added angular polygon facets to cash cards.
- Added independent gradient start and end colors with HEX entry, presets, and RGB controls. The preview tracks both colors and the card type. Card records and portable backups retain the new fields.

### Issue: The local preview server stopped between sessions

Solution (2026-10-14):

- Added a double-click Windows launcher that reuses an active Moneywise preview or starts one from the repository folder on port 8766.
- The launcher checks that the page responds and reports if another app is serving on that port.
- Added the local run instructions to the README. Starting this local preview does not publish updates to GitHub Pages.

### Issue: Controls and active views were visually inconsistent

Solution (2026-10-13 UI pass):

- Enhanced every single-choice select with a themed menu while retaining its underlying value and existing form events.
- Added keyboard menu controls and focus restoration, and kept Escape within an open menu from also closing its parent dialog.
- Added a moving selection marker and explicit active styling to daily/monthly and card-chart view selectors.
- Replaced the loaded theme-switch asset with a small SVG-based switch; the downloaded asset remains in Assets as a reference.
- Added colored transaction symbols, category chips, amount badges, and accent borders.
- Made navigation sticky and animated chart bars/lines on entering view, with 35ms staggering capped at 245ms plus a 60ms lead-in. Reduced-motion preferences show the chart immediately.

### Issue: New entries did not update all summaries or appear in month selectors

Solution (2026-10-13):

- Added one effective ledger combining the workbook snapshot, transaction overrides, and local entries.
- Overview income/spending, daily totals, monthly totals, and the activity chart now read that ledger instead of cached workbook monthly summaries.
- Month choices include source months, user-entry months, and the current month. Saving an entry selects its month and clears filters so it can be found immediately.
- Added regression checks that reconcile the unedited ledger to the original workbook month totals.

### Issue: Managing saved transactions required too much manual work

Solution (2026-10-13):

- Added edit, duplicate, confirmed deletion, and Undo in the daily detail workflow.
- Preserved imported multi-category daily records through an aggregate editor.
- Added filters, sorting, exact totals, and CSV export across all matching pages.
- Included workbook edits in portable backups while accepting older backups without the new field.
- Added storage-failure rollback checks and keyboard focus containment in dialogs.

### Issue: Navigation disappeared on small screens

Solution (2026-10-13):

- Retained the existing navigation as a horizontally scrollable row on phones.
- Made new filters and toolbar controls wrap at narrow widths.
- Verified the ledger at 390px width without page-level horizontal overflow.

### Issue: The original spreadsheet is useful for history but not for daily review

Solution:

- Workbook data was converted into `data.json` for fast browser loading.
- The original workbook remains the source reference.
- The interface summarizes records by day and month instead of showing a long raw spreadsheet-style list.

### Issue: Transaction lists become difficult to scan

Solution:

- Added a daily ledger with one row per active day.
- Added daily category bars, income, spending, net value, and entry count.
- Added pagination and a month-total view.
- Added a day-details modal for individual transactions.

### Issue: Credit-card records need a stronger visual identity

Solution:

- Added editable card names, mock last four digits, colors, status, and due day.
- Added a live card preview in the add/edit form.
- Added color-coded calendar events and monthly card summaries.
- Added separate cash-card styling and editable two-color gradients in the 2026-10-14 wallet update.

### Issue: Installment payments need to be recalculated consistently

Solution:

- Centralized the calculation in `calcPlan()`.
- Added fixed term and interest-rate dropdown lists.
- Recalculate payment values while editing the form.
- Show both interest-free and interest-inclusive values in the detail modal.

The current formula is flat monthly interest:

```text
monthly without interest = original amount / term
monthly interest = original amount × interest rate / 100
monthly with interest = monthly without interest + monthly interest
total with interest = monthly with interest × term
```

### Issue: Categories need to be visually meaningful

Solution:

- Added editable category metadata.
- Added type selection for expense, income, or both.
- Added a color picker.
- Reused category colors in summaries and category tiles.

### Issue: Dark mode left some controls and dialogs too bright

Solution:

- Added explicit dark theme variables and overrides.
- Updated modal surfaces, buttons, native select options, calendar days, pagination controls, category tiles, and detail surfaces.
- Added `color-scheme: dark` behavior for native controls.

### Issue: Simple modal transitions did not match the rest of the interface

Solution:

- Added trigger-origin modal motion using CSS variables.
- Added open and closing states instead of removing the modal immediately.
- Added Escape-to-close, backdrop close, focus restoration, and initial focus.
- Added route transitions and card hover tilt using compositor-friendly transforms where possible.

### Issue: Liquid-glass styling can reduce readability

Solution:

- Applied glass treatment mainly to cards, sidebar, dialogs, controls, calendar cells, and category surfaces.
- Kept the data surfaces opaque enough to preserve contrast.
- Added reduced-transparency fallback styles.

### Issue: The downloaded bubble demo changes the whole document background

Solution:

- Loaded only the original `movingbubbles.js` asset.
- Did not load the demo stylesheet, which would change the document stacking model.
- Added `bubble-background.css` to place bubbles behind the app shell.
- Reduced density, speed, saturation, and opacity for financial-data readability.
- Disabled the background when the user prefers reduced motion.
- Set `pointer-events: none` so the layer cannot block application controls.

### Issue: The glass surfaces and page changes could feel more responsive to the pointer

Solution:

- Added a low-intensity cursor spotlight to cards, category tiles, ledger rows, calendar days, and credit cards.
- Added GSAP transitions that briefly move and fade outgoing page content while the next view materializes.
- Added a small, softly lit ambient orb near the header; it moves with a restrained, looping GSAP animation.
- Added a one-pass reflective sweep across the card face, a brief chip glint, and gentle movement in the card’s existing highlight when hovered.
- Added the ASCII Glitch Ripple effect to the brand wordmark only, keeping finance labels and amounts stable.
- Disabled the ASCII effect and ambient motion when reduced motion is requested; the spotlight is disabled on touch-oriented devices.

### Issue: The project needs to be publishable as a repository

Solution:

- The working application is inside the `IncomeExpenseAnalyzer` repository.
- Added a repository README with local run and GitHub Pages instructions.
- Added this project document for future development context.

## Known limitations and open issues

### Workbook rows are daily aggregates, not receipts

Editing now supports imported records, but cannot recover individual receipts that the workbook never recorded. The editor explicitly preserves separate income, total spending, and all category allocations. Filters match whole records rather than splitting their amounts. The details screen explains this behavior.

### Monthly activity chart

The overview uses grouped income/spending bars or bounded smooth areas for up to six available months and a daily view for the selected month. A single available month uses an exact two-bar comparison. Pointer/touch exploration and a keyboard range control update an exact readout; the totals table, period button and month links retain drill-through. New-entry months and the current month are selectable. Historical missing months are not fabricated; the daily chart explicitly shows zero where no spending/income is recorded. Category mosaic/ring and spending heatmap views use the same ledger.

### Card-payment overview comparisons

- Compare cards for one payment month using a ranked bar chart.
- Compare all card payments over 6 months, 12 months, or all available months.
- Compare manually selected cards over time with a configurable display limit, defaulting to four.
- Keep workbook payment totals distinct from purchases tagged to a card in the transaction ledger.

### Data persistence is browser-local only

Data created in the app is stored in `localStorage`. It is not synchronized across browsers, devices, or GitHub Pages deployments.

Fresh mode excludes the snapshot from the current ledger; it does not delete `data.json` from the repository or published site. Browser storage is also specific to the site's origin: localhost and GitHub Pages have separate workspaces. Use Save data / Load data to move the current workspace between them.

Recommended next step:

- Continue using Save data / Load data for restorable backups and CSV for spreadsheet analysis.
- Consider a backend only after the data model and privacy requirements are clear.

### Search and settings scope

Header search and Ctrl/Cmd K search pages, transactions, cards, subscriptions, plans, and categories. A transaction result opens the selected day in the ledger. Workspace preferences provide a local name, comfortable or compact density, and fluid or calm motion. Settings groups account access, backup and reset controls, and preferences.

### Other workflows still need a dedicated pass

- Category renaming now resolves through a saved alias map; a future Excel re-export would need to apply that map to source cells.
- Card due-day reminders support short months. Bank and card statements can be imported. Calculation of a live outstanding balance and reconciliation of repayments and refunds are future work.
- Subscription schedules are local forecasts. You confirm each charge before it becomes an expense. Bank feeds, reconciliation, and multi-device sync are outside the current workspace.
- Installment progress is manual and separate from transaction entries; first-month schedules are planning information rather than proof of payment.
- Transaction, card, plan, category, subscription, budget, and reset writes use snapshot and rollback handling. Browser storage remains subject to clearing and available space.

### Static hosting now requires a build

React/TypeScript are compiled by Vite to `dist/`. Run `pnpm build` before static hosting; do not publish raw `src/main.tsx` using the former branch-root Pages setting. The prepared workflow requires GitHub Pages Source = GitHub Actions. No live GitHub setting or deployment was changed during migration.

Runtime dependencies are bundled locally. Optional Supabase Auth serves account identity. Financial records use browser storage and portable backups.

### Bubble asset licensing

The animated bubble source is GPL-2.0. The original source and license are retained under `Assets/JS-Animated-Bubbles-Background-master/`.

Before distributing a future proprietary or differently licensed version, replace the asset with an independently implemented background or confirm the licensing requirements for the whole distribution.

The supplied ASCII Glitch Ripple folder does not contain a separate license or attribution file. Confirm its source and distribution terms before publishing the repository. It is retained as a reference and is not loaded by the current shell.

## Validation completed

### 2026-12-01 Illustrated card patterns

- Recreated 56 separate Canvas illustrations across seven issuers. Each catalog entry links to the supplied reference and defines its own card-detail layout. The illustration source lives beside the generated WebPs.
- Compared the illustrations with the supplied assets and checked that all 56 distinct WebPs ship in the production build. Inspected the landscape and portrait cards with sample nicknames and numbers in the local wallet.
- The production build, **74 data checks**, and **52 browser scenarios** passed. The wallet tests verify editable digits and network marks over the same pattern, portrait flips, saved artwork IDs, and custom uploads.

### 2026-11-25 Bank accounts, card artwork, and statement routing

- The production build, **74 data checks**, **52 browser scenarios across nine pages**, and simulated sign-in flow passed.
- Checked all 56 optimized WebP faces against the supplied reference set. The browser test checks the issuer filter, portrait proportions, and artwork persistence.
- Verified that the default account preselects on new transactions, older records keep their prior payment method, and an archived account retains its history after reload and backup.
- Tested a password-protected bank PDF and a synthetic card PDF. The previews verified account deposits and withdrawals, rejected a card statement aimed at a bank account or mismatched card, excluded card adjustments, and prevented duplicate imports.

### 2026-11-22 Statement import and bank totals

- The production build, **69 data checks**, **49 production-browser scenarios**, and simulated account flow passed. The old ledger and backup scenarios passed across all eight pages.
- Synthetic files verified Thai CSV dates, a password-protected PDF, and a multi-sheet workbook. Browser checks covered the preview totals, optional transfer exclusion, duplicate detection, bank filtering, and the ledger before and after confirmation.
- Data checks covered balance reconciliation, source metadata in backups, and an invalid row leaving the batch unsaved. Reviewed the local preview with sample records in light desktop and dark mobile layouts.

### 2026-11-18 Monthly story, payment timeline, and card artwork

- The production build, **61 data checks**, **47 production-browser scenarios**, and simulated account flow passed. The browser suite covered all eight pages, legacy records, backup restore, and GitHub Pages paths.
- Verified scroll-driven spending ribbons, category links to Transactions, and keyboard navigation on the 30-day timeline at 320 px. A separate date-range check covered three calendar months, split renewal charges, and short-month card dates.
- Verified live catalog and upload previews, image framing after reload, and artwork in backups. The payment-history card picker expands in the report so the comparison totals remain reachable.

### 2026-11-17 Lenis and ScrollTrigger

- The production build, **59 data checks**, **45 production-browser scenarios**, and simulated Supabase account flow passed. The browser suite verified all eight pages, existing ledgers, and backup restore.
- The new checks sampled intermediate wheel positions, verified that the Overview contours follow scroll, and watched ledger rows reveal and clear their animation styles. Welcome kept its own scroll position, and a live reduced-motion change restored native page scrolling.
- Separate browser checks verified native touch scrolling at 390 px and independent wheel scrolling inside the transaction editor's allocation list.

### 2026-11-17 Editorial overview and chapter navigation

- The production build, **59 data checks**, and **43 production-browser scenarios** passed. The chapter test checks preview changes during native scrolling, keyboard focus, the report position below sticky controls at 320 pixels, and static contour artwork in reduced motion.
- Reviewed the Overview in both themes at desktop and narrow widths. The simulated Supabase account flow and the existing navigation swipes across all eight pages passed.

### 2026-11-16 Directional page transitions

- **42 production-browser scenarios** passed. The new check sampled animation frames across all eight routes at 320 pixels. It verified both swipe directions, staggered calendar weeks, a reversed swipe, a single mounted route, and immediate switching with reduced motion.
- A separate browser run verified that a keyboard drill-through focuses the new page heading and captured the swipes with sample ledger data. The production build, **59 data checks**, and the simulated account flow also passed.

### 2026-11-16 Overview, motion, and exports

- **59 data and calculation checks** passed, including separate identities for named categories and unallocated spending, exact monthly recap totals, and backup round-trips with the optional sound preference.
- **41 production-browser scenarios** passed across the eight pages. New scenarios cover category comparison and drill-through at 320 pixels, a valid 1200 × 1080 PNG download and reduced motion, and successful-save sound feedback.
- Verified the WebGL fallback with a refused context and a failed renderer download. The CSS artwork and monthly recap remained available in both cases.

### 2026-11-12 Settings, records, Calendar, and statement simulator

- The production build and **57 data checks** passed. The suite covers deletion with history retained, backup restore, reminder windows, split amounts, and statement cutoffs across month ends and year boundaries.
- **38 production-browser scenarios** verified all eight pages. New checks covered every record deletion, the inline Calendar and direct subscription links, the statement simulator, subscription settings, and the backup controls under Settings.
- The account suite passed registration, PKCE confirmation and recovery, sign-in across two disposable browser profiles, and local workspace separation against a simulated Supabase service. Live registration awaits the project's URL and publishable key.

### 2026-11-11 Overview and command palette

- The production build and **48 data checks** passed. Spending pace reconciles recorded amounts, leap-month dates, shorter-month comparisons, and missing history.
- **35 production-browser scenarios** covered all seven pages, saved data, and backup compatibility. Added checks for exact day comparison and drill-through at 320 px, keyboard focus in the command palette, and opening a wallet card before its page has loaded. The nested menu check waits for the menu to close and verifies that the day dialog stays open.
- Checked the updated Overview and palette in both themes. A separate live preview check verified touch scrubbing at 320 px and that system reduced motion disables the contour movement.

### 2026-11-10 cover framing, glyphs, and website icons

- The production build and **46 data checks** passed. Plan progress and backup restore preserve cover framing and saved icons. Existing emoji selections map to glyphs.
- **33 browser scenarios** passed. The suite checked drag and keyboard cover framing, hover and keyboard flipping, touchscreen taps, and favicon reuse in Calendar, forecasts, and search. A separate local browser check fetched the actual YouTube icon and verified that the saved cover and icon reopened without a second lookup.

### 2026-11-10 card and installment appearance

- The production build and **45 data checks** passed. Backup round-trip and installment progress preserve the network, emoji, and cover fields.
- **31 browser scenarios** passed. The wallet actions fit and remain clickable at 320 px. The date and month pickers work inside the editor with arrow keys and nested Escape. The photo workflow verifies file type, resizing, preview before save, reload, and removal independently per plan.
- Inspected light and dark previews for the themed controls and the photo editor. The normal preview responds at `http://localhost:8766/`.

### 2026-11-10 Windows sign-in and interface motion

- Windows lists **Moneywise Local Preview** in the current user's Startup folder. Its shortcut points to the quiet launcher in this repository. The launcher and its cold-start, reuse, readiness, and port-ownership tests passed. Live localhost and Vite runtime returned HTTP 200. The Windows sign-in event itself was outside this verification.
- `pnpm test` passed **44 data and calculation checks**. Strict TypeScript and the production build passed.
- `pnpm test:pages` passed **29 browser scenarios**. Tests cover exact day totals, drawer keyboard focus and date navigation, per-card and renewal details, the 320 px drawer, pointer-driven ambience, reduced motion, and unclipped wallet rows at tablet width. Synthetic browser profiles verified that opening and inspecting the drawer leaves ledger storage intact.

### 2026-11-09 workbench and preview readiness

- `pnpm test` passed **44 data and calculation checks**, including short months, leap years, preserved renewal history, duplicate prevention, and existing backup formats.
- `pnpm build` passed strict TypeScript and the production Vite build. The self-hosted Inter font and all seven lazy-loaded pages resolve under the GitHub Pages subpath.
- `pnpm test:pages` passed **28 production-browser scenarios**. Coverage includes Calendar keyboard navigation and browser history, subscription recording and linking, skip and restore, theme and reduced motion, existing CRUD and backups, and rich layouts at 320, 390, and 768 px.
- `node tests/preview-startup.cjs` passed with a delayed Vite response, real cold start, reuse, concurrent launches, and unrelated-port refusal. The normal preview remains at `http://localhost:8766/`.
- Browser tests used disposable profiles with sample data. Checked screenshots include light and dark Overview, the Cards wallet, desktop and phone Calendar, and Subscriptions.

### 2026-10-21 editorial UI and interactive visualization refinement

- `pnpm test`: **32 checks passed** (10 original finance-core, 16 typed model, 6 visualization checks). New checks reconcile imported/local daily and monthly values, local leap-month dates, allocation residuals/excess, proportional non-overlapping mosaic areas, and light/dark text choice for custom colors.
- `pnpm build`: strict TypeScript and production Vite build passed. The optional welcome and its original local photograph are lazy-loaded; no new dependency or persistence schema was introduced.
- `pnpm test:pages`: **26 production browser scenarios passed**. All five existing pages, editing/Undo, installments, themed controls, card gradients/flip/calendar, historical comparisons, backups/reset/import validation and storage failure remain covered. New scenarios exercise chart modes and keyboard inspection, category drill-through, heatmap details/date entry, optional welcome, focus return/trapping, empty dark state, arbitrary category colors/names, and rich-data layouts at 320/390/768 px.
- Chart and welcome exploration leave all eleven existing storage values byte-for-byte unchanged. The workbook snapshot, source Excel, finance model and core remain intact. Tests use disposable browser profiles and temporary servers; no personal browser ledger was seeded, edited, restored or cleared.
- Inspected desktop/mobile welcome, rich Overview, light/dark Overview, wallet activity and installment screenshots. Nested Select Escape exposed a timing assumption in the test's accessibility-role count; DOM/CDP evidence confirmed the app dialog stayed open. The regression now waits for popup cleanup. See `UI-DIRECTION.md` for the experiment ledger.
- Localhost remains at **http://localhost:8766/**. No commit, push or live deployment was performed.

### 2026-10-21 React / TypeScript / Vite migration

- `pnpm test`: original 10 finance-core checks plus 16 typed-model checks passed. Covers unchanged startup storage, the complete source ledger, stable IDs, v1/v2 backups, reset safety, rollback/failure warnings, category aliases, card gradients and installment math.
- `pnpm build`: strict TypeScript check and production Vite build passed. Pages are lazy-loaded and assets resolve below `/IncomeExpenseAnalyzer/`; no oversized-chunk warning remains.
- `pnpm test:pages`: **21 production browser scenarios passed** in disposable Edge profiles. All five pages, CRUD/Undo/CSV, imported aggregates, themed keyboard controls, card fronts/backs/calendar, calculator/progress/pins, category rename, budget, search, preferences, dark/light, 390/768px layouts, backup/reset/unsafe import, storage failure and rapid route switching are covered. The suite blocks external requests and checks browser runtime errors.
- Live system reduced-motion toggles now work without reload. The installed Motion hook's one-time state snapshot was replaced by a subscribed media-query signal; both directions pass the regression.
- `node tests/preview-startup.cjs`: actual existing hook command passed cold start, quiet clean exit, repeated/concurrent Vite reuse and unrelated-port safety. Hook trust/automatic session dispatch still depends on the user's Codex approval.
- The retained `legacy.html` reference passed `node tests/space-ui.cjs`; this is separate from React coverage.
- Desktop light/dark Overview, credit/cash wallet, installment cards and mobile screenshots were visually inspected. Focus restoration was checked in fluid and calm modes. `git diff --check` passed.
- The same-origin **http://localhost:8766/** preview is running Vite. The old task-owned Python preview and temporary staging servers were stopped; no ledger data or source assets were deleted.
- No normal user browser profile was used to seed, clear, import or edit data. The workbook snapshot is unchanged. No commit, push, live Pages setting change or deployment was performed.

### 2026-10-19 shadcnspace redesign

- Finance-core: 10 passing calculation/identity/validation tests.
- Existing browser-smoke and real-world suites passed against the redesigned interface, including CRUD, imported records, CSV, reset, backup restore/rollback, gradients, installment progress, keyboard menus, both themes, and mobile navigation.
- New `tests/space-ui.cjs` passed: real-data startup dismissal, local-only assets, monthly/daily chart, global search with escaped notes, day/transaction quick actions, nested Escape, numbered pages, card flip/reveal and inert hidden faces, card activity, saved pins/preferences, backup inclusion, reminders, welcome replay, and 390/768px layouts.
- Disposable browser contexts only; no live personal ledger was cleared, migrated, or seeded.
- Desktop light/dark, card wallet, installment tiles, and mobile screens were visually inspected.
- The preview launcher confirmed `http://localhost:8766/`. No GitHub commit, push, or publication was performed.

### 2026-10-19 fresh-workspace lifecycle

- `node --test tests/finance-core.test.cjs`: 10 checks passed, including reconciliation of the untouched workbook monthly totals.
- `node tests/real-world.cjs`: passed with a disposable Edge profile in Bangkok timezone. The scenario cancels/rejects reset confirmation, clears a workspace, reloads to verify no imported data returns, creates categories and both card types, records salary and expenses, renames a category, sets a budget, and tracks installment payments.
- Test values reconciled to income of ฿25,000, spending of ฿420, and card-tagged spending of ฿170. Installment progress did not change transaction spending.
- The scenario also checked short-month due dates, fresh/legacy backup restore, retained gradients and category aliases, reset rollback on a simulated storage failure, unrelated storage retention, both themes, and all five pages at mobile width.
- The normal browser profile was not used for destructive actions. Screenshots of the fresh empty state, personal overview, installment plans, and mobile categories were inspected.

### 2026-10-14 wallet update

- `node tests/browser-smoke.cjs` passed in an isolated browser: credit/cash sections, polygon cash pattern, two-color HEX and RGB editing, shorthand HEX expansion, preview updates, saved card edits, and backup restoration.
- The same run passed the existing transaction, themed dropdown, installment, theme icon, sidebar, and reduced-motion checks.
- `Start-Preview.ps1` returned HTTP 200 at `http://localhost:8766/`, and the current app script responded successfully.
- Light and dark card-editor states and the wallet sections were visually inspected.

### 2026-10-13 functionality pass

- Additional UI checks passed after the refinement: actual themed-menu selection through the finance workflow, keyboard term selection and Escape handling, installment recalculation, active view state, sun/moon centering, sidebar position while scrolling, and normal/reduced chart motion. Light/dark dropdowns and mobile transaction details were also visually inspected.

- `node --test tests/finance-core.test.cjs`: 10 passing checks, including reconciliation against every source workbook month.
- `node tests/browser-smoke.cjs`: passed in an isolated Edge session with Bangkok timezone; add/edit/reload, search/filter, delete/Undo, duplicate, imported mixed records, backup round-trip, legacy backup compatibility, storage-failure rollback, CSV download, calendar date alignment, all existing views, theme switching, and mobile navigation.
- Browser automation blocked external requests and used a fresh profile; existing personal browser storage was not touched.
- Syntax checks passed for the modified application scripts; `git diff --check` passed.
- Light-mode overview, dark-mode overview, and dark-mode mobile ledger screenshots were inspected after transitions settled.
- Workbook calendar rendering now formats local dates directly rather than converting midnight to UTC.

### Earlier visual passes

- `node --check app-v2.js` passes.
- `git diff --check` passes.
- Light mode was checked in the browser.
- Dark mode was checked in the browser.
- Bubble layering was checked: the app shell stays above the background.
- Bubble interaction was checked: `pointer-events` is disabled on the background.
- Navigation to the credit-card view was checked after the background was enabled.
- Browser console check returned no warnings or errors during the validation pass.
- Cursor spotlight and GSAP/ASCII motion enhancements have been added since the previous validation pass; they have not yet been browser-checked.

## Suggested next milestones

1. Add statement-period summaries and repayment reconciliation to Cards.
2. Add optional category budgets alongside the existing monthly budget.
3. Extend the confirmed subscription workflow to recurring income and other repeating entries.
4. Link actual installment payments to transaction entries without double-counting.
5. Decide whether the project will remain a local/GitHub Pages tool or become a synchronized multi-device application.
