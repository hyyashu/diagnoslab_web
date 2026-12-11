# Porting rules: Next.js `apps/website` → Astro `apps/diagnos_website`

> **Update 2026-12-11:** this site is live, the Next.js app (`apps/website`) has
> been deleted, and this folder was renamed from `apps/website-astro` to
> `apps/diagnos_website` (package `@diagno/website`). Deploy with
> `pnpm deploy:website`. Mentions of `apps/website/` below are the old Next
> source; it's in git history (before commit "chore: remove the Next.js site").

Read PLAN.md first for the why. This file covers how each file is converted.
The Next.js source in `apps/website/src/` is the reference and is **read only**.
Do not edit anything under `apps/website/`.

## The goal

Every page must look and behave exactly like it does now, and ship as little
JavaScript as possible:
- Same markup, the same Tailwind classes and the same text.
- Same links, the same `aria-*`, and the same JSON-LD.

Keep the original code comments that explain *why* something is the way it is.

## What becomes what

| Original | Becomes |
|---|---|
| Server component (no `"use client"`), no island inside | `.astro` file, unless an island renders it (next row) |
| Any component rendered **inside an island** (cards, catalog controls, `SectionHead`, `Responsive`, `Icon`, `BookButton`) | Preact `.tsx`, ported almost verbatim. `.astro` files use it too: Astro renders it to HTML at build time and ships no JS for it |
| `"use client"` component with real state (forms, search, test/package browsers, package shelf) | Preact island in `src/islands/`, used from an `.astro` file with `client:idle` (or `client:visible` when it's far below the fold) |
| `"use client"` component whose only state is open/closed or tab/page (accordion, menu, show-all, scroll-spy, lazy map, carousel) | `.astro` with the same markup, plus a small `<script>` in the same file that toggles classes and attributes. Use `data-*` hooks and `querySelectorAll`, so the component can appear several times on a page |
| `page.tsx` | `src/pages/…/*.astro`, wrapped in `SiteLayout` (or `AdsLayout` for `/lp/`) |
| Page-local `components/`, `content.ts`, `details.ts` | `src/features/<page>/` (Astro would turn files in `src/pages/` into URLs) |

**An island must be placed by an `.astro` file.** A `client:*` directive only works in
`.astro`. So any component that contains an island must itself be `.astro`, or it must
receive the island through a slot.

## `.astro` conversion

- `className` → `class`. Keep the class strings byte-for-byte.
- `<Link href>` → `<a href>`. `next/image` `<Image>` → `<img>` with the same `src`, `alt`,
  `width`, `height` and `className`.
  - `priority` → `loading="eager" fetchpriority="high"`.
  - Otherwise use `loading="lazy" decoding="async"`, the same as Next did.
- React `key` props are dropped.
- `aria-hidden` (boolean) → `aria-hidden="true"`.
- `{/* comment */}` inside markup → `<!-- comment -->`, or drop it if it's trivial.
- Children → `<slot />`. A ReactNode prop (for example `aside`) → a named slot.
- Icons in `.astro`: `import { ArrowRight } from "@lucide/astro"`, then
  `<ArrowRight class="size-4" aria-hidden="true" />`.
  - `fill="currentColor"` passes through.
  - Lucide 1.x dropped brand icons. Use `@/components/ui/InstagramIcon.astro`.
- `dangerouslySetInnerHTML={{ __html }}` → `set:html={…}`.
- `Astro.url.pathname` replaces `usePathname()`. Pages are static, so it's known at
  build time.
- JSON-LD: `<JsonLd data={…} />` from `@/components/seo/JsonLd.astro`. There are also
  `FaqJsonLd.astro` and `HomeCollectionJsonLd.astro`.

## Preact `.tsx` conversion (shared components and islands)

- Import hooks from `"preact/hooks"` and types from `"preact"`:
  - `ComponentChildren` replaces `ReactNode`.
  - `TargetedEvent<HTMLInputElement>` and `TargetedSubmitEvent<HTMLFormElement>`,
    imported from `"preact"`, replace React event types. Preact 11 has no
    `JSX.TargetedEvent`.
- Icons come from `"lucide-preact"`, with the same names as lucide-react.
- `className` is fine in Preact. Keep it so diffs stay small.
- **Text inputs:** use `onInput`, not `onChange`. React's `onChange` fires on every
  keystroke; the DOM's does not. Read `e.currentTarget.value`.
- Remove `"use client"`, `next/link`, `next/image` and `next/dynamic` (import
  directly instead).
  - `useRouter().push(url)` → `window.location.assign(url)`.
  - `usePathname()` → `window.location.pathname` inside effects, or pass the path in
    as a prop from the `.astro` parent.
- Island props must be JSON-serialisable: plain data, no functions, no JSX.
  - Static markup an island wraps can be passed as a slot: from `.astro`,
    `<Fragment slot="head">…</Fragment>` arrives as the `head` prop.
- **Don't use `useId`.** Under Astro, Preact 11 numbers it from the same seed in every
  island, so two islands on a page produce the same id. Use a fixed id, or one built
  from a prop (see `islands/EnquiryCard.tsx`'s `idPrefix`).
- **Sanitised inputs:** when an `onInput` handler cleans the value (digits only, for
  example), write the clean value back to `e.currentTarget.value`. Preact doesn't
  redraw an input whose state didn't change, so the rejected character would stay on
  screen.

## Shared pieces that already exist (use them, don't rewrite them)

- `@/layouts/SiteLayout.astro`, `@/layouts/AdsLayout.astro`, `@/layouts/BaseLayout.astro`
  - Props: `meta?: PageMeta`.
  - Slot `head` for extra `<head>` tags, such as an LCP image preload or an inline
    script that must run before GTM.
- `@/lib/schema`: `PageMeta` is the old Next `metadata` object (same keys).
  - Pass the page's old `metadata` / `generateMetadata` result unchanged as
    `<SiteLayout meta={…}>`. `components/seo/Seo.astro` applies Next's merge rules,
    including the title template " | Diagnos Lab".
  - `detailMeta()` returns `PageMeta`.
- `@/components/ui/`:
  - `.astro`: `Logo.astro`, `Breadcrumbs.astro`, `InstagramIcon.astro`.
  - `.tsx`: `Icon.tsx`, `SectionHead.tsx`, `Responsive.tsx`.
  - Helpers: `button.ts` (`buttonClass`) and `shell.ts` (`shell`).
- `@/components/cards/BookButton.tsx`: same props as before (`form`, `className`,
  children). It renders a plain `<button data-contact=…>`.
- **Contact sheet:** there is one per page, mounted by the layouts. Anything that used to
  render its own `<ContactSheet isOpen … topic="X" />` plus a button that opens it
  becomes just the button, spread with `contactAttr({ topic: "X" })` from
  `@/lib/contactSheet`.
  - In `.astro`: `<button {...contactAttr({ topic: "Home collection" })}>`.
  - In `.tsx`: the same spread.
  - `item` and `sourceData` can go in the request too. No state, no script.
- `@/islands/useLeadForm.tsx`: `useLeadForm`, `FieldError`, `leadIntent`, `topicValue`
  (Preact port; inputs use `onInput`).
- `@/scripts/analytics`:
  - `capture(event, props)` replaces `posthog.capture`.
  - `withPosthog(fn)` replaces any other `posthog.*` use.
  - Never import `posthog-js` directly, and never check
    `process.env.NEXT_PUBLIC_POSTHOG_*`; `analytics` handles that.
- `@/lib/*` and `@/data/*.json` are copied unchanged. Env vars are
  `import.meta.env.PUBLIC_*`.

## Links need their trailing slash

Next's `<Link>` added the trailing slash itself (`trailingSlash: true`). A plain `<a>`
doesn't. Write `/tests/${slug}/`, not `/tests/${slug}`. Every internal URL ends in `/`.

## Checking your work

- `pnpm --filter @diagno/website build`. Run `astro check` if types are in doubt.
  Other people are porting other folders at the same time, so the build can fail on
  their files. Only fix failures in files you own.
- Compare your output against the live page (https://diagnoslab.in/…). Fetch the
  HTML with curl and check that the visible markup and classes match.

- Compare script: `python3 -I /private/tmp/claude-501/-Users-hyyashu-Projects-DiagnosLab-Diagnoslab-com/c027b705-5ff3-48d2-8329-a7da8c5d831c/scratchpad/tools/compare_live.py <outDir> /path/ …`
  diffs your built page against live. It checks the title, meta tags, canonical,
  JSON-LD (parsed), H1, internal links and visible text.
  - The live site was built from an older commit, so small wording differences where
    the source has changed are expected. Check the old source before "fixing" one.
- `pnpm astro check` doesn't run on this machine (a missing native binding). Rely on
  the build plus `npx tsc --noEmit -p .` filtered to your files.
