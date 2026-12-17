import type { LeadItem } from "@/lib/leadMeta";
import { getPackageBySlug, getPackages, getTestBySlug, getTests, pregnancyScans, ultrasoundScans } from "@/lib/catalog";
import { PCPNDT_NOTICE } from "@/lib/contact";
import { labTestsFaq, packagesFaq, ultrasoundFaq, type FaqItem } from "@/lib/faq";
import { discountPct, isNoFasting, isOvernightFast, reportLabel, rupees } from "@/lib/format";
import { packageDetails, type TestProfile } from "@/features/packages/details";
import type { LpPhoto } from "./Gallery.astro";

/* Every paid landing page is one of these. /lp/<slug>/ exists for:
   1. each campaign written below (its own headline and copy), then
   2. every package in the catalogue, then
   3. every test in the catalogue.
   A campaign slug wins over a package of the same name, and a package
   over a test. Prices always come from the catalogue.

   To start a new campaign, add an entry to `campaigns` and point the ad's
   final URL at /lp/<slug>/. UTMs and gclid ride along on the URL; the
   site's attribution code stores them with the lead. */

export type LpFact = { label: string; value: string };

export type LpScan = { title: string; description: string; preparation: string };

export type LpOffer = {
  slug: string;
  /* Short line above the headline. */
  eyebrow: string;
  title: string;
  subtitle: string;
  /* Browser tab and share title (the brand is added by the root layout). */
  metaTitle: string;
  metaDescription: string;
  price?: number;
  originalPrice?: number;
  facts: LpFact[];
  /* Selling points shown next to the rating, under the headline, so they
     are on the first screen on phones. */
  highlights?: string[];
  /* The one selling point that gets its own callout under the headline. */
  spotlight?: { title: string; text: string };
  /* "What's included"": test groups with counts, or plain test names. */
  profiles?: TestProfile[];
  includes?: string[];
  /* Popular tests with prices, for broad campaigns with no single offer. */
  priceList?: { title: string; price: number; originalPrice: number }[];
  /* Scans with what they check and how to prepare (ultrasound pages). */
  scans?: LpScan[];
  /* The same, split under subheadings. Used instead of `scans` when set;
     a group with no scans is not shown. */
  scanGroups?: { title: string; scans: LpScan[] }[];
  /* Photo slider under the hero. */
  gallery?: { title: string; photos: LpPhoto[] };
  /* The catalogue test or package the page sells, sent with a lead from
     the booking pop-up. */
  booking?: LeadItem;
  /* What the call-back form sends as the lead's contact topic. */
  topic: string;
  /* Optional "Which scan?" choices in the call-back form. The lead's topic
     becomes "<topic>: <choice>", e.g. "Ultrasound: Doppler scan". */
  formChoices?: string[];
  /* Done at the Sakchi lab, not at home: shows "Visit us" instead of the
     home collection steps. */
  atLab?: boolean;
  /* Small print under the hero, e.g. the PC-PNDT notice. */
  notice?: string;
  /* Asks for a home visit (vs a general booking) in the CRM. */
  homeCollection: boolean;
  faq: FaqItem[];
};

const homeCollectionFact: LpFact = { label: "Home visit", value: "From 6 AM" };

const fastingValue = (fasting: string) =>
  isNoFasting(fasting) ? "Not needed" : isOvernightFast(fasting) ? "10–12 hours" : fasting;

const reportValue = (reporting: string) =>
  reportLabel(reporting)
    .replace(/ reports$/, "")
    .replace(/^Reports in /, "");

const priceLine = (price: number, originalPrice: number) => {
  const off = discountPct(price, originalPrice);
  return off ? `${rupees(price)} (${off}% off)` : rupees(price);
};

/* Catalogue names that read badly in a headline. */
const packageNames: Record<string, string> = {
  "diabetes-monitoring-panel-1": "Diabetes Monitoring Panel 1",
  "diabetes-monitoring-panel-2": "Diabetes Monitoring Panel 2",
  "arthriti-panel-1": "Arthritis Panel 1",
  "arthriti-panel-2": "Arthritis Panel 2",
  "liver-function-test-lft": "Liver Function Test (LFT)",
  "kidney-function-tests-kft": "Kidney Function Test (KFT)",
  "antenatal-panel-1sl": "Antenatal Panel (1SL)",
  "antenatal-panel-pg": "Antenatal Panel (PG)",
};

