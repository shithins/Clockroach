# On-page SEO / AEO audit — Clockroach homepage

**Page:** https://clockroach.work/
**Primary query:** free time tracker for companies
**Secondary:** open-source time tracker, self-hosted time tracker, work time tracker
**Role:** commercial homepage

## Score after the rewrite

| Dimension | Result | Notes |
|---|---|---|
| Title tag | Pass | 58 chars, primary phrase first, brand last |
| Meta description | Pass | 154 chars, primary phrase + differentiators |
| Header structure | Pass | One H1; six H2 sections; H3s only inside features |
| Body content | Pass | Answer-first intro, comparison table, 15-question FAQ |
| Internal links | Pass | Header/footer, setup, pricing, contact, GitHub; keyword-rich anchors |
| Images/media | Pass | Logo + OG alt describe “free time tracker for companies”; OG 1200×630 |
| URL slug | Pass | `/` is correct for the homepage |
| On-page schema | Pass | Organization, WebSite, WebPage, SoftwareApplication, FAQPage (15) |

## Critical fixes made

1. **The page was client-only.** `<ClockroachSite client:only="react" />` meant the H1, body copy, and FAQ were absent from the server HTML. Switched to `client:load`, so the page is server-rendered and hydrated.
2. **Keyword-stuffed headings removed.** Repeated “Free Time Tracker for Companies” headings replaced with natural, intent-led headings:
   - “A free time tracker for companies that own their data”
   - “Why teams outgrow per-seat time trackers”
   - “A time tracker, not a data broker”
   - “Set up team time tracking in three steps”
   - “How Clockroach compares with typical time trackers”
   - “Time tracking questions, answered”
3. **FAQ heading fixed.** “AEO-OPTIMIZED FAQ” and “Free Time Tracker for Companies — FAQ” replaced with “COMMON QUESTIONS” and “Time tracking questions, answered.”
4. **Exact competitor names removed** from the H2, comparison table, body copy, and metadata. The page now says “typical time trackers” / “typical per-seat tools.”
5. **FAQ expanded from 3 to 15 questions**, with direct 40–60 word answers. All answers are present in the HTML (collapsed sections use `display:none`, not conditional rendering), so crawlers and AI answer engines can read them.
6. **Schema added/expanded:** Organization, WebSite, WebPage, SoftwareApplication (features, pricing, help/privacy URLs, dateModified), FAQPage (15 questions matching visible copy).
7. **Canonical + social metadata:** canonical URL, OG/Twitter title, description, 1200×630 OG image, image dimensions and alt.
8. **Discovery files added:** `robots.txt` (allows search + AI answer crawlers), `sitemap.xml`, `llms.txt`, `pricing.md`.
9. **Claims corrected for trust/E-E-A-T:** removed “free forever / no user limits”; now “free for unlimited employees; $10 one-time Team licence for manager tools.” Removed “GDPR-compliant” absolute claim in favour of “designed around data ownership; compliance depends on your own agreements.” Removed “third-party servers” (Supabase/Google are customer-chosen) in favour of “no Clockroach server in between.”
10. **CTA links fixed:** install buttons no longer point to the generic `https://github.com`; header CTA goes to `/setup`, footer “Install” goes to `/setup`, repo links go to `github.com/shithins/Clockroach`.

## E-E-A-T / AEO notes

- The page now defines the product in the first paragraph: Chrome extension, team time tracking, own Supabase/Google Sheets, no Clockroach server.
- Comparison table answers “how is it different” without naming competitors.
- FAQ covers pricing, backends, reports/approvals, offline, GDPR, audience, and account questions.
- Visible “Updated Dec 2026” and `dateModified` signal freshness.
- No invented ratings, review counts, or awards.

## Keyword pass

See [KEYWORD_MAP.md](KEYWORD_MAP.md) for the page/heading/anchor mapping.

- H1: “A free time tracker for companies that own their data.”
- H2s: self-hosted time tracker; work time tracker setup; FAQ about free time tracking for companies.
- H3s: self-hosted time tracker; open-source time tracker.
- FAQ heading: “Frequently asked questions about free time tracking for companies.”
- Titles/descriptions on About, Setup, Pricing, Privacy and Contact reflect the supporting keywords without repeating them sitewide.
- URLs stay stable (`/`, `/about/`, `/setup/`, `/pricing/`, `/privacy/`, `/contact/`); no keyword-stuffed slugs.

## Remaining work (not done here)

- Submit `sitemap.xml` to Google Search Console and Bing Webmaster Tools.
- Add real customer quotes/case studies with names and permission; do not invent them.
- Build a proper `/pricing` page (currently `pricing.md` is machine-readable only).
- Add a small number of genuinely useful comparison/guide articles targeting long-tail queries; avoid thin AI-generated pages.
- Earn third-party mentions (GitHub, review sites, communities) — AI recommendations depend heavily on consensus outside the site.
- Re-check the OG image and schema in Google Rich Results Test after deployment.

## Files changed

- `src/pages/index.astro` — metadata, schema, `client:load`
- `src/components/ClockroachSite.tsx` — headings, body copy, comparison, FAQ rendering
- `src/data/faqs.ts` — shared FAQ source used by page + schema
- `src/layouts/Layout.astro` — canonical, OG/Twitter, robots meta
- `src/components/Header.astro`, `Footer.astro`, `ClockroachSite.tsx` — CTA/footer links
- `src/pages/about.astro`, `setup.astro`, `privacy.astro`, `contact.astro` — titles/descriptions, about claims
- `public/robots.txt`, `sitemap.xml`, `llms.txt`, `pricing.md`, `og-image.png`
