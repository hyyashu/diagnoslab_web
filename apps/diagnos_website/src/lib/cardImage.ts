import path from "node:path";
import sharp from "sharp";
import font from "@/lib/cardFont.json";

/* A 1200x630 picture with a test's or package's name on it. It is the
   page's share preview (WhatsApp, Facebook) and the `image` in its JSON-LD.
   Drawn at build time from the catalogue, so a new item gets one by
   itself.

   Letters are drawn as shapes from cardFont.json (Plus Jakarta Sans at
   weight 800, plain Latin letters only), because the image library ignores
   supplied font files on a Mac. */

const WIDTH = 1200;
const HEIGHT = 630;
const PHOTO_WIDTH = 440;
const LEFT = 64;
const TEXT_WIDTH = WIDTH - PHOTO_WIDTH - LEFT - 56;
const LINE_HEIGHT = 1.14;

const asset = (p: string) => path.join(process.cwd(), "public", p);

const glyphs = font.glyphs as unknown as Record<string, [advance: number, path: string]>;
const kerning = font.kerning as Record<string, number>;

/* One line of text, its top-left corner (of the capitals) at x, y. */
function line(text: string, size: number) {
  const scale = size / font.unitsPerEm;
  let x = 0;
  let shapes = "";
  for (let i = 0; i < text.length; i++) {
    const glyph = glyphs[text[i]];
    if (!glyph) throw new Error(`cardFont.json has no "${text[i]}" (in "${text}")`);
    if (i > 0) x += kerning[text[i - 1] + text[i]] ?? 0;
    if (glyph[1]) shapes += `<path transform="translate(${x})" d="${glyph[1]}"/>`;
    x += glyph[0];
  }
  return {
    width: x * scale,
    svg: (left: number, top: number, color: string) =>
      `<g fill="${color}" transform="translate(${left} ${top + font.ascent * scale}) scale(${scale} ${-scale})">${shapes}</g>`,
  };
}

function wrap(text: string, size: number) {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && line(longer, size).width <= TEXT_WIDTH) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/* The name at the largest size that fits its space. */
function headline(name: string, top: number) {
  const sizes = [112, 98, 86, 76, 66, 58, 50, 44, 38];
  const size =
    sizes.find((s) => {
      const lines = wrap(name, s);
      return lines.length * s * LINE_HEIGHT <= 250 && lines.every((l) => line(l, s).width <= TEXT_WIDTH);
    }) ?? 34;
  return wrap(name, size)
    .map((l, i) => line(l, size).svg(LEFT, top + i * size * LINE_HEIGHT, "#16181D"))
    .join("");
}

type Card = {
  name: string;
  label: string;
  /* A photo in public/, at least 630px tall, and which part of its width
     to show: 0 is the left edge, 1 the right. */
  photo: string;
  focus: number;
};

/* The same on every picture of a kind, so each is made once per build. */
const made = new Map<string, Promise<Buffer>>();
function once(key: string, make: () => Promise<Buffer>) {
  if (!made.has(key)) made.set(key, make());
  return made.get(key)!;
}

async function photoStrip(photo: string, focus: number) {
  const { data, info } = await sharp(asset(photo)).resize({ height: HEIGHT }).png().toBuffer({ resolveWithObject: true });
  return sharp(data)
    .extract({ left: Math.round((info.width - PHOTO_WIDTH) * focus), top: 0, width: PHOTO_WIDTH, height: HEIGHT })
    .png()
    .toBuffer();
}

export async function cardImage({ name, label, photo, focus }: Card): Promise<Buffer> {
  const [strip, logo] = await Promise.all([
    once(photo, () => photoStrip(photo, focus)),
    once("logo", () => sharp(asset("images/diagnoslogo.png")).trim().resize({ height: 92 }).png().toBuffer()),
  ]);

  const pill = line(label, 24);
  const drawing = `<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="#FFFFFF"/>
    <rect x="${LEFT}" y="196" width="${pill.width + 44}" height="50" rx="25" fill="#FDECEA"/>
    ${pill.svg(LEFT + 22, 212, "#D92D27")}
    ${headline(name, 286)}
    ${line("Sakchi, Jamshedpur", 26).svg(LEFT, 556, "#4A4F59")}
    <rect x="${WIDTH - PHOTO_WIDTH - 10}" width="10" height="${HEIGHT}" fill="#D92D27"/>
  </svg>`;

  return sharp(Buffer.from(drawing))
    .composite([
      { input: strip, left: WIDTH - PHOTO_WIDTH, top: 0 },
      { input: logo, left: LEFT, top: 56 },
    ])
    .jpeg({ quality: 78, mozjpeg: true })
    .toBuffer();
}
