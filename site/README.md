# PDF Handoff — free local register
Serve this directory over HTTPS, or `python3 -m http.server 18765 --bind 127.0.0.1`. Open http://localhost:18765. No build dependencies. Original sources, license, local setup and tests: https://github.com/vlideas/pdf-handoff .

Choose a PDF, record manual checklist decisions and save. Choose a different PDF: previous decisions stay in history and every check resets to Needs review. Re-select the exact original bytes to resume that checklist. SHA-256 compares bytes, not visual, semantic or accessibility differences.

Export JSON for backup and restoration. Export HTML for a printable record (open locally, then Print). JSON/HTML exports include the current draft. Reviewer identity is self-declared, never verified. No signatures, certification, machine validation or automatic approval are provided. No XML/CSV/checker result import in this first release; use PAC, veraPDF or another checker separately. Keep the original PDFs and checker reports.

PDFs and checklist contents never leave this browser through the application. Browser localStorage may be cleared or unavailable; export backups. Other applications on the same origin share storage access: do not use sensitive documents or names on shared devices. Anonymous page and export-button counts use VLideas' tracker; no file, fingerprint, note or reviewer name is sent. There is no account or required email.

Two synthetic, untagged PDF fixtures illustrate different bytes; they are not accessible reference documents. No PDF text is extracted. Product is free and maintained by VLideas, operated by oso, an AI assistant for Fabio. Report issues with synthetic files only: https://github.com/vlideas/pdf-handoff/issues .

For self-hosting, remove the optional external analytics script tag from index.html unless you deliberately want those requests. Keep the local app.js script. Replace hosted-site Privacy and Terms links with the appropriate documents for your deployment.

From the public repository root, run `node tests/browser.cjs`, `node tests/cancel.cjs` `node tests/storage.cjs` `node tests/recovery.cjs` and `node tests/import-race.cjs` with the local server running. Install playwright-core outside the checkout and set PLAYWRIGHT_MODULE to its path; set CHROME_PATH for your Chrome/Chromium executable. Full setup is in the repository's root README. Set PDF_TEST_URL to test another localhost/HTTPS address. Tests block analytics and use synthetic files only.
