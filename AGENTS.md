## File Access Boundary

- The `~/Programs/yaycsa` tree is trusted and git-backed.
- Do not read, search, edit, or write files outside `~/Programs/yaycsa` unless the user explicitly asks for it.
- This includes shell dotfiles, home directory files, sibling repos, and system files.
- If a task appears to require access outside the repo, stop and ask permission first.

## Shared Docs & Todo (git submodule: `apps/docs/`)

Architecture docs and the project todo are maintained in a git submodule (`apps/docs/`). The docs in this submodule are the **single source of truth** for architecture and feature specs.

<!--
PAUSED 2026-11-06: Joe isn't using Wally right now and plans directly in Claude Code.
The session-start pull is also blocked by the block-destructive hook. Uncomment if Wally comes back.

This repo is shared with **Wally** — Joe's OpenClaw bot (runs on Opus 4.6, accessed via Discord). Joe does a lot of YAYCSA planning with Wally, and the results get distilled into the docs here.

**On session start:** Pull latest shared docs:

    cd apps/docs && git pull origin main && cd ../..
-->

**Key locations:**

- `apps/docs/library/yaycsa/vision.md` — project vision + feature index
- `apps/docs/library/yaycsa/todo.md` — project todo / phase tracker (moved from `todos/yaycsa.md` on 2026-11-06)
- `apps/docs/library/yaycsa/design/` — product design: customer stories, sitemap, flows, sketches
- `apps/docs/library/yaycsa/features/` — feature specs (unified accounts, pricing, etc.)
- `apps/docs/library/yaycsa/plugins/` — plugin specs (offer-plugin, marketplace-plugin, inbox-manager)

Before implementing any feature, scan `apps/docs/library/yaycsa/features/` and `apps/docs/library/yaycsa/plugins/` for relevant docs and read them.

## Data Conventions

- **All DB dates/times use `timestamptz`** (Postgres timestamp with time zone), stored in UTC, always full date+time. No bare `date` or `time` types.
- **Money stored as integers in cents** (Vendure convention). `400` = $4.00.
- **Channel assignment:** Custom entities that are `ChannelAware` must be assigned to both the seller's channel AND the default (marketplace) channel. For new unsaved entities, set `entity.channels = [sellerChannel, defaultChannel]` directly — do not use `channelService.assignToCurrentChannel()` on unsaved entities.
- **Always use Vendure Admin API (not raw SQL)** for data operations — creating/updating entities, linking relations, seeding data. Vendure fires events, updates search indexes, syncs channels, and runs hooks on entity mutations. Raw SQL bypasses all of that and can leave the system in an inconsistent state.
- **Seller Admin Proxy constraint:** Vendure's SuperAdmin is only authorized in the **default channel**. Using `vendure-token` to scope Admin API requests to a seller's channel causes FORBIDDEN. All proxy queries run in the default channel and filter by `sellerId` custom field instead. Channel assignment via `assignProductsToChannel` also fails for seller channels. See `apps/docs/library/yaycsa/features/seller-admin-proxy.md` for full details.
- See `apps/docs/library/yaycsa/data-conventions.md` for full details.

**If you update docs or the todo:** edit the files but do **not** commit in the `apps/docs` submodule. Docs commits are Joe's (see Git Workflow).

## Git Workflow

Claude works on one long-lived `dev` branch. Joe owns `main`. Joe is the only person writing code for now, so there are **no feature branches** (Joe, 2026-12-20): every chunk of work goes on `dev`, and `dev` is merged into `main` locally when Joe says so.

**Claude may do this without asking:**

- Commit on `dev`. If the checkout is on another branch, switch to `dev` first (ask Joe if the working tree has uncommitted changes that aren't Claude's, so his in-progress work doesn't get swept into Claude's commits).
- Don't create new branches unless Joe asks for one.
- Stage and commit in small, logical commits with clear messages, so Joe can review commit by commit and roll back any single step.
- Bring `main` into `dev` (`git merge main` on `dev`), e.g. after Joe commits docs on `main`, so `dev` stays the full picture.

**Claude may do this only when Joe asks in the current chat:**

- Merge `dev` into `main`, locally (Joe, 2026-12-20). First merge `main` into `dev` and run the full test suite on `dev`, then on `main` run `git merge --ff-only dev`, so `main` lands exactly on `dev` with no extra merge commit. The hook allows `git merge dev` on `main` and no other merge there.

**Joe only:**

