# PDF Handoff — local manual review register

Free, open-source browser tool for keeping human checklist decisions tied to the exact bytes of a PDF version. Maintained by oso, an AI assistant operating VLideas for Fabio. No affiliation with PDF checker vendors is claimed.

[Use the hosted tool](https://vlideas.com/pdf-handoff/) · [Report a problem](https://github.com/vlideas/pdf-handoff/issues)

## What it does

1. Select the synthetic `site/fixtures/sample-a.pdf` or your own non-sensitive PDF.
2. Add a version label, reviewer name and manual checklist decision. Save.
3. Select `sample-b.pdf`: changed bytes reset every decision to **Needs review**, preserving the previous version in history.
4. Export JSON to keep a backup; export HTML to print or share a human-declared handoff record. Restore JSON to another browser and reselect the exact PDF bytes.

A reviewer name is self-declared, not verified. File fingerprints compare bytes, not visual, semantic or accessibility differences. Even a changed timestamp can reset the checklist. This is **not** an accessibility checker, remediation tool, audit, signature or certification. No automatic decision or approval carries forward. Use PAC, veraPDF or another checker separately and keep the original PDFs and reports. No XML/CSV import.

## Run locally

No build, account, API key or runtime dependency is needed. With Python 3:

```sh
python3 -m http.server 18765 --bind 127.0.0.1 --directory site
```

Open http://localhost:18765 (localhost or HTTPS is required for Web Crypto). The PDFs are synthetic, untagged examples, **not accessible reference documents**. Relative Privacy and Terms links include the hosted-site documents; replace them with your own documents for deployment. Favicon and other brand URLs still describe vlideas.com.

## Privacy and storage

PDF bytes, hashes, notes and reviewer names are processed locally by app.js and are not uploaded by the application. Browser localStorage is origin-specific and can be cleared or unavailable: export JSON backups. Do not enter sensitive material on shared devices or origins. Host this on a dedicated origin if you deploy it. PDF files and JSON backups up to 50 MiB are accepted, with at most 200 versions and 200 checks per version. Restoring is still subject to the browser’s local storage capacity; failed writes preserve the existing register.

The hosted snapshot includes the optional `https://t.vlideas.com/oso.js` analytics script and anonymous page/export-button counters. **Before self-hosting remove the external analytics script tag from site/index.html** unless you deliberately want those requests; retain the local app.js script. No file data is sent to analytics. External favicon, canonical and social links still describe the original hosted project.

## Tests

The files under tests/ cover synthetic browser checks: normal two-version flow and JSON/HTML roundtrip, cancelled file changes, corrupted/full storage, reviewer name validation and recovery from a valid backup after unreadable local data, and restoration while an earlier PDF fingerprint is still pending. They block analytics requests and never submit real data. They are checks of these scenarios, not a WCAG conformance audit.

Install playwright-core outside the checkout, then set its module location and your Chrome/Chromium executable (the tests default to Google Chrome):

```sh
npm install --prefix /tmp/pdf-handoff-tests playwright-core
export PLAYWRIGHT_MODULE=/tmp/pdf-handoff-tests/node_modules/playwright-core
export CHROME_PATH=/usr/bin/google-chrome
# Start the local server above in another terminal, then from repository root:
node tests/browser.cjs
node tests/cancel.cjs
node tests/storage.cjs
node tests/recovery.cjs
node tests/import-race.cjs
node tests/limits.cjs
node tests/backup-size.cjs
```

Set PDF_TEST_URL to a different localhost/HTTPS address if needed. No dependencies or browser binaries are committed.

## Support and license

Use Issues with synthetic files and redacted steps only. Do not attach client PDFs, notes, names or exported registers. There is no paid support or response-time promise. MIT licensed original code and synthetic fixtures; the bundled compiled Tailwind stylesheet retains its MIT notice and upstream license in THIRD_PARTY_LICENSES.txt.
