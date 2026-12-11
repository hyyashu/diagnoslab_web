# Astro website: files and folder plan

> **Update 2026-12-11:** this site is live, the Next.js app (`apps/website`) has
> been deleted, and this folder was renamed from `apps/website-astro` to
> `apps/diagnos_website` (package `@diagno/website`). Deploy with
> `pnpm deploy:website`. Mentions of `apps/website/` below are the old Next
> source; it's in git history (before commit "chore: remove the Next.js site").

Status: **live** on diagnoslab.in since 2026-12-11.
PORTING.md has the conversion rules used.

A new project in `apps/diagnos_website/` that rebuilds the public site
(diagnoslab.in) in Astro 7. `apps/website/` (Next.js) stays untouched and live until
the new one is checked and you switch the deploy over.

## Why

- Speed and size. The live home page ships about 330 KB of compressed JavaScript.
  About 150 KB of that is the React and Next.js runtime. More than half of every HTML
  file (56% on the home page) is a second copy of the page that Next.js adds for React.
- The Next.js setup is giving trouble: right now `next build` fails on this Mac while
  downloading Google fonts, so `pnpm deploy:website` doesn't work.

## What must not change

- **Every URL**, with the trailing slash (`/tests/complete-blood-count/`), so Google
  keeps its index and ads keep their landing pages.
- Titles, descriptions, canonicals, Open Graph tags, every JSON-LD block, sitemaps,
  `robots.txt`, `llms.txt`, and the `.htaccess` redirects.
- Tracking: GTM, Google Ads click IDs (gclid, gbraid, wbraid), lead attribution,
  PostHog events, the Ads call and lead conversions, and the ReplyBash chat.
- Lead forms post to the same API with the same data.
- How the site looks. The same Tailwind classes and design tokens are carried over.
- The deploy target: static files in `out/`, uploaded to Hostinger over SSH.

## Main decisions (my calls)

1. **Most components become `.astro` files.** They turn into plain HTML at build
   time and send no JavaScript.
2. **Only 9 stateful pieces are Preact "islands"**, in `src/islands/`. Preact is
   about 4 KB instead of React's ~60 KB. These are the forms, search, and the
   test/package browsers.
3. **There's one contact sheet per page instead of one per Book button.** Any button
   with a `data-contact` attribute opens it: Book buttons on cards, the navbar, "How
   it works", and the detail pages' sticky bar. Today `/tests/` has hundreds of Book
   buttons, and each one is a React component.
4. **Simple interactions move to native HTML or a few lines of script:**
   - FAQ accordions and footer link groups become `<details>`, with no JS.
   - The floating Call/WhatsApp buttons need no JS, because the page path is known at
     build time.
   - The mobile menu, the package tabs, the policy scroll-spy, the map that loads when
     scrolled into view, the partner logo carousel, and "Show all" each get a small
     `<script>` inside its own `.astro` file.
   - The partner carousel drops the `embla-carousel` library and uses CSS scroll-snap
     instead.
5. **PostHog loads after the page is idle**, not before it appears. Today it is 120 KB
   in front of the page.
6. **Fonts are self-hosted files** in `public/fonts/` with `@font-face`. Nothing is
   downloaded from Google at build time, which is what breaks the Next build now.
7. **Images stay as they are:** the existing `.avif` files in `public/images/`, served
   with plain `<img>`, the same as today.
8. **Data and helpers are copied almost unchanged:** `src/data/*.json` and `src/lib/`.
   The only edits are environment variable names (`NEXT_PUBLIC_*` → `PUBLIC_*`) and
   removing Next imports.
9. **Page-specific parts live in `src/features/<page>/`.** Astro turns every file
   inside `src/pages/` into a URL, so a page's own sections and its text content
   (`content.ts`, `details.ts`) can't sit next to it the way they do in Next.

## Folder structure

