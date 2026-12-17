import type { APIRoute, GetStaticPaths } from "astro";
import { getPackages } from "@/lib/catalog";
import { cardImage } from "@/lib/cardImage";
import { cardName } from "@/lib/cardName";

/* /images/packages/<slug>.jpg, one per catalogue package. */
export const getStaticPaths = (() =>
  getPackages().map((item) => ({ params: { slug: item.slug }, props: { title: item.title } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const image = await cardImage({
    name: cardName(props.title),
    label: "Health package",
    photo: "images/about/blood-sample-collection-jamshedpur.avif",
    focus: 0.75,
  });
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg" } });
};