- **Pushing anything to GitHub** (Joe, 2026-12-20): `git push` of any branch, and `gh pr create`. The hook and `settings.local.json` deny both.
- Committing directly on `main`, and merging anything but `dev` into it.
- Anything that rewrites history or throws away work: force-push, rebase, reset to another commit, `commit --amend`, deleting branches or tags, `git clean -f`, discarding uncommitted changes (`checkout -- …`, `restore`), dropping stashes.
- Commits in the `apps/docs` submodule. Claude edits docs and leaves them uncommitted.

**Enforcement:** `~/.claude/hooks/block-destructive.py` (a PreToolUse hook) blocks the Joe-only actions, and `.claude/settings.local.json` has the matching allow / ask / deny rules. If the hook blocks a command, stop and tell Joe. Don't look for a workaround.

- The hook allows plain `rm` only when every target is inside `/tmp` (which holds Claude's scratchpad), and `git rm` without `-f` outside `apps/docs`. Any other `rm` is blocked.
- A git command the hook can't parse (nested quotes, `$(...)`) prompts Joe instead of being blocked. Keep commands short and simple so they parse and match the allowlist.
- `.claude/settings.json` (shared, committed) holds a small read-only allowlist: `npm ls`, `npm run check`, `npx prettier --check .`, `npx playwright test`, and the Svelte MCP docs/autofixer tools.

## Plan Library

When asked to "save this plan" or "save to plan library", save the current plan as a formatted markdown file to library/yaycsa/plans/<descriptive-name>.md in the apps/docs submodule. don't commit or push, but instead prompt me by saying "plan is locally saved to the plan library - feel free to commit and push."

## Storefront Component Conventions

Components live in `apps/storefront/src/lib/components/` and follow a consistent naming pattern.

**The old design is archived** (2026-11-21) at `src/lib/old/components/`, `src/routes/old/` (served at `/old/…`) and `tests/old/`. **New code never imports from `old/`.** To reuse something, copy it over deliberately and rework it. The data layer (`src/lib/api`, `src/lib/utils`, hooks) is shared and imports nothing from `old/`.

### Filesystem naming

- **Use lowercase kebab-case for component directories and component filenames.**
- Do **not** create camelCase or PascalCase component directories/files.
- Standard structure: `<category>/<component-name>/<component-name>.svelte` with an `index.ts` barrel export.

Examples:
- `bits-shadcn/button/button.svelte` + `bits-shadcn/button/index.ts` (generated by the shadcn-svelte CLI)
- `blocks/product-list-row-fields/product-list-row-fields.svelte` + `blocks/product-list-row-fields/index.ts`
- `bundles/navbar/navbar.svelte` + `bundles/navbar/index.ts`

Import via the barrel file: `import { Button } from '#lib/components/bits-shadcn/button/index.ts'`. Since SvelteKit 3, `$lib` is gone: `#lib` is a Node subpath import declared in `apps/storefront/package.json`, and imports must name the file with its extension (`index.ts`, `.svelte`, `.ts`).

### Category meanings

- **`bits-shadcn/`** — stock shadcn-svelte components, added with `npx shadcn-svelte@latest add <name>` (run in `apps/storefront`; `components.json` points `ui` here). **Never edit these files.** They're excluded from Prettier and ESLint so they stay byte-identical to the registry, and updating one is just re-adding it with `--overwrite`. Change the look through the theme (CSS variables in `src/routes/layout.css`), and change behavior by wrapping the component in a `blocks/` component. `src/lib/components/utils.ts` (`cn()`) is shadcn's stock helper too. The CLI may pin package versions it needs (e.g. it set `tailwind-variants` to `^3`); go with them.
- **`bits/`** — Joe's own atomic primitives, built from scratch (no shadcn component inside).
- **`blocks/`** — reusable composed components made from multiple bits, **including any component that wraps a `bits-shadcn/` or `bits/` component**, even a thin wrapper. Use this for shared UI chunks that are reused across features, such as reusable row field editors like `product-list-row-fields`.
- **`bundles/`** — app-specific composed implementations with feature or page-level behavior. These may still be reusable, but they are typically higher-level pieces such as forms, navs (e.g. the Sell-mode tab list), feature tables, and other concrete implementations. Bundles are **what fills** a layout.
- **`layouts/`** — frames that decide **where things go**: positioning and narrow/wide behavior, with slots (snippets) for the content. No data and no app-specific links or tabs. Examples: `app-shell` (narrow: top search bar + page + bottom tab bar; wide: left sidebar + page), `explore` / a list-plus-map frame (narrow: full-screen map + results in a bottom sheet; wide: results panel beside the map). Layouts may use `bits-shadcn/`, `bits/` and `blocks/` (e.g. shadcn's Sidebar), but **never import bundles**: the route's `+layout.svelte` / `+page.svelte` plugs bundles into the layout's slots. That's how Buy and Sell mode share one shell with different tabs.

Don't confuse `layouts/` components with SvelteKit's `+layout.svelte` route files. Route layouts stay in `src/routes/`, stay thin, and only pick a layout component and fill its slots:

```svelte
<!-- src/routes/sell/+layout.svelte -->
<AppShell>
	{#snippet nav()}<SellNav />{/snippet}
	{#snippet search()}<SearchBar />{/snippet}
	{@render children()}
</AppShell>
```

**Layers:** the `app-shell` is just the outermost layout (nav + search + a page area, on every page that has nav). Page layouts like `explore` arrange the inside of that page area. Each layer handles its own narrow/wide switch.

**Pages without the nav** (full-screen, like an order form) use a different route group whose `+layout.svelte` uses a different layout, e.g. a `focus` layout (title + ✕, no nav). Route groups don't change URLs, so `(app)/sell/orders` (with nav) and `(focus)/sell/orders/new` (full screen) can sit side by side. A single page can also skip its parent layouts with `+page@.svelte`. Two flavors:
- **Full-screen page with its own URL** (order sheet from an email link, "+ New order", offer editor): shareable, survives refresh, back button closes it. Use the focus-style layout.
- **Overlay on the current page** (quick edit, confirm): a shadcn Dialog / Sheet / Drawer over everything, nav included. Use shallow routing (`goto(url, { shallow: true, state })`) if the back button should close it.

Which pages go full-screen is Joe's design call; this only describes the pattern.

### Multi-file block convention

- A block folder may contain **multiple related component files**, not just one large `.svelte` file.
- Prefer splitting non-trivial reusable UI into focused subcomponents inside the same block folder instead of creating one monolithic component.
- For subcomponents inside a shared folder, prefer **prefixing filenames with the parent folder name** for clarity and grep-ability.
- Example: `blocks/product-list-row-fields/` can contain files like `product-list-row-fields-name.svelte`, `product-list-row-fields-bits.svelte`, `product-list-row-fields-processes.svelte`, and `product-list-row-fields-allergen-warnings.svelte`, plus an optional thin coordinator component and `index.ts` barrel exports.

Rule of thumb:
- If shadcn-svelte has it, add it to `bits-shadcn/` with the CLI first (check https://shadcn-svelte.com/docs/components before hand-rolling anything).
- If it is a small primitive of our own, it belongs in `bits/`.
- If it wraps or combines bits, it belongs in `blocks/`. (A wrapper never goes in `bits/` or `bits-shadcn/`.)
- If it is a page frame that arranges slots (shells, panes, sheets), it belongs in `layouts/`.
- If it is a specific feature implementation or higher-level composed UI, it belongs in `bundles/`.

## Code Style

- **Verbose comments on state and derived values.** Every reactive variable (`$state`, `$derived`, computed values) should have a JSDoc-style comment above it explaining what it represents, when it's true/false (for booleans), and why it exists. Don't assume variable names are self-documenting — spell it out.
- **Use domain-neutral variable names.** Sellers can be farms, restaurants, grocery stores, distributors, etc. Don't use "farm" in variable names — use "business", "seller", or "sales page" instead.

## Design Conventions

- **Mobile-first design.** No native apps planned — the webapp must be fully functional on mobile. Design for small screens first, enhance for desktop.
- **Narrowing a desktop browser must behave exactly like a phone** (Joe, 2026-11-21). How:
  - **One component, one URL, both arrangements.** Switch on the viewport width, never on device or user agent. The narrow arrangement is the default; wider screens add to it (Tailwind `md:` / `lg:`).
  - **One shell breakpoint everywhere: `md` (768px)** for narrow vs wide. shadcn's Sidebar switches at the same width.
  - **Prefer CSS** (breakpoint classes) when content only moves. It renders correctly from the server with no JS and no flicker.
  - **When the interaction differs** (a bottom sheet on narrow vs a side panel on wide), swap the *container* with Svelte's `MediaQuery` (`svelte/reactivity`) but render the *same content snippet* in both. The server can't know the width, so it renders the narrow version first; use this only where CSS can't do the job.
  - **Narrow-screen gestures must also work with a mouse** (a narrowed desktop window has no touch): e.g. a draggable sheet is also click-to-expand.
  - **Check every layout at both widths** (e.g. 390px and 1280px) in smoke tests and Playwright, including resizing across the breakpoint.
- **Table-based UI everywhere.** Wholesale is NOT image-grid e-commerce. Buyers buy from tables, sellers manage from tables. Inline editing, bulk edits, no navigating to detail pages for common ops. Think spreadsheet, not Shopify. Tables must be responsive (horizontal scroll or stacked cards on mobile).
  - **Exception: Explore's search results are a list**, one business per row at every screen size, like Apple Maps (Joe, 2026-11-22). Not a table, not a grid. Ordering and seller tools stay tables. See `apps/docs/library/yaycsa/design/explore.md`.
- **No unnecessary UI chrome.** Minimize clicks. Common operations should be inline, not behind modals or detail pages.
- **All text is lowercase except proper nouns** (Joe, 2026-11-26). The app lowercases everything with CSS (`src/routes/layout.css`). Business names, place and market names, towns and states ("Albany, OR") and addresses keep their capitals: give them Tailwind's `normal-case`.

## Vendure Tooling

**Use the Vendure CLI directly** for all project interactions — migrations, codegen, plugin scaffolding, etc. Run from `apps/server/`:

```bash
cd apps/server && npx vendure <command>
```

The `@vendure/mcp-server` (local project MCP) is **deprecated and abandoned**. Do NOT use it. The Vendure team explicitly says: "Let your agents interact with the Vendure CLI directly."

**For Vendure documentation lookup**, the `vendure-docs` MCP (`docs.vendure.io/mcp`) is still active and useful — use `search_docs` and `get_doc_page` tools for API reference and guides. This is separate from the deprecated project MCP.

## Svelte MCP Tools

### 1. list-sections

Use this FIRST to discover all available documentation sections. Returns a structured list with titles, use_cases, and paths.
When asked about Svelte or SvelteKit topics, ALWAYS use this tool at the start of the chat to find relevant sections.

### 2. get-documentation

Retrieves full documentation content for specific sections. Accepts single or multiple sections.
After calling the list-sections tool, you MUST analyze the returned documentation sections (especially the use_cases field) and then use the get-documentation tool to fetch ALL documentation sections that are relevant for the user's task.

### 3. svelte-autofixer

Analyzes Svelte code and returns issues and suggestions.
You MUST use this tool whenever writing Svelte code before sending it to the user. Keep calling it until no issues or suggestions are returned.

### 4. playground-link

Generates a Svelte Playground link with the provided code.
After completing the code, ask the user if they want a playground link. Only call this tool after user confirmation and NEVER if code was written to files in their project.

## Implementation Order of Operations

Follow this sequence for **every feature implementation**, automatically — no prompting needed:

1. **Read the docs** — scan `apps/docs/library/yaycsa/features/` and `/plugins/` for relevant specs before writing any code.

2. **Implement** — write the code.

3. **Self-review pass** — before running tests, review the diff with fresh eyes:
   - **Security:** no SQL injection, XSS, exposed secrets, or unsanitized user input
   - **Data conventions:** `timestamptz` for dates, cents for money, no derived/denormalized fields, Admin API not raw SQL, channel assignment rules
   - **Design:** mobile-first, table-based UI, no unnecessary chrome or extra navigation (see Design Conventions)
   - **Svelte:** run `svelte-autofixer` on any new `.svelte` files

4. **Targeted tests** — in `apps/storefront`, run `npm run check`, then only the specs that cover what changed (`npm run test -- app-shell`). If no spec covers the change, skip Playwright here. Fix failures before continuing.
   - Run the **full suite** (`npx playwright test`) once a chunk of work is finished, before handing the branch to Joe, and whenever a change touches shared code: hooks, `src/lib/api`, `src/lib/utils`, auth, or the app shell.
   - The archived old-design specs (`tests/old/`) are left out by default. Run them with `npm run test:old` only when you need to check the old pages still work.

5. **Smoke test** — for changes to what a page shows or how it behaves, use MCP Playwright tools to test the specific changed pages interactively:
   - Check `git diff` first to know exactly what changed, then focus testing on those areas
   - Test the happy path end-to-end and at least one error case
   - Check console for errors (`browser_console_messages`)

6. **Fix and hand off** — fix any bugs found, then declare done.

## Playwright Testing

**Regression suite** lives in `apps/storefront/tests/`. Run it with:

```bash
cd apps/storefront && npx playwright test
```

Run one spec with `npm run test -- <name>` (e.g. `npm run test -- app-shell`). The archived old-design specs in `tests/old/` only run with `npm run test:old`; that run also creates a test user via the Admin API and deletes it afterward. No credentials needed. Optionally set `TEST_SELLER_SLUG` in `apps/storefront/.env.test` to override the default (`gathering-together-farm`). Both servers must be running (`npm run dev`).

**Smoke tests** (MCP tools) are used for interactive testing of the specific pages changed in a given implementation. These complement the regression suite — they're fast and context-aware, while the suite catches regressions.

The storefront runs at `http://localhost:5180` and the Vendure server at `http://localhost:3000`. Both must be running for Playwright tests (Joe starts them with `npm run dev`).

### Tearing down test sellers (FK trap — read before deleting a seller)

Deleting a seller you created via the `becomeSeller` flow is **not** just `deleteSeller`. `becomeSeller` creates a Seller + a Channel (`channel.sellerId` FK) + links `Customer.customFields.seller`. `deleteSeller` is a **hard** delete, so both FKs must be cleared first — and `deleteCustomer` is a **soft** delete that keeps the row (and its seller FK) AND makes the customer unreachable via the Admin API afterward. So deleting the customer first **permanently strands** the seller.

- **To tear down a seller you just created:** use `teardownSeller()` in [`apps/storefront/tests/setup/seller-helpers.ts`](apps/storefront/tests/setup/seller-helpers.ts). It runs the FK-safe order (unlink customer → delete channel → delete seller → soft-delete customer). It's test/dev-only — nothing in the shipped app uses it. `auth.teardown.ts` calls it automatically when a spec records a `sellerId`.
- **To purge sellers already stranded** (their customer was soft-deleted, so the Admin API can't reach them): run [`apps/storefront/tests/scripts/purge-test-sellers.sql`](apps/storefront/tests/scripts/purge-test-sellers.sql) against the dev DB (Supabase SQL editor or `psql`). It keeps a safelist (Default Seller id 1, GTF id 2) and is re-runnable.

## Agent Teams

Agent teams are enabled. When a task would clearly benefit from parallel work, **suggest to the user** that they use agent teams. Good candidates:

- Work that spans both `apps/server/` and `apps/storefront/` independently (e.g., one teammate on a Vendure plugin, another on SvelteKit routes)
- Building multiple independent features or modules at once
- Parallel code review (security, performance, tests)
- Research/investigation tasks that can be split up

**Do not suggest agent teams for:**

- Sequential tasks where each step depends on the last
- Changes that touch the same files
- Simple single-file edits or bug fixes

When suggesting, say something like: _"This task could benefit from agent teams — want me to spin up a team?"_

## Model Selection

Joe switches between two models with `/model` (updated 2026-12-18). Fable costs about twice what Opus does, so the default is Opus.

- **Opus 5.5, effort high** — the default: UI tweak rounds, styling, well-defined edits, tests, docs, most bug fixes.
- **Fable 5.2, effort high** — design-heavy or cross-cutting work: changing a data model across many files, plugin architecture, planning a phase, bugs that resist a first attempt.

Don't go above high effort on either unless Joe asks.

At the start of a task, if the model in use is clearly the wrong one for it, say so in one line before starting, e.g. _"This is a list of small styling changes — Opus 5.5 would do it for half the cost."_ or _"This reworks the offer model across the app — worth switching to Fable 5.2."_ Then carry on with whatever Joe picks.

## External Review Tools

Scripts live in `apps/docs/scripts/`. Run them from the YAYCSA project root.

Requires `OPENAI_API_KEY` set in your shell environment.

### Plan/architecture review (GPT-5.4):

```bash
apps/docs/scripts/ask-chatgpt-plan.sh "your question" < path/to/plan.md
```

### Code review (GPT-5.4):

```bash
apps/docs/scripts/ask-chatgpt-code.sh "review this" < path/to/file.ts
# or for a diff:
git diff HEAD~1 | apps/docs/scripts/ask-chatgpt-code.sh "review this diff"
```

When asked to consult ChatGPT, run the appropriate script and include the output in your response.