```
apps/diagnos_website/
├── PLAN.md                    this file
├── package.json               @diagno/website (astro, @astrojs/preact, preact,
│                              tailwindcss, @tailwindcss/vite, lucide icons, posthog-js)
├── astro.config.mjs           site https://diagnoslab.in, trailingSlash "always",
│                              build.format "directory", outDir "out", Preact, Tailwind
├── tsconfig.json              Astro strict preset, "@/*" → src/*
├── .env.example               PUBLIC_POSTHOG_PROJECT_TOKEN, PUBLIC_POSTHOG_HOST,
│                              PUBLIC_GADS_ID, PUBLIC_GADS_CALL_LABEL,
│                              PUBLIC_GADS_LEAD_LABEL, DEPLOY_DOMAIN
├── deploy.sh                  same as website/delopy.sh, spelled right, uploads out/
├── public/                    copied to out/ as-is
│   ├── .htaccess              same rules; cache rule points at /_astro/ not /_next/
│   ├── favicon.ico
│   ├── llms.txt
│   ├── fonts/                 inter-*.woff2, plus-jakarta-sans-*.woff2, inter-rupee-v1.woff2
│   └── images/                copied unchanged (about/, hero/, radiology/, tie-ups/, logos, og-image.jpg)
└── src/
    ├── pages/                 one file per URL, same URLs as today
    │   ├── index.astro                          /
    │   ├── 404.astro                            404 page (noindex)
    │   ├── aboutUs.astro                        /aboutUs/
    │   ├── book-a-test.astro                    /book-a-test/
    │   ├── contact-us.astro                     /contact-us/
    │   ├── corporate.astro                      /corporate/
    │   ├── ecg.astro                            /ecg/
    │   ├── policy.astro                         /policy/
    │   ├── radiology.astro                      /radiology/
    │   ├── services.astro                       /services/
    │   ├── thank-you.astro                      /thank-you/
    │   ├── xray.astro                           /xray/
    │   ├── area/[slug].astro                    /area/jugsalai/ …
    │   ├── packages/index.astro                 /packages/
    │   ├── packages/[slug].astro                /packages/nd-plus/ …
    │   ├── tests/index.astro                    /tests/
    │   ├── tests/[slug].astro                   /tests/complete-blood-count/ …
    │   ├── ultrasound-in-jamshedpur/index.astro
    │   ├── ultrasound-in-jamshedpur/[scan].astro
    │   ├── lp/[slug].astro                      paid landing pages (noindex)
    │   ├── robots.txt.ts
    │   ├── search-index.json.ts                 what the search box loads on first focus
    │   ├── sitemap.xml.ts                       sitemap index
    │   ├── sitemap-main.xml.ts
    │   ├── sitemap-tests.xml.ts
    │   ├── sitemap-packages.xml.ts
    │   └── sitemap-radiology.xml.ts
    │
    ├── layouts/
    │   ├── BaseLayout.astro       <html>, <head> (Seo, fonts, global.css), tracking, chat widget
    │   ├── SiteLayout.astro       Navbar, Footer, FloatingCTA, business JSON-LD, ContactSheet
    │   └── AdsLayout.astro        landing-page header/footer (no nav), ContactSheet
    │
    ├── components/            shared, HTML-only (no JavaScript unless noted)
    │   ├── seo/
    │   │   ├── Seo.astro                  title template "… | Diagnos Lab", description,
    │   │   │                              canonical, OG, Twitter, keywords, robots
    │   │   ├── JsonLd.astro
    │   │   ├── FaqJsonLd.astro
    │   │   ├── HomeCollectionJsonLd.astro
    │   │   └── LocalBusinessJsonLd.astro  (moved out of the Next site layout)
    │   ├── layout/
    │   │   ├── Navbar.astro               + small script: mobile menu; holds SiteSearch island
    │   │   ├── Footer.astro               link groups as <details> on phones
    │   │   ├── FloatingCTA.astro
    │   │   └── Tracking.astro             GTM, Ads click IDs, PostHog loader, ReplyBash
    │   ├── ui/
    │   │   ├── Breadcrumbs.astro
    │   │   ├── Icon.astro
    │   │   ├── Logo.astro
    │   │   ├── Responsive.astro
    │   │   ├── SectionHead.astro
    │   │   ├── button.ts                  class helpers, unchanged
    │   │   └── shell.ts
    │   ├── cards/
    │   │   ├── BookButton.astro           <button data-contact=…>, opens the ContactSheet
    │   │   ├── CheckupPackageCard.astro
    │   │   ├── LabTestCard.astro
    │   │   ├── PackageListingCards.astro
    │   │   ├── ScanCard.astro
    │   │   └── ScanTypeCard.astro
    │   ├── home/
    │   │   ├── HomeHero.astro             hero photo as a plain high-priority <img>
    │   │   ├── QuickActions.astro
    │   │   ├── TrustBand.astro
    │   │   ├── MostBookedTests.astro
    │   │   ├── CheckupPackages.astro
    │   │   ├── PackageShelf.astro         + small script: tabs
    │   │   ├── HealthConcerns.astro
    │   │   ├── RadiologyImaging.astro
    │   │   ├── CollectionSteps.astro
    │   │   └── content.ts
    │   ├── sections/
    │   │   ├── Faq.astro                  <details name="faq">, first one open
    │   │   ├── FaqCards.astro
    │   │   ├── FeaturedPackages.astro
    │   │   ├── FeaturedTests.astro
    │   │   ├── FindUsAreas.astro
    │   │   ├── FindUsPanel.astro
    │   │   ├── GoogleReviews.astro        + small script: loads the reviews widget
    │   │   ├── HowItWorks.astro
    │   │   ├── MapEmbed.astro             + small script: loads the map when scrolled to
    │   │   ├── PatientReviews.astro
    │   │   ├── ScanServicePage.astro      shared body of /ecg/, /xray/ …
    │   │   ├── ServicePageHero.astro
    │   │   ├── WhyPoints.astro
    │   │   └── labWhyPoints.ts
    │   └── detail/                        test and package detail pages
    │       ├── DetailBreadcrumb.astro
    │       ├── DetailParts.astro          the remaining shared blocks of detailParts.tsx
    │       ├── ProfileList.astro          + small script: "Show all" on phones
    │       └── DetailStickyBar.astro      Book button uses data-contact
    │
    ├── features/              parts used by one page only (moved out of the Next app/ folders)
    │   ├── about/             AboutHero.astro, Journey.astro, WhyTrust.astro
    │   ├── area/              ServicesStrip.astro, content.ts
    │   ├── book-a-test/       BookHero.astro, BookingSteps.astro, Coverage.astro,
    │   │                      PrescriptionBand.astro, content.ts
    │   ├── contact-us/        ContactHero.astro, OneInbox.astro, VisitCentre.astro
    │   ├── corporate/         Hero.astro, Partners.astro (+ small carousel script), WhyPartner.astro
    │   ├── lp/                offers.ts
    │   ├── packages/          PackageDetail.astro, SimilarPackages.astro, content.ts, details.ts
    │   ├── policy/            PolicyNav.astro (+ small scroll-spy script), content.ts
    │   ├── radiology/         RadiologySection.astro, content.ts
    │   ├── services/          ServiceGroupSection.astro, content.ts
    │   ├── tests/             TestDetail.astro, SimilarTests.astro, details.ts
    │   ├── thank-you/         LeadConversion.astro (+ small script: Ads lead conversion)
    │   └── ultrasound/        PregnancyScans.astro, PrepareSection.astro, ScanDetail.astro,
    │                          ScansOffered.astro, content.ts
    │
    ├── islands/               Preact, the only components that ship JavaScript
    │   ├── ContactSheet.tsx       one per page; opens for any [data-contact] click
    │   ├── SiteSearch.tsx         navbar, home hero and 404 search
    │   ├── CallbackForm.tsx       service pages, book-a-test, landing pages
    │   ├── ContactForm.tsx        /contact-us/
    │   ├── CorporateForm.tsx      /corporate/
    │   ├── EnquiryCard.tsx        enquiry form on test/package detail pages
    │   ├── TestBrowser.tsx        /tests/ filter, sort, search
    │   ├── PackageBrowser.tsx     /packages/ filter, sort
    │   ├── CatalogControls.tsx    shared by the two browsers
    │   └── useLeadForm.ts         shared form logic, validation, submit, attribution
    │
    ├── scripts/               shared browser code imported by components
    │   └── analytics.ts           starts PostHog when the page is idle; capture() helper
    │
    ├── lib/                   copied from apps/website/src/lib, minimal edits
    │   ├── api.ts  attribution.ts  centres.ts  contact.ts  faq.ts  format.ts  gtag.ts
    │   ├── leadConversion.ts  leadMeta.ts  leadValidation.ts  metaDescription.ts
    │   ├── schema.ts              detailMeta() returns Seo props instead of Next Metadata
    │   ├── sitemaps.ts
    │   └── catalog/               index.ts  packages.ts  source.ts  tests.ts  types.ts
    ├── data/                  copied unchanged
    │   └── areasServed.json  packages.json  radiologyServices.json  reviews.json
    │       tests.json  ultrasoundScans.json
    ├── styles/
    │   └── global.css             from globals.css (Tailwind v4, design tokens, @font-face)
    └── env.d.ts                   types for the PUBLIC_* variables
```

