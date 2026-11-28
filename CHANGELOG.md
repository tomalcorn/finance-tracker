## v1.50.2 (2026-11-28)

### Refactor

- **client**: one loading and error state per screen with useAllRows (#370) (#379)

## v1.50.1 (2026-11-28)

### Refactor

- **client**: share the sheet, toast and submit scaffolding (#378)

## v1.50.0 (2026-11-28)

### Feat

- **client**: deposit and withdraw on the Savings tracker (#365)

## v1.49.0 (2026-11-27)

### Feat

- **client**: clear a pot's plan once it is banked (#367)

## v1.48.0 (2026-11-19)

### Feat

- **client**: show what a pot's plan leaves to go (#361)

## v1.47.2 (2026-11-19)

### Fix

- **client**: stretch the home-screen app to the bottom edge (#360)

## v1.47.1 (2026-11-19)

### Fix

- **client**: add a ± button to amount fields so phones can enter negatives (#359)

## v1.47.0 (2026-11-12)

### Feat

- **client**: redesign the date field (#357)

## v1.46.1 (2026-11-12)

### Fix

- **client**: draw field focus inside the field so it isn't clipped (#356)
- **client**: keep the sheet's height when the keyboard opens (#355)

## v1.46.0 (2026-11-04)

### Feat

- **client**: in-app docs (#349)

## v1.45.0 (2026-11-04)

### Feat

- **client**: settings screen and first-run setup (#348)

## v1.44.0 (2026-11-04)

### Feat

- **client**: contribute to the joint account (#347)

## v1.43.0 (2026-11-04)

### Feat

- **client**: finance summary on the overview (#345)

## v1.42.0 (2026-11-04)

### Feat

- **client**: bank account page with a balance chart (#344)

## v1.41.0 (2026-11-04)

### Feat

- **client**: bank account tiles (#343)

## v1.40.0 (2026-11-03)

### Feat

- **subscriptions**: reconcile through the SQL function (#342)

## v1.39.0 (2026-11-03)

### Feat

- **client**: subscriptions screen and SQL reconcile (#341)

## v1.38.0 (2026-11-02)

### Feat

- **client**: payments screen (#340)

## v1.37.0 (2026-11-01)

### Feat

- **client**: income sources and Bank It (#339)

## v1.36.0 (2026-11-01)

### Feat

- **client**: budget overview and tracker screens (#338)

## v1.35.0 (2026-11-01)

### Feat

- **client**: build the Quick Expenses screen (#336)

## v1.34.0 (2026-11-01)

### Feat

- **client**: drag the sheet to close, the app icon on sign-in, and a lower tab bar (#335)

## v1.33.0 (2026-10-31)

### Feat

- **client**: replace the placeholder app icon with a rising chart (#331)

## v1.32.0 (2026-10-31)

### Feat

- **client**: add a sheet for add and edit forms (#330)

## v1.31.1 (2026-10-31)

### Fix

- **client**: publish tab icons, theme dark mode, weight buttons and move titles onto the page (#328)

## v1.31.0 (2026-10-31)

### Feat

- **client**: add the theme and first shared components (#327)

## v1.30.1 (2026-10-31)

### Fix

- **client**: stop a deploy given the Pages URL instead of its name (#326)

## v1.30.0 (2026-10-25)

### Feat

- **client**: deploy the web build to Cloudflare Pages (#325)

## v1.29.0 (2026-10-25)

### Feat

- **client**: make the web app installable (#324)

## v1.28.3 (2026-10-25)

### Fix

- **client**: share one set of repositories per user across tabs (#322)

## v1.28.2 (2026-10-25)

### Fix

- **client**: keep a signed-out deep link's path through hydration (#321)

## v1.28.1 (2026-10-25)

### Fix

- page Supabase reads so tables over 1,000 rows come back whole (#320)

## v1.28.0 (2026-10-25)

### Feat

- **client**: port the domain models and data access to TypeScript (#319)

## v1.27.0 (2026-10-25)

### Feat

- **client**: log in with Auth0 and query Supabase with the ID token (#316)

## v1.26.1 (2026-10-13)

### Fix

- authenticate the Supabase connection every time it is handed out (#318)
- give each session its own Supabase client (#317)

## v1.26.0 (2026-10-01)

### Feat

- **client**: add Expo Router with placeholder screens (#314)

## v1.25.0 (2026-10-01)

### Feat

- **client**: set up the Expo app's tooling and CI (#313)

## v1.24.0 (2026-10-01)

### Feat

- **db**: let public.user_id() accept Auth0 ID tokens (#311)

## v1.23.1 (2026-08-23)

### Fix

- name subcategory grid dialogs after their tracker (#276) (#277)

## v1.23.0 (2026-08-21)

### Feat

- make GridDataSource generic over its view model (#269) (#273)

## v1.22.0 (2026-08-21)

### Feat

- sort newest payments to the top of a tied date (#274) (#275)

## v1.21.0 (2026-08-20)

### Feat

- replace the budget tab strip with master / detail (#270)

## v1.20.0 (2026-08-20)

### Feat

- measure a pot's share against what is left (#262) (#271)

## v1.19.0 (2026-08-18)

### Feat

- an allocation panel in place of the budget trackers grid (#268)

## v1.18.2 (2026-08-18)

### Fix

- state the totals strip's height so it survives a column (#267)

## v1.18.1 (2026-08-16)

### Refactor

- retire "expense source" from the UI (#252) (#260)

## v1.18.0 (2026-08-16)

### Feat

- offer the whole category tree in the picker (#251) (#259)

## v1.17.0 (2026-08-16)

### Feat

- cut the app over to categories (#250) (#258)

## v1.16.1 (2026-08-15)

### Refactor

- rename expense_source_id to category_id (#257)

## v1.16.0 (2026-08-15)

### Feat

- **db**: add the accrual window that makes a one-off a pot (#256)

## v1.15.0 (2026-08-15)

### Feat

- **db**: compute every category's figures in one view (#255)

## v1.14.0 (2026-08-15)

### Feat

- **db**: add the categories table replacing three aggregates (#253)

## v1.13.4 (2026-08-15)

### Refactor

- **grids**: give each column a label that says what it holds, and a tooltip that explains it (#245)

## v1.13.3 (2026-08-15)

### Refactor

- **grids**: give the budget grids one column order (#244)

## v1.13.2 (2026-08-15)

### Fix

- **grids**: order rows deterministically so deltas map to the right row (#243)

## v1.13.1 (2026-08-13)

### Fix

- **grids**: stop a cleared cell saving null over a non-nullable column (#238)

## v1.13.0 (2026-08-09)

### Feat

- **grids**: total the money columns beneath each grid (#235)

## v1.12.1 (2026-08-07)

### Fix

- **tests**: isolate each integration run on the shared testing database (#234)

## v1.12.0 (2026-08-07)

### Feat

- **quick-expenses**: let the at-the-till form log a negative amount (#233)

## v1.11.0 (2026-08-07)

### Feat

- **payments**: make Income Source optional on income payments (#232)

## v1.10.2 (2026-08-07)

### Fix

- **reconcile**: attribute a re-dated payment to the cycle it settles (#227)

## v1.10.1 (2026-08-01)

### Fix

- **one-offs**: stop the Bank It button vanishing with the display frame (#225)

## v1.10.0 (2026-07-31)

### Feat

- **subscriptions**: recurring joint contributions that book both legs (#223)

## v1.9.0 (2026-07-29)

### Feat

- **settings**: seed a user_settings row on workspace init (#220) (#222)

## v1.8.0 (2026-07-29)

### Feat

- **budget-tracker**: name the income column for the month in force (#218)

## v1.7.0 (2026-07-29)

### Feat

- **settings**: add the Settings page, personal and joint sections (#217)

## v1.6.0 (2026-07-29)

### Feat

- **settings**: add ManageUserSettingsUseCase and its wiring (#216)

## v1.5.0 (2026-07-29)

### Feat

- **settings**: add the user settings entity, read models, and repository (#215)

## v1.4.0 (2026-07-29)

### Feat

- **settings**: add user_settings and window income_sources_view by it (#214)

## v1.3.0 (2026-07-28)

### Feat

- **quick-expenses**: mobile quick-entry page with configurable buttons (#60) (#207)

## v1.2.0 (2026-07-26)

### Feat

- **summary**: add a top-level summary block (#203) (#206)

## v1.1.0 (2026-07-25)

### Feat

- **joint**: associate a joint contribution with a joint income source (#200) (#202)

## v1.0.0 (2026-07-25)

Promotes the joint workflow (#182) to a stable major version. No code changes
since v0.15.0 — this marks the feature set released across v0.6.0–v0.15.0 as
stable, and the point from which breaking changes bump the major version.

### Joint accounts

Two people can each keep private personal finances while sharing a joint ledger:

- **Ownership is a first-class dimension.** Every bank account, budget tracker,
  expense/income source, one-off, payment and subscription is either `personal`
  or `joint`; joint rows carry a `joint_account_id` (#172, #173).
- **Row-level security enforces visibility**, rather than app-side filtering —
  each member sees their own personal rows plus the joint rows of the account
  they belong to (#174).
- **A Joint dashboard** mirrors Personal over the shared account's data (#179).
- **Contribute to Joint** records a transfer as a linked pair — a personal
  expense and a matching joint income — traceable from either side (#178, #180).
- **Joint workspaces seed themselves** with default budget trackers and hidden
  expense sources on first load (#191).

### BREAKING CHANGE

- **The per-user cache invariant is retired** (#176). A read is split into a
  personal slice and an account-scoped joint slice, so one member's joint write
  invalidates exactly the entry their partner reads instead of waiting out a
  TTL. Cache keys changed shape.
- **The repository write contract is replaced** (#198). `BackendUpdates` is gone.
  Every write passes through a frozen entity — built by `build_entities`,
  persisted by `save_entities` — with `apply_edits` / `apply_deletions` carrying
  the grid's editor deltas.
- **Database migrations 0002–0009 must be applied** before this release runs.
  Existing rows default to `ownership_type='personal'`, so personal data is
  untouched by the upgrade.

## v0.15.0 (2026-07-25)

### Feat

- **joint**: joint workflow cutover + entity write gate (#181) (#197)

## v0.14.1 (2026-07-25)

### Refactor

- route every write through a frozen entity gate (#199)

## v0.14.0 (2026-07-23)

### Feat

- **joint**: joint workspace initialisation use case (#191) (#196)

## v0.13.0 (2026-07-22)

### Feat

- **joint**: Contribute button + dialog (#180) (#195)

## v0.12.0 (2026-07-22)

### Feat

- **joint**: joint dashboard page + rename dashboard to personal (#179) (#194)

## v0.11.0 (2026-07-21)

### Feat

- **joint**: contribution use case, personal expense + joint income (#178) (#193)

## v0.10.0 (2026-07-21)

### Feat

- **joint**: split cache keys into personal + joint slices (#176) (#190)

## v0.9.0 (2026-07-21)

### Feat

- **joint**: driven-adapter plumbing for joint accounts + membership (#175) (#189)

## v0.8.0 (2026-07-17)

### Feat

- **rls**: joint-aware RLS policies + ownership constraint (#174) (#187)

## v0.7.1 (2026-07-17)

### Fix

- **payments**: allow expense entry without an expense source (#186) (#188)

## v0.7.0 (2026-07-14)

### Feat

- **migrations**: 0002 joint tables, ownership columns, view review (#185)

## v0.6.0 (2026-07-14)

### Feat

- **migrations**: per-env database URLs + dry-run mode (#184)

## v0.5.0 (2026-07-14)

### Feat

- ownership dimension + joint-account entities/read models (#172) (#183)

## v0.4.0 (2026-07-13)

### Feat

- add versioned SQL migration runner (#171)

## v0.3.0 (2026-07-13)

### Feat

- high-priority backlog UX tweaks (one-offs order, budget sort, income filter) (#170)

## v0.2.4 (2026-07-12)

### Fix

- make cache invalidation cross-session to stop workspace re-init (#160) (#164)

## v0.2.3 (2026-07-12)

### Fix

- link dialog-added expense sources to the expenses tracker (#161) (#163)

## v0.2.2 (2026-07-12)

### Fix

- handle list-valued columns in grid filters (#159) (#162)

## v0.2.1 (2026-07-12)

### Fix

- scope income/expense current_month to current calendar month (#156) (#157)

## v0.2.0 (2026-07-12)

### Feat

- add conventional-commits versioning pipeline (#154)
