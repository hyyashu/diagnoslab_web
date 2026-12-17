import fs from "node:fs";
import path from "node:path";
import { areas, getPackages, getTests, pregnancyScans, ultrasoundScans } from "@/lib/catalog";
import { cardName } from "@/lib/cardName";
import { generalFaq, labTestsFaq, packagesFaq, ultrasoundFaq } from "@/lib/faq";
import { isNoFasting, isOvernightFast, rupees } from "@/lib/format";
import { pageUrl } from "@/lib/schema";
import { packageDetails } from "@/features/packages/details";

/* /llms-full.txt: everything an AI assistant needs to answer questions
   about the lab, in one file. It starts with llms.txt, then lists every
   test, package, scan, area and FAQ once, from the catalogue. Joining the
   pages' .md copies instead would repeat the same FAQ and booking steps
   151 times. */

const price = (now: number, was: number) => (was > now ? `${rupees(now)} (was ${rupees(was)})` : rupees(now));

const fasting = (f: string) => {
  if (!f) return "ask when booking";
  if (isNoFasting(f)) return "not needed";
  return isOvernightFast(f) ? "10–12 hours" : f;
};

const tests = getTests().map(
  (t) =>
    `- [${cardName(t.title)}](${pageUrl(`/tests/${t.slug}/`)}): ${price(t.price, t.originalPrice)}. Fasting: ${fasting(t.fasting)}. Report: ${t.reporting}.${t.description ? ` ${t.description}` : ""}`,
);

const packages = getPackages().map((p) => {
  const profiles = packageDetails[p.slug]?.profiles;
  return [
    `### ${cardName(p.title)}`,
    `- Page: ${pageUrl(`/packages/${p.slug}/`)}`,
    `- Price: ${price(p.price, p.originalPrice)}`,
    ...(p.parameters > 0 ? [`- Tests included: ${p.parameters}`] : []),
    `- Fasting: ${fasting(p.fasting)}`,
    `- Report: ${p.reporting}`,
    ...(p.description ? [`- About: ${p.description}`] : []),
    ...(profiles ? [`- Includes: ${profiles.map((x) => `${x.name} (${x.examples})`).join("; ")}`] : []),
  ].join("\n");
});

const scans = [
  ...ultrasoundScans.map((s) => `- ${s.title}: ${s.description} Preparation: ${s.preparation}.`),
  ...pregnancyScans.map(
    (s) =>
      `- [${s.title}](${pageUrl(`/ultrasound-in-jamshedpur/${s.slug}/`)}), ${s.when}: ${s.description} Preparation: ${s.preparation}.`,
  ),
].map((s) => s.replace(/\.\.$/, "."));

/* Some questions are in more than one list; the first answer is used. */
const seen = new Set<string>();
const faq = [...ultrasoundFaq, ...labTestsFaq, ...packagesFaq, ...generalFaq]
  .filter((f) => !seen.has(f.question) && seen.add(f.question))
  .map((f) => `### ${f.question}\n${f.answer}`);

export const GET = () => {
  const intro = fs.readFileSync(path.join(process.cwd(), "public/llms.txt"), "utf8").trim();
  const body = [
    intro,
    `## All lab tests with prices\nThe ${tests.length} tests listed on the website. The lab does more; call to ask about any other test.\n\n${tests.join("\n")}`,
    `## All health packages\n\n${packages.join("\n\n")}`,
    `## Ultrasound scans\nMonday to Saturday at the Sakchi centre. Prices are given by phone or WhatsApp.\n\n${scans.join("\n")}`,
    `## Areas with home sample collection\n${areas.map((a) => `- [${a.name}](${pageUrl(`/area/${a.slug}/`)})`).join("\n")}`,
    `## Frequently asked questions\n\n${faq.join("\n\n")}`,
  ].join("\n\n");
  return new Response(`${body}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
