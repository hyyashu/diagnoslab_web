import type { ScanService } from "@/components/cards/ScanCard";

/* Radiology page copy from DL.pen. Some lines are worded shorter on phones. */

export const scanServices: ScanService[] = [
  {
    id: "ultrasound",
    title: "Ultrasound (USG)",
    image: "/images/radiology/ultrasound-scan-jamshedpur.avif",
    icon: "scan-line",
    reportingTime: "30 minutes",
    description:
      "Safe imaging using sound waves to examine internal organs. Every scan is done by a female radiologist with an MD in Radiology.",
    mobileDescription:
      "Safe imaging using sound waves to examine internal organs. Every scan is done by a female radiologist.",
    usedFor: ["Abdomen scans", "Pelvic scans", "Pregnancy scans", "Kidney & liver evaluation"],
    href: "/ultrasound-in-jamshedpur/",
    femaleRadiologist: true,
  },
  {
    id: "ecg",
    title: "ECG",
    image: "/images/radiology/ecg-test-jamshedpur.avif",
    icon: "heart-pulse",
    reportingTime: "1–2 hours",
    description: "Quick test to check heart rhythm and electrical activity.",
    mobileDescription: "Heart rhythm & electrical activity",
    usedFor: ["Chest pain", "Irregular heartbeat", "Pre-surgery fitness", "Routine cardiac screening"],
    mobileUsedFor: "Chest pain · Irregular heartbeat",
    href: "/ecg/",
  },
  {
    id: "xray",
    title: "X-Ray",
    image: "/images/radiology/digital-x-ray-jamshedpur.avif",
    icon: "bone",
    reportingTime: "1–2 hours",
    description: "Fast, low-radiation imaging for bones, chest, spine, joints and more.",
    mobileDescription: "Low-radiation imaging for bones & chest",
    usedFor: ["Fractures", "Chest infections", "Back pain", "Joint problems"],
    mobileUsedFor: "Fractures · Chest infections",
    href: "/xray/",
  },
  {
    id: "echo",
    title: "2D ECHO",
    image: "/images/radiology/ultrasound-scan-jamshedpur.avif",
    icon: "activity",
    reportingTime: "1–2 hours",
    description: "Ultrasound of the heart to check valves and cardiac function.",
    mobileDescription: "Live ultrasound images of the heart",
    usedFor: ["Heart valve problems", "Cardiac function", "Pre-surgery evaluation", "Chest pain"],
    mobileUsedFor: "Valve problems · Cardiac function",
  },
  {
    id: "pft",
    title: "PFT",
    image: "/images/radiology/pft-lung-function-test-jamshedpur.avif",
    icon: "wind",
    reportingTime: "1–2 hours",
    description: "A breathing test to evaluate lung capacity and airflow.",
    mobileDescription: "Breathing test for lung capacity",
    usedFor: ["Asthma", "Chronic cough", "Breathlessness", "Pre-surgery lung check"],
    mobileUsedFor: "Asthma · Chronic cough",
  },
];

export const whyPoints = [
  {
    icon: "monitor",
    title: "Modern digital equipment",
    text: "High-resolution imaging with the latest diagnostic technology.",
    mobileText: "High-resolution imaging with the latest technology.",
  },
  {
    icon: "users",
    title: "Experienced specialists",
    text: "Qualified radiologists and technicians with years of expertise.",
    mobileText: "Qualified radiologists and technicians.",
  },
  {
    icon: "user-round-check",
    title: "Female radiologist",
    text: "Every ultrasound is done by a female radiologist.",
    mobileText: "Does every ultrasound scan.",
    highlight: true,
  },
  {
    icon: "clock-3",
    title: "Fast reports",
    text: "Ultrasound reports in 30 minutes, other scans in 1–2 hours.",
    mobileText: "Ultrasound in 30 minutes, others in 1–2 hours.",
  },
  {
    icon: "file-check",
    title: "Clear, accurate reports",
    text: "Detailed reports sent to your WhatsApp automatically.",
    mobileText: "Reports sent to your WhatsApp automatically.",
  },
];
