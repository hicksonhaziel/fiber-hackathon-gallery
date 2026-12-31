# Fiber Hackathon Gallery

[Open the gallery](https://fiber-hackathon-gallery.vercel.app/) · [Project JSON](./public/projects.json) · [Category counts and missing links](./REPORT.md) · [Evidence by listing](./sources.json)

A one-page community gallery of projects from the December 2026 Fiber Network Product Hackathon. Built by the Hasp team in a separate repository. Unofficial community gallery. Not a ranking or winners list.

![Fiber Hackathon Gallery](public/art/share.jpg)

## Browse

- Search by name, description or category. Press `/` to focus search. Press Escape to dismiss a filter or dialog.
- Find a category by typing in the filter menu or tap its name on any card. Counts update as you search. Remove a selected category to keep the query or choose Clear all to start over. Switch between a grid and list, change the theme, or shuffle the filtered results.
- Open a project’s name or three-dot button for resources and a shareable link. Shared links open the details without starting a player.
- Choose Watch demo to load the official player when available. Provider links open the source directly. Unembeddable demos open on the original host.
- View or download the event poster from the header or footer. On narrow screens use the footer.
- [Send corrections or additions to @devhickson](https://t.me/devhickson).

## Run locally

Use Node 22.18 or later with npm. The site is static and needs no API keys, database or Hasp checkout.

```sh
npm ci
npm run dev
```

Vite prints the local URL. The production command runs TypeScript checks, the offline data tests and a Vite build. The deployable output is in `dist/`.

```sh
npm run build
npm run preview
```

## Check the gallery

```sh
npm test
npm run audit:roundup
npm run build
npm run test:browser
```

The live audit reads the first post through the public Discourse JSON endpoint, counts each category, lists missing links and compares every name, category and original URL in order. To inspect the complete source rows separately, run `npm run audit:roundup -- --extract /tmp/fiber-roundup.json` with a new output path. Use `--input path/to/topic.json` to replay a saved Discourse response offline. The website never needs to fetch the forum at runtime.

The browser check uses installed Chrome, serves the built static site, and saves diagnostics in `test-results/`. Set `CHROME_PATH` to use another Chromium executable or set `TEST_URL` to test a deployment. Checks include both themes, project links, search, shuffle, all 240 cards, narrow screens, keyboard navigation, accessibility rules, the poster download and player cleanup. Mock player responses test the click boundary and failure states without generating views. Verify real playback with the original host when making player changes.

## Update a listing

The public data array follows [the Nervos Talk roundup](https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-roundup/11600) in document order. The browser shuffles a copy with Fisher–Yates on every visit and retains that order within each search relevance group. No card has a special position.

| Field | Meaning |
| --- | --- |
| id | Stable unique key for sharing. Keep separate rows for projects that share a name. |
| name, category | Names and qualifiers as written in the post. |
| description | Short factual summary of the source description. |
| demoUrl | Exact original URL, or null when the project has no link in the roundup. |
| watch | Verified playback target, direct file, external page or folder. A null value means no confirmed demo target. |
| websiteUrl, repositoryUrl | Project site and source repository where identified. |
| logo, logoSource, logoStyle | Local WebP asset, its first-party provenance and optional background for legibility. Missing or broken images fall back to initials. |
| links, note | Additional resources and explanations of any corrections or uncertain links. |

Keep original URLs intact even if an alternative is available. Add supplementary evidence to `sources.json` and flag uncertainties in the note. Recheck the counts in `REPORT.md` and the expected source snapshot in `tests/gallery.test.mjs` when the roundup changes.

## How it works

Vite, TypeScript, CSS and Motion power the UI. The Geist font is served locally. The header uses the gallery name in text and shortens it to “Fiber Gallery” on small screens. The site has no custom favicon. The interface icons are original. Project marks belong to their creators. The default view renders 24 cards with lazy images and provides both Show more projects and Show all.

YouTube uses its privacy-enhanced player. Drive, Vimeo, Loom and Wistia use provider iframe URLs. X uses the official post widget. Vimeo’s SDK and the X widget load only on demand. Closing the dialog removes the player. The default theme is light. Explicit theme and layout preferences are saved in local browser storage.

## Poster credit

The supplied JPEG matches the “Show Me the Use Case” poster published by neon.bit in the [event announcement](https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371). The gallery provides the original on request and uses resized and cropped versions with softened edges and reduced brightness in its previews.

[Nervos Talk’s contribution terms](https://talk.nervos.org/tos) specify [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). The gallery shares its adaptations of the poster under the same terms. This notice covers the poster artwork. Third-party trademarks remain with their respective owners.

## Deploy

The Vercel project is `hickson-tech/fiber-hackathon-gallery`. The build uses `vercel.json`. From this repository, link the existing project and use a preview deployment to review changes.

```sh
vercel link --project fiber-hackathon-gallery --scope hickson-tech
vercel deploy --scope hickson-tech
```

Publish a checked version with `vercel deploy --prod --scope hickson-tech`. The social preview and canonical URL in `index.html` point to the production domain.

## Credits

[Roundup by Lotus on Nervos Talk](https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-roundup/11600) · [@uledjend’s ecosystem map](https://x.com/uledjend/status/2137995148277448839) · Made by the Hasp team
