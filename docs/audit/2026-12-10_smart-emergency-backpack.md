# Smart 72-hour emergency backpack on the homepage

2026-12-10T18:22:44Z

- Reproduced the missing product benefits in a focused Vitest test before changing the section.
- Updated the Spanish and English copy to explain expiry alerts, shared family location and backup charging. The existing external product link remains the call to action.
- Used the official KEC app symbol with the brand name in a text lockup. The PNG is byte-identical to [the KEC app asset](https://github.com/Waterproof82/kec-app/blob/main/public/icons/icon-192.png), Git blob `32d33bc5f80f1fe8d517450d97dc29715bb4e854`.
- Described the section in the homepage JSON-LD and `llms.txt`, refreshed the agent index checksum and updated the homepage sitemap source list.
- Passed lint, TypeScript, Knip, Jest (1,757 passed, 101 skipped before the build), Vitest (277 passed), the production build and the SEO regression suite (368 passed). Checked that the built HTML, logo, JSON-LD and extracted Markdown agree. The isolated Chromium launch could not establish its sandbox.