function packageName(slug: string, title: string) {
  const name = packageNames[slug] ?? title;
  /* "Fever Panel" is already a name; "BIO T Plus" needs the noun. */
  return /\b(panel|profile|tests?)\b/i.test(name) ? name : `${name} Health Package`;
}

function packageOffer(slug: string, over: Partial<LpOffer> = {}): LpOffer | undefined {
  const p = getPackageBySlug(slug);
  if (!p) return undefined;
  const d = packageDetails[p.slug];
  const name = d?.headline ?? packageName(p.slug, p.title);
  return {
    slug: p.slug,
    eyebrow: "NABL & ISO accredited lab · Since 2010",
    title: `${name} in Jamshedpur`,
    subtitle: `${p.description || "One blood sample, collected at home or at our Sakchi lab."} Your report reaches your WhatsApp.`,
    metaTitle: `${name} in Jamshedpur at ${rupees(p.price)}`,
    metaDescription: `${name} at Diagnos Lab, Jamshedpur: ${p.parameters} tests for ${priceLine(p.price, p.originalPrice)}. Home sample collection from 6 AM, reports on WhatsApp.`,
    price: p.price,
    originalPrice: p.originalPrice,
    facts: [
      ...(p.parameters > 0 ? [{ label: "Tests", value: `${p.parameters} parameters` }] : []),
      { label: "Fasting", value: d?.fasting ?? fastingValue(p.fasting) },
      { label: "Report", value: d?.report ?? reportValue(p.reporting) },
      homeCollectionFact,
    ],
    profiles: d?.profiles,
    includes: d?.profiles
      ? undefined
      : p.categories
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean),
    booking: { kind: "package", title: p.title, price: p.price },
    topic: p.title,
    homeCollection: false,
    faq: d?.faq ?? packagesFaq.filter((f) => !f.desktopOnly),
    ...over,
  };
}

function testOffer(slug: string, over: Partial<LpOffer> = {}): LpOffer | undefined {
  const t = getTestBySlug(slug);
  if (!t) return undefined;
  return {
    slug: t.slug,
    eyebrow: "NABL & ISO accredited lab · Since 2010",
    title: `${t.title} in Jamshedpur`,
    subtitle: "Book a home sample collection or walk in at our Sakchi lab. Your report reaches your WhatsApp.",
    metaTitle: `${t.title} in Jamshedpur at ${rupees(t.price)}`,
    metaDescription: `${t.title} at Diagnos Lab, Jamshedpur for ${priceLine(t.price, t.originalPrice)}. Home sample collection from 6 AM, reports on WhatsApp.`,
    price: t.price,
    originalPrice: t.originalPrice,
    facts: [
      ...(t.sampleType ? [{ label: "Sample", value: t.sampleType }] : []),
      ...(t.fasting ? [{ label: "Fasting", value: fastingValue(t.fasting) }] : []),
      { label: "Report", value: reportValue(t.reporting) },
      homeCollectionFact,
    ],
    booking: { kind: "test", title: t.title, price: t.price },
    topic: t.title,
    homeCollection: false,
    faq: labTestsFaq.filter((f) => !f.desktopOnly),
    ...over,
  };
}

const POPULAR_TESTS = [
  "complete-blood-count",
  "blood-sugar-fasting",
  "hba1c-test",
  "tsh",
  "vitamin-d",
  "vitamin-b12",
  "cholestrol",
  "creatinine",
];

/* The female radiologist is a fact card like the others, not a box
   under the headline. */
const usgFacts: LpFact[] = [
  { label: "Report", value: "In 30 minutes" },
  { label: "Days", value: "Mon–Sat" },
  { label: "Where", value: "Sakchi" },
  { label: "Doctor", value: "Female Radiologist" },
];

const FEMALE_RADIOLOGIST_QUESTION = "Is there a female radiologist for ultrasound at Diagnos Lab?";

