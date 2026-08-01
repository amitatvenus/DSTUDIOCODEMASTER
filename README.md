# CodeMaster Serial Automation

A responsive, interactive front-end prototype for automated country-wise serial-number generation.

## Open the site

Open `index.html` in a modern browser. No installation or build process is required.

When hosted over HTTPS, the included web-app manifest and offline cache allow it to be installed as desktop software from the browser.

## Included flows

- Dashboard with activity, country volume, and recent serials
- Country-wise artwork-code generation using `{COUNTRY CODE}/{COMPOSITION + STRENGTH}/{4-DIGIT SERIAL}`
- One continuous universal four-digit serial shared by every country, composition, strength, and party
- Formula / Salt / Composition capture with automatic short-code creation
- Automatic country-code creation when a new country is entered
- Prominent boxed display for the last artwork code generated
- Protected sequence preview and duplicate-prevention messaging
- Permanent country-code locking: every party under one country shares its designated country code, country codes cannot be reassigned, and locally recorded four-digit serials are never reused
- Versioned manual test data: 32 Ukraine / MILI HEALTH CARE / B01 artwork records from `FILE 02 FOR TESTING.ods`, without using the partial file as the permanent serial baseline
- Searchable audit history with CSV export
- Country rule overview
- Automatic legacy `.xlsx`, `.ods`, and `.csv` import with heading recognition, country-rule updates, duplicate checks, conflict reporting, and audit logging
- Digital Insert / Literature QR management with one permanent QR ID and URL per Artwork Code, PDF version replacement, duplicate blocking, searchable records, status control, revision history, and high-resolution PNG, SVG, and PDF QR downloads
- Digital Insert metadata is saved in browser storage and PDFs are versioned in IndexedDB for the local demo. A cross-tab reservation lock, fresh saved-data recheck, and generation audit prevent duplicate QR creation within the same browser profile.
- Saved Digital Insert color appearance presets: Validity Green, Ocean Blue, Violet, and Sunrise
- Automation, retry, validation, and notification settings
- NextGen ERP integration draft with portal access, field mapping, connection configuration, and API-readiness checklist
- Decorative right-side quick links for Validoc, Item Code, Artwork Uploading, Digital Literature, and Transfer BMS Data
- A software-wide Appearance control in the top bar with eight saved choices. The original Validity Green, Ocean Blue, Violet, and Sunrise combinations are joined by four full light-interface themes: Mint Breeze, Sky Pearl, Lavender Mist, and Peach Glow.
- The complete Artwork Code Sequence preview—including its outer panel, last-code box, live indicator, assignment details, next-code strip, status values, and assurance row—now follows the active appearance. Light themes use a fully light preview rather than the former fixed dark teal/blue/purple gradient.
- Digital Insert is presented as the “Intelligent Literature QR Code System,” with Montserrat applied consistently throughout the Digital Literature module, dialogs, tables, inputs, actions, and quick link.
- The `AI-First Innovation by D'Studio` signature is fixed at the bottom of every CodeMaster page, with responsive positioning, reserved content space, theme-aware glass styling, and its D’Studio hover message retained.
- A new Surbhi AI workflow companion uses the supplied orange-shirt character on the right side above the fixed footer. Her motion is state-specific: relaxed breathing while idle, tilting/dots while checking, a springing approval for correct actions, shaking for warnings, a head-dip/wobble for duplicate prevention, and a double jump with confetti for `DONE RIGHT`. She includes contextual bubbles, Close, Minimize, reopen, show-on-login, animation, sound-off-by-default, frequency, and reset preferences.
- Surbhi remains inside a rounded, theme-aware background window. Her idle and workflow reaction animations play inside this window, while the `▶` control previews every reaction on demand and the Close, Minimize, reopen, and settings controls remain available.

The prototype stores generated records in the current browser. A production version will connect these flows to a transactional database and automation API after the final numbering rules and legacy Excel files are provided.

## Final handoff reminder

- Add the AI First D’Studio department website URL to the footer signature before final delivery.

## Locked production requirements

- Support at least 10 concurrent users.
- Use one universal four-digit sequence across every country, party, product, composition, and strength.
- Generate and reserve every number on the server inside one atomic database transaction.
- Add a database unique constraint on the complete artwork code and the universal serial value.
- Never calculate or reserve a production serial in the user's browser.
- Refreshing, closing the browser, changing computers, or retrying a request must not create or reuse a number.
- Every generation must create an append-only audit record with user, timestamp, country, party, product, composition, strength, source, and ERP reference.
- Use an idempotency key for every generation request so double-clicks, network retries, and repeated ERP events return the original result instead of issuing another code.
- Send generated codes to NextGen ERP through a durable outbox with automatic retry and delivery status tracking.
- Make the ERP write-back idempotent so the same generation event cannot be posted twice.
- Imported artwork numbers are reserved immediately so local generation cannot reuse them. Until the complete approved master workbook is supplied, importing does not recalculate the permanent universal counter from the highest or lowest legacy number.
- Maintain encrypted backups, tested restore procedures, and point-in-time database recovery.
- Store production Literature PDFs in central versioned object storage and map every permanent `/literature/{QR ID}` URL to the current approved PDF through the backend. Never encode a PDF binary inside the QR or change an issued QR URL.
- Replace the Digital Insert placeholder `https://company-domain.com/literature` base URL with the final approved company domain before any QR is printed on packaging.

## Production acceptance tests

1. Ten users request a serial at the same time; all ten receive different consecutive values.
2. The same request is submitted repeatedly; only one artwork code is created.
3. A browser refresh or computer change does not alter the sequence.
4. An ERP timeout is retried safely without creating a second code.
5. Every successful and failed attempt is visible in the audit history.
6. A backup is restored in a test environment and the next serial continues correctly.
