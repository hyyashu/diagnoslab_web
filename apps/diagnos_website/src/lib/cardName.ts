/* Catalogue names written the way they should look in large type. Some are
   typed in capitals, without spaces after commas, or misspelt. */

const ACRONYMS = new Set(
  "AST ALT SGOT SGPT IGG IGM IGA IGE HIV HCV HBSAG ELISA CCP PRL HB TLC DLC ESR PG TTG DGP MPOAB PR3 B19 SM SOQ BUN HDL LDL C3 C4 GGT PP HS CRP HS-CRP LDH LPA TORCH 1SL".split(" "),
);

const SPELLING: Record<string, string> = {
  Cholestrol: "Cholesterol",
  Progesteron: "Progesterone",
  Antinatal: "Antenatal",
  Microlbomin: "Microalbumin",
  Acftone: "Acetone",
  Addenovirus: "Adenovirus",
  Bismoth: "Bismuth",
  Syppilis: "Syphilis",
  Albomin: "Albumin",
  Arthriti: "Arthritis",
  Igg: "IgG",
  Igm: "IgM",
  Iga: "IgA",
  Hbsag: "HBsAg",
  Mpoab: "MPO Ab",
  Ttg: "tTG",
  Hb: "Hb",
  "HS-CRP": "hs-CRP",
  Aborh: "ABO Rh",
  "24hrs": "24 Hrs",
};

/* Names that only make sense next to their neighbours in the list. */
const WHOLE: Record<string, string> = {
  "PP, PLASMA": "Glucose PP, Plasma",
  "RANDOM,PLASMA": "Glucose Random, Plasma",
  "CBC & ESR, Blood": "CBC & ESR",
  "Liver Function Test/ LFT": "Liver Function Test (LFT)",
  "Kidney Function Tests/ KFT": "Kidney Function Test (KFT)",
  "LFT, Liver Function Test": "Liver Function Test (LFT)",
  "KFT, Kidney Function Test": "Kidney Function Test (KFT)",
  "ANTENATAL PANEL-1SL": "Antenatal Panel (1SL)",
  "HCG, BETA, TOTAL, QUANTITATIVE": "Beta HCG, Total, Quantitative",
};

const capital = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

export function cardName(title: string): string {
  if (WHOLE[title]) return WHOLE[title];
  const spaced = title
    .replace(/\s*,\s*/g, ", ")
    .replace(/\s*\(\s*/g, " (")
    .replace(/\s*\)\s*/g, ") ")
    .replace(/ ,/g, ",")
    .replace(/\s*\/\s*/g, " / ")
    .replace(/ - (\d)/g, " $1")
    .replace(/\s+/g, " ")
    .trim();
  const shouting = /[A-Z]{4,}/.test(title) && !/[a-z]/.test(title);
  return spaced.replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*/g, (word) => {
    const parts = word.split("-").map((w) => (SPELLING[capital(w)] ? SPELLING[capital(w)] : shouting && !ACRONYMS.has(w) ? capital(w) : w));
    return SPELLING[word] ?? parts.join("-");
  });
}
