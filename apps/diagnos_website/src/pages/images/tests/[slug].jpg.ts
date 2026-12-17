import type { APIRoute, GetStaticPaths } from "astro";
import { getTests } from "@/lib/catalog";
import { cardImage } from "@/lib/cardImage";
import { cardName } from "@/lib/cardName";

/* /images/tests/<slug>.jpg, one per catalogue test. */
export const getStaticPaths = (() =>
  getTests().map((item) => ({ params: { slug: item.slug }, props: { title: item.title } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const image = await cardImage({
    name: cardName(props.title),
    label: "Lab test",
    photo: "images/hero/hero1.avif",
    focus: 0.62,
  });
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg" } });
};
