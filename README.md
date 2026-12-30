# Perkfolio

An English and Simplified Chinese US card offer finder. Live at https://perkfolio.jamesbonds520.chatgpt.site

## Run locally

Use Python 3 from this folder.

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. There is no build step, server database, analytics, API key or runtime dependency. Serve the contents of dist at the root of any HTTPS static host. HTTPS or localhost is needed for crypto.randomUUID. The .openai folder contains only hosting metadata for the original site. Omit it for independent deployments.

## Try it

- Search for Uber to compare Gold and Platinum. Open a result for its issuer link. Bookmark it and visit Saved.
- Select your products in My cards. Add offer lets you enter a targeted deal, assign a card, record expiry and mark it activated. Personal offers are automatically saved. Open one to edit or delete it.
- Expired entries disappear from Discover and My cards after a refresh. Saved personal entries stay available for review. Public bookmarks are shown only while the source still lists the offer and its checks pass. Expiration uses the browser's local end of day. Check issuer time zones.
- Change language in the header. Merchant names, card names and user-entered text retain their original spelling.

## Daily issuer data

[Refresh history and manual runs](https://github.com/Jameslovecs/perkfolio/actions/workflows/refresh.yml) · [Latest feed](https://raw.githubusercontent.com/Jameslovecs/perkfolio/main/dist/feed.json)

The public repository runs a standard Linux GitHub Actions job daily at 12:17 UTC. GitHub can delay scheduled runs. No paid runners or external API keys are needed. The workflow uses the job-scoped GitHub token to commit only dist/feed.json. The deployed page reads the public JSON at startup, when reopened and hourly. It sends no search or wallet data with the request. For a fork, change feedURL in dist/live.js and enable Actions on the default branch.

- Merchant offers are **targeted**. The parser imports supported spend/credit formats from Amex Offers and featured maximum cash back from Chase Offers. Check your bank before spending. Chase’s public headlines omit restrictions. There is no personal account access or Citi targeted feed.
- Card benefits use curated bilingual summaries. Each refresh checks selected key phrases against official product pages. This checks specific amounts and conditions, not every exclusion. To change coverage, update both rules.json and dist/data.js, verify the official terms and redeploy the static site. Daily feed changes do not require deployment.
- Incomplete reads get a second attempt. Missing or changed terms suppress unmatched records. The job publishes partial coverage and signals a failure for review. Check the workflow logs for the source key, compare the official page and update the rule and summary together. Run the workflow again and verify the feed timestamp, source status and site. Results marked as snapshots are browser-cached or bundled. Public data older than 36 hours is hidden.
- Click the last check time for per-source timestamps. Record on my card creates an independent local copy after you verify eligibility. It does not enroll you or track subsequent changes.

For a manual check from the project root, use Python 3.10+ and curl with outbound HTTPS. These commands overwrite the local snapshot only.

```sh
python3 -m unittest test_refresh
python3 refresh.py
python3 refresh.py --check
```

## Privacy

No bank connection, automatic enrollment, shared submission database or account sync. Saving is local to the current browser profile and origin (localStorage key perkfolio). Clearing site data removes entries. Never enter card numbers, login credentials or sensitive account data.

## Tests

With Node 22 or newer run the following from the repository root.

```sh
npm install --no-save --package-lock=false --ignore-scripts jsdom@26
node test.cjs
```

The DOM test simulates dialog opening and confirmation. For visual QA check the grid, wallet dialog, offer editor and keyboard focus in desktop and mobile browsers.
