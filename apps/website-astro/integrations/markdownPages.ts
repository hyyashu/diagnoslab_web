import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { NodeHtmlMarkdown } from "node-html-markdown";
import { parse, type HTMLElement } from "node-html-parser";

/* A plain-markdown copy of every indexable page, for AI assistants and
   their crawlers (ChatGPT, Perplexity, Claude…), which read text far more
   reliably than a styled page. After the build, each page's <main> is
   converted:

     /                             → /index.md
     /tests/                       → /tests.md
     /tests/complete-blood-count/  → /tests/complete-blood-count.md

   Pages marked noindex (landing pages, thank-you, 404) get none. Each page
   links its copy with <link rel="alternate" type="text/markdown">
   (components/seo/Seo.astro) and llms.txt explains the rule. Nothing here
   reaches the browser: it runs at build time only. */

const SITE = "https://diagnoslab.in";

/* What a reader of the text doesn't need: page furniture, forms, icons,
   and the phone-only copies of text that is also shown on desktop. */
const DROP = [
  "script", "style", "noscript", "template", "svg", "img", "picture", "iframe",
  "form", "input", "select", "textarea", "nav", "[aria-hidden=true]", "#contact",
];

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function markdownPath(pagePath: string) {
  const clean = pagePath.replace(/\/+$/, "");
  return clean === "" ? "/index.md" : `${clean}.md`;
}

function toMarkdown(html: string, pagePath: string): string | null {
  const doc = parse(html);
  const robots = doc.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "";
  if (/noindex/.test(robots)) return null;
  const main = doc.querySelector("main");
  if (!main) return null;

  for (const sel of DROP) main.querySelectorAll(sel).forEach((el) => el.remove());
  /* An accordion's button holds the question and the next element its
     answer: keep the question as a heading. Every other button (Book,
     Show all, chips, pager) is only a control. */
  main.querySelectorAll("button").forEach((b: HTMLElement) => {
    const text = b.text.replace(/\s+/g, " ").trim();
    if (b.hasAttribute("aria-expanded") && !b.hasAttribute("data-contact") && b.nextElementSibling && text) {
      b.replaceWith(parse(`<h3>${escapeHtml(text)}</h3>`));
    } else b.remove();
  });
  /* Responsive text: "md:hidden" is the phone wording of something also
     written out for desktop ("hidden md:inline"). Keep the desktop one. */
  main.querySelectorAll("[class]").forEach((el: HTMLElement) => {
    if (el.classList.contains("md:hidden")) el.remove();
  });
  /* Flex layouts put words side by side with no space between the
     elements ("Parameters" "20 tests"); add one so they don't run together. */
  main.querySelectorAll("*").forEach((el: HTMLElement) => {
    const next = el.nextSibling;
    if (next && next.nodeType === 1) el.insertAdjacentHTML("afterend", " ");
  });
  /* Absolute links, so the text makes sense on its own. */
  main.querySelectorAll("a[href]").forEach((a: HTMLElement) => {
    const href = a.getAttribute("href")!;
    if (href.startsWith("/")) a.setAttribute("href", SITE + href);
  });

  let body = NodeHtmlMarkdown.translate(main.innerHTML, { bulletMarker: "-", maxConsecutiveNewlines: 2 });
  body = body
    .replace(/\[\s*\]\([^)]*\)/g, "") // links with no text (icon-only)
    .replace(/^[ \t]*-[ \t]*$/gm, "") // list items left empty
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const title = doc.querySelector("title")?.text.trim() ?? "";
  const description = doc.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
  const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? SITE + pagePath;
  const yaml = (s: string) => JSON.stringify(s);
  return `---\ntitle: ${yaml(title)}\ndescription: ${yaml(description)}\nurl: ${canonical}\n---\n\n${body}\n`;
}

export default function markdownPages(): AstroIntegration {
  return {
    name: "diagnoslab:markdown-pages",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        let written = 0;
        const walk = (folder: string) => {
          for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
            const full = path.join(folder, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.name === "index.html") {
              const pagePath = "/" + path.relative(out, folder).split(path.sep).filter(Boolean).map((s) => s + "/").join("");
              const md = toMarkdown(fs.readFileSync(full, "utf8"), pagePath);
              if (md === null) continue;
              fs.writeFileSync(path.join(out, markdownPath(pagePath)), md);
              written++;
            }
          }
        };
        walk(out);
        logger.info(`${written} markdown copies written`);
      },
    },
  };
}
