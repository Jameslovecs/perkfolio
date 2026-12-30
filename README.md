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
- Expired entries disappear from Discover and My cards after a refresh. Saved entries stay available for review. Expiration uses the browser's local end of day. Check issuer time zones.
- Change language in the header. Merchant names, card names and user-entered text retain their original spelling.

## Scope and privacy

Public US benefits are manually summarized from issuer links in dist/data.js. Each product key maps to a source and a card label. Check issuer terms before relying on a benefit. Add catalog rows using the existing bilingual schema, optional ISO expiry and a unique merchant/card combination. Some products are available only for personal entries.

No bank connection, automatic enrollment, automated feed, shared submission database or account sync. Saving is local to the current browser profile and origin (localStorage key perkfolio). Clearing site data removes entries. Never enter card numbers, login credentials or sensitive account data.

## Tests

With Node 22 or newer run the following from the repository root.

```sh
npm install --no-save --package-lock=false --ignore-scripts jsdom@26
node test.cjs
```

The DOM test simulates dialog opening and confirmation. For visual QA check the grid, wallet dialog, offer editor and keyboard focus in desktop and mobile browsers.