Not carried over:
- `global-error.tsx`: there's no React app to crash. PostHog still records errors.
- `heroImage.tsx` and `instrumentation-client.ts`: these were Next.js workarounds.
- The `.txt` RSC payload files Next writes beside every page.

## Repo wiring

- `pnpm-workspace.yaml` already includes `apps/*`, so the new app is picked up automatically.
- New root scripts: `dev:astro`, `build:astro` and `deploy:astro`. The existing
  `build` and `deploy:website` are left alone until the switch.
- Switching over means deploying `apps/diagnos_website/out/` instead. After that,
  `apps/website/` can be deleted and the new folder renamed. That's a separate decision.

## How it gets checked before the switch

The local Next build is broken, so the comparison is against the live site:
- Every URL in the live sitemaps must return 200 from the Astro build. Title,
  description, canonical, H1 and JSON-LD must match the live page.
- Screenshots at 375 px and 1440 px of the same 16 pages as the October speed report,
  compared side by side with live.
- Lighthouse on those 16 pages, plus JavaScript and HTML size per page against today's
  numbers.
- A test lead from each form, tagged as a test. Check that it reaches the API with
  the same attribution fields.

## Changes made while building

- **Components that islands render are Preact `.tsx`**, not `.astro`. That covers the
  cards, catalog controls, `SectionHead`, `Responsive`, `Icon` and `BookButton`. Astro
  still renders them to plain HTML when a page uses them outside an island, so they
  send no JavaScript there.
- **The paid landing pages (`ce800da`)** were ported too: the photo slider
  (`features/lp/Gallery.astro`, CSS scroll-snap) and "Book this scan". The contact
  sheet gained "Which scan?", a custom phone number, a custom WhatsApp text, and
  closing on the back gesture (`lib/contactSheet.ts`).
- **Markdown copy of every indexable page**, for AI assistants:
  - `integrations/markdownPages.ts` writes `/tests/complete-blood-count.md`,
    `/tests.md`, `/index.md` and so on (184 files) after each build.
  - Each page links its copy with `<link rel="alternate" type="text/markdown">`, and
    llms.txt explains the rule.
  - Landing pages, thank-you and 404 (all noindex) get none.
- **`deploy.sh`** is `delopy.sh` with the name fixed and **without** the hardcoded SSH
  password. The password comes only from `.env`.
- **Root scripts:** `pnpm dev`, `pnpm build`, `pnpm deploy:website`.
