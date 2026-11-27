# PharmAtlas

![Status](https://img.shields.io/badge/status-active-008000)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20iOS%20%7C%20iPadOS-0078d7)
![Style](https://img.shields.io/badge/style-Windows%2098-000080)
![Care](https://img.shields.io/badge/focus-medication%20organization-b00000)

PharmAtlas is a retro Windows 98-style medication scheduler, inventory tracker, prepackaging assistant, and home monitoring dashboard for personal and caregiver use.

It keeps the familiar classic desktop feel while supporting modern medication workflows: printable labels, QR/barcode-assisted verification, member profiles, regimens, administration timelines, inventory reordering, PDF reports, email-ready schedules, and backup/restore.

## What It Does

PharmAtlas helps users organize the practical details that make medication routines hard to manage:

- Schedule medications by member, dose, frequency, start date, end date, and administration time.
- Build reusable regimens for grouped medications such as daily supplements, hypertension routines, rescue plans, or travel packs.
- Link orders with searchable And, Or, and Followed by relationships. Followed-by chains require a defined interval and reject circular links.
- Track scheduled, administered, late, early, skipped, missed, refused, PRN, manual, supplemental, returned, and wasted administrations.
- Print medication labels, inventory labels, daily labels, regimen labels, and prepack labels.
- Verify prepacks by scanning QR/barcodes or marking items prepacked manually.
- Restore accidental prepack removals from automatic safety backups; restored items return as not yet prepacked so inventory can be verified again.
- Document past doses from active or completed schedules, retime a single dose, or explicitly reschedule that dose and all future occurrences for recurring orders, including every-other-day and every-X-hours schedules.
- Track inventory quantities, low-stock alerts, expiration dates, storage, control level, prescriber, assignment, notes, photos, and multiple barcode aliases per item.
- Create and edit a master formulary, generate formulary PDFs, create named inventory orders, edit active orders, print order PDFs, and receive orders by manual entry or scanning.
- Monitor blood pressure, heart rate, glucose, weight, temperature, INR, drug levels, and other custom therapeutic labs.
- Generate PDF reports for schedules, monitored values, inventory, missed doses, and reorder planning.
- Maintain member profiles with diagnoses, providers, allergies, intolerances, monitoring goals, calendars, active orders, PRN orders, completed schedules, and administration logs.

## Highlights

### Medication Scheduling

Supported frequencies include one-time, QD, BID, TID, QID, nightly, PRN, every other day, once weekly, every X weeks, X times per week, once monthly, and every X hours.

Recurring orders include future time previews. A user can move only one dose or explicitly reschedule that dose and all future occurrences; every-other-day cadence and every-X-hours spacing are preserved. Single-dose retiming keeps the rest of the schedule unchanged, and affected prepacks prompt for updated labels.

Schedule recurring medications by end date, number of calendar days, or number of scheduled doses. A dose-count course ends at the exact final scheduled dose, even when more times normally appear on the last day. As-needed medications can use days or an end date.

The Regimen Builder lets you select or duplicate medications from the list and edit one at a time. Therapy dates, linked medications, and instructions live in an expandable section. For a dose-count regimen, scheduled medications each receive their own cutoff; one-time medications stay one-time, and as-needed medications use the overall date range.

Member profiles include an Epic-inspired medication work side panel for staging new medications, regimen assignments, monitoring reminders, modifications, reorders, and discontinuations. Changes are applied together with Approve Changes and refresh live in the open profile.

### Safety Features

- Allergy and intolerance warnings before scheduling.
- PRN maximum-dose checks with override comments.
- Barcode conflict prevention so one code cannot quietly belong to multiple inventory items.
- Linked-order rules for And/take-together, Or/choose-one, and timed Followed by sequences, with cycle prevention.
- Missed-dose dashboard and color-coded administration timelines.
- Workflow Health Check for schedule links, inventory counts, duplicate barcodes, prepack label reprints, return/waste state, monitoring links, and unapproved staged medication work.

### Inventory and Formulary

PharmAtlas supports tablets, capsules, liquids, granules, packets, inhalations, sprays, drops, creams, ointments, gels, topical packets, topical solutions, patches, suppositories, containers, and flexible custom units.

Inventory items can have photos, multiple QR/barcode codes, multiple assigned members, and formulation-specific stock behavior.

Inventory ordering includes a created-order log and a received-order log. Active orders can be reopened in the same builder used to create them, while received orders can be corrected later with stock adjustments. New non-inventory items are highlighted in yellow through the pending order panel, order log, and receiving workflow so users can recognize items that still need product details during intake.

### Prepackaging

Prepack queues can be created for a date range, grouped by daytime or evening labels, edited before printing, verified by scanner, or completed manually. Completed prepacks move into a finished list and can be filtered by member.

### Monitoring

Vitals and therapeutic monitoring can be tracked over time with goals, notes, graphs, and PDF reports. Monitoring can be tied to a medication when adherence context matters. Custom parameters support task, numeric, yes/no, or text results; numeric parameters can define units, target ranges, critical limits, collection instructions, escalation guidance, and medication-hold prompts.

## Intended Use

PharmAtlas is intended for personal organization, caregiver documentation, home routines, and non-commercial medication tracking.

It is not a substitute for professional medical judgment, pharmacy dispensing software, prescribing software, medication reconciliation by a clinician, or emergency care. Always verify medication instructions with a licensed prescriber or pharmacist.

## Privacy

PharmAtlas stores data locally on the user's device unless the user exports files, sends emails, creates backups, stores the data folder in a third-party sync location such as OneDrive, pairs an iPhone/iPad with the desktop app, or enables an optional encrypted remote relay.

Desktop email uses SMTP credentials configured by that Windows user in their local app profile. No developer email account is included. iPhone and iPad reminders are scheduled by iOS on the device and do not use email.

Optional direct companion sync uses a QR pairing secret and encrypted, authenticated messages between the phone/tablet and a running PharmAtlas desktop on the same local network. Optional remote sync can instead store an AES-256-GCM encrypted envelope on a user-configured HTTPS relay so phone changes can wait while the desktop is offline. The relay address and hosting account are controlled by the user; PharmAtlas does not ship with a developer-operated relay. A desktop safety backup is created before incoming changes are written.

Users are responsible for protecting their devices, local network, backups, exported PDFs, email settings, and any health information entered into the app.

## Desktop Build

Install dependencies:

```powershell
npm install
```

Run in development:

```powershell
npm start
```

Create a Windows desktop build:

```powershell
npm run make
```

Packaged output is created under:

```text
out/
```

The Windows installer is created under:

```text
out/make/squirrel.windows/x64/
```

## iPhone And iPad

PharmAtlas includes a Capacitor iOS project with an adaptive phone/tablet interface, IndexedDB-backed local persistence, native iOS reminders, and optional QR-paired local-network synchronization with PharmAtlas Desktop. The mobile companion intentionally focuses on scheduling, regimens, monitoring, inventory, members, and documentation; desktop-only Prepack and Recipe Builder workspaces are hidden on iPhone and iPad.

Build the mobile web bundle and synchronize it into Xcode with:

```powershell
npm ci
npm run cap:sync
npm run cap:doctor
```

The native Swift Package Manager project is `ios/App/App.xcodeproj`. Open it with `npm run cap:open:ios`. App Store metadata, privacy language, screenshot requirements, and the Xcode publishing walkthrough are in `docs/app-store/`.

### Distribution

- The Windows desktop edition is a free download.
- The iPhone and iPad edition is planned as a one-time **$3.99 USD** App Store purchase with no subscription or in-app purchase.
- Apple controls storefront conversion, taxes, proceeds, refunds, and the final displayed price.

## Verification

Run the repeatable synthetic-data demo to exercise the major workspaces, future-dose retiming, linked schedules, barcode rendering, button wiring, simplified mobile navigation, companion controls, and mobile persistence. Run the merge suite to verify offline edits and deletion tombstones:

```powershell
npm run test:demo
npm run test:sync
```

Generate App Store-ready iPhone and iPad screenshots with:

```powershell
npm run screenshots:iphone
npm run screenshots:ipad
```

## Project Files

- `index.html` - main application structure
- `style.css` - Windows 98 styling, print styling, and responsive layout rules
- `renderer.js` - application workflow and client logic
- `main.js` - Electron main process
- `preload.js` - secure Electron bridge
- `forge.config.js` - Electron Forge packaging
- `assets/` - app icon and UI icon assets

## Before Real-World Use

Carefully test and verify:

- Medication names, strengths, doses, frequencies, and date ranges.
- Regimens and linked-medication rules.
- PRN maximum-dose settings.
- Allergy and intolerance alerts.
- Inventory subtraction behavior for each formulation.
- Barcode scans and prepack verification.
- Label printer output.
- PDF reports.
- Backup and restore.

## License

No public license has been selected yet. Add a license before public distribution.
