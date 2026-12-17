import type { ScanService } from "@/components/cards/ScanCard";
import type { WhyPoint } from "@/components/sections/WhyPoints.astro";
import { ultrasoundScans } from "@/lib/catalog";

/* Ultrasound page copy from DL.pen. Scan descriptions and preparation
   notes come from data/ultrasoundScans.json. */

const scan = (id: string) => ultrasoundScans.find((s) => s.id === id)!;

const pregnancy = scan("pregnancy");

export const featuredScan: ScanService = {
  id: "pregnancy",
  title: "Pregnancy (Obstetric) USG",
  image: "/images/radiology/ultrasound-scan-jamshedpur.avif",
  icon: "baby",
  reportingTime: "30 minutes",
  description: pregnancy.description,
  usedFor: ["Dating scan", "NT scan", "Anomaly scan", "Growth & Doppler"],
  usedForLabel: "SCANS INCLUDED",
  preparation: pregnancy.preparation,
  femaleRadiologist: true,
};

const icons: Record<string, string> = {
  abdomen: "scan-line",
  pelvic: "venus",
  kub: "droplets",
  thyroid: "scan-face",
  breast: "heart-pulse",
};

export const scanTypes = ["abdomen", "pelvic", "kub", "thyroid", "breast"].map((id) => ({
  ...scan(id),
  icon: icons[id],
}));

/* NT, growth and Doppler scans, from data/ultrasoundScans.json. Each has
   its own page at /ultrasound-in-jamshedpur/<slug>/. */
export { pregnancyScans } from "@/lib/catalog";

export const whyPoints: WhyPoint[] = [
  { icon: "monitor", title: "Advanced USG equipment", text: "High-resolution colour Doppler machines for clear, detailed images." },
  { icon: "users", title: "MD in Radiology", text: "Every scan is done and reported by a radiologist with an MD in Radiology." },
  {
    icon: "user-round-check",
    title: "Female radiologist",
    text: "Every ultrasound is done by a female radiologist.",
    highlight: true,
  },
  { icon: "clock-3", title: "Same-day reports", text: "Reports ready within 30 minutes." },
  { icon: "shield-check", title: "Painless & radiation-free", text: "Non-invasive and safe for all ages, including during pregnancy." },
];

export const prepIcons: Record<number, string> = {
  1: "utensils-crossed",
  2: "glass-water",
  3: "folder-open",
  4: "shirt",
};

export const expectStats = [
  { value: "15–30 min", label: "Scan duration" },
  { value: "30 min", label: "Report ready" },
  { value: "Zero", label: "Radiation" },
];

export const expectPoints = [
  "Painless, non-invasive and uses no radiation. Safe for all ages including pregnancy.",
  "A gel is applied to the skin and a probe is moved over the area being examined.",
  "A female radiologist with an MD in Radiology does every scan.",
  "Your report is ready within 30 minutes.",
];

export const relatedServices = [
  { label: "ECG", href: "/ecg/" },
  { label: "X-Ray", href: "/xray/" },
  { label: "2D ECHO", href: "/radiology/" },
  { label: "All radiology services", href: "/radiology/" },
];