const usgBase = {
  facts: usgFacts,
  atLab: true,
  homeCollection: false,
  notice: PCPNDT_NOTICE,
  /* The landing pages promise a 30-minute report; the site's shared FAQ
     still says 1–2 hours. */
  faq: ultrasoundFaq
    .filter((f) => !f.desktopOnly)
    .map((f) => ({ ...f, answer: f.answer.replace("within 1–2 hours", "within 30 minutes") })),
};

/* One page per pregnancy scan: /lp/nt-scan/, /lp/growth-scan/, /lp/doppler-scan/. */
const pregnancyScanOffers: LpOffer[] = pregnancyScans.map((s) => ({
  ...usgBase,
  slug: s.slug,
  eyebrow: `Pregnancy ultrasound · ${s.when}`,
  title: s.h1,
  subtitle: s.subtitle,
  metaTitle: s.metaTitle,
  metaDescription: s.metaDescription,
  facts: [{ label: "When", value: s.when }, ...usgFacts],
  scans: [{ title: s.title, description: s.description, preparation: s.preparation }],
  topic: s.title,
}));

/* The /lp/ultrasound/ scan list in three groups. Descriptions and prep
   come from data/ultrasoundScans.json; a scan only this page lists can be
   written inline as { title, description, preparation }. */
const usgScan = (id: string): LpScan => {
  const s = ultrasoundScans.find((x) => x.id === id) ?? pregnancyScans.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown ultrasound scan: ${id}`);
  return { title: s.title, description: s.description, preparation: s.preparation };
};

const ultrasoundScanGroups: LpOffer["scanGroups"] = [
  {
    title: "General",
    scans: [
      {
        title: "Whole Abdomen",
        description:
          "Checks the liver, gallbladder, pancreas, spleen, kidneys and bladder in one scan, plus the uterus and ovaries in women or the prostate in men.",
        preparation: "6–8 hours fasting, and come with a full bladder",
      },
      {
        title: "Upper Abdomen",
        description:
          "Looks at the liver, gallbladder, bile ducts, pancreas and spleen for stones, fatty liver, swelling or upper abdominal pain.",
        preparation: "6–8 hours fasting recommended",
      },
      {
        title: "Lower Abdomen",
        description:
          "Looks at the bladder, and the uterus and ovaries in women or the prostate in men, for lower abdominal pain or urinary problems.",
        preparation: "Drink water and hold bladder before scan",
      },
      usgScan("kub"),
    ],
  },
  {
    title: "Pregnancy & Women's",
    scans: [
      usgScan("nt-scan"),
      {
        title: "Anomaly Scan / Level 2 (Single & Twins)",
        description:
          "The detailed scan at 18–22 weeks that checks the baby's brain, spine, heart, face, limbs and organs, along with the placenta and amniotic fluid. For twins, each baby is checked.",
        preparation: "No fasting. Bring your earlier scan reports",
      },
      usgScan("growth-scan"),
      { ...usgScan("doppler-scan"), title: "Fetal Doppler" },
      {
        title: "Fetal Well-being",
        description:
          "A late-pregnancy check of the baby's movements, breathing, muscle tone and amniotic fluid, when your doctor wants to confirm the baby is doing well.",
        preparation: "No special preparation needed",
      },
      {
        title: "Follicular Study",
        description:
          "A series of scans across your cycle that track how the eggs (follicles) grow and when you ovulate, for fertility planning or treatment.",
        preparation: "Start on the cycle day your doctor advises",
      },
      {
        title: "TVS (Transvaginal Scan)",
        description:
          "An internal scan for a close view of the uterus, its lining and the ovaries, for irregular periods, pelvic pain, PCOS, fibroids or cysts.",
        preparation: "Empty your bladder before the scan",
      },
      usgScan("pelvic"),
    ],
  },
  {
    title: "Special",
    scans: [
      usgScan("thyroid"),
      usgScan("breast"),
      {
        title: "Colour Doppler – Carotid",
        description:
          "Checks blood flow in the carotid arteries of the neck for narrowing or plaque, often advised for dizziness, high blood pressure or stroke risk.",
        preparation: "No special preparation needed",
      },
      {
        title: "Colour Doppler – Limb",
        description:
          "Checks blood flow in the arteries and veins of the arms or legs, for clots, varicose veins, swelling, or leg pain on walking.",
        preparation: "No special preparation needed",
      },
    ],
  },
];

/* Hand-written campaigns. Add new ones here. */
const campaigns: LpOffer[] = [
  {
    slug: "blood-test-at-home",
    eyebrow: "Booking now · 7:30 AM – 7:30 PM, every day",
    title: "Blood test at home in Jamshedpur",
    subtitle:
      "A Diagnos Lab phlebotomist collects your sample at your door with a sealed, single-use kit. Most reports reach your WhatsApp the same day.",
    metaTitle: "Blood Test at Home in Jamshedpur",
    metaDescription:
      "Book a blood test at home in Jamshedpur. A Diagnos Lab phlebotomist collects your sample from 6 AM and most reports reach your WhatsApp the same day.",
    facts: [
      homeCollectionFact,
      { label: "Reports", value: "Mostly same day" },
      { label: "Lab", value: "NABL & ISO" },
      { label: "Since", value: "2010" },
    ],
    priceList: POPULAR_TESTS.map((s) => getTestBySlug(s))
      .filter((t) => t !== undefined)
      .map((t) => ({
        title: t.title,
        price: t.price,
        originalPrice: t.originalPrice,
      })),
    topic: "Home collection",
    homeCollection: true,
    faq: labTestsFaq.filter((f) => !f.desktopOnly),
  },
  {
    ...usgBase,
    slug: "ultrasound",
    eyebrow: "Trusted in Jamshedpur since 2010",
    title: "Ultrasound (USG) in Sakchi, Jamshedpur",
    subtitle: "",
    metaTitle: "Ultrasound & Sonography (USG) in Sakchi, Jamshedpur",
    metaDescription:
      "Book an ultrasound at Diagnos Lab, Sakchi, Jamshedpur. Female MD radiologist, report in 30 minutes. Monday to Saturday.",
    scanGroups: ultrasoundScanGroups,
    /* The shared answer says a female radiologist is available on request;
       she does every ultrasound, so this page says that. */
    faq: [
      {
        question: "Is sonography the same as ultrasound?",
        answer:
          "Yes. Sonography, ultrasound and USG are the same scan. At Diagnos Lab in Sakchi, a female MD radiologist does all ultrasound (sonography) scans, and reports are ready in 30 minutes.",
      },
      ...usgBase.faq.map((f) =>
        f.question === FEMALE_RADIOLOGIST_QUESTION
          ? { ...f, answer: "Yes. A female radiologist (MD Radiology) does all our ultrasound scans." }
          : f,
      ),
    ],
    /* Photos live in public/images/ultrasound/ as 900px-wide WebP; the
       slider shows them portrait (3:4). */
    gallery: {
      title: "Inside our Sakchi centre",
      photos: [
        { src: "/images/ultrasound/usg-room.webp", width: 900, height: 1200, alt: "Ultrasound scan room at Diagnos Lab, Sakchi" },
        { src: "/images/ultrasound/usg-machine.webp", width: 900, height: 1200, alt: "GE ultrasound machine in the scan room" },
        { src: "/images/ultrasound/waiting-area.webp", width: 900, height: 900, alt: "Reception and waiting area" },
        { src: "/images/ultrasound/entrance.webp", width: 900, height: 1200, alt: "Diagnos Lab entrance, Sakchi" },
      ],
    },
    topic: "Ultrasound",
    formChoices: ["Abdomen", "Pregnancy scan (any)", "Doppler scan", "Breast scan", "Not sure"],
  },
  ...pregnancyScanOffers,
  ...[
    packageOffer("nd-plus", {
      slug: "full-body-checkup",
      eyebrow: "Most booked · NABL & ISO accredited lab",
      title: "Full body checkup in Jamshedpur",
      metaTitle: "Full Body Checkup in Jamshedpur: 75 Tests at ₹2,500",
      topic: "ND Plus",
    }),
  ].filter((o) => o !== undefined),
];

export function getOffers(): LpOffer[] {
  const seen = new Set<string>();
  const all = [
    ...campaigns,
    ...getPackages().map((p) => packageOffer(p.slug)),
    ...getTests().map((t) => testOffer(t.slug)),
  ].filter((o) => o !== undefined);
  return all.filter((o) => (seen.has(o.slug) ? false : (seen.add(o.slug), true)));
}

export const getOffer = (slug: string) => getOffers().find((o) => o.slug === slug);
