import type { LpPhoto } from "@/features/lp/Gallery.astro";

/* The Sakchi centre's own photos, on the ultrasound page and the ultrasound
   landing page: 900px-wide WebP in public/images/ultrasound/. The slider
   shows them portrait (3:4). */
export const ultrasoundPhotos = [
  {
    src: "/images/ultrasound/ultrasound-scan-room-sakchi.webp",
    width: 900,
    height: 1200,
    alt: "Ultrasound scan room at Diagnos Lab, Sakchi, Jamshedpur",
  },
  {
    src: "/images/ultrasound/ge-ultrasound-machine-sakchi.webp",
    width: 900,
    height: 1200,
    alt: "GE ultrasound machine at Diagnos Lab, Sakchi, Jamshedpur",
  },
  {
    src: "/images/ultrasound/diagnos-lab-waiting-area-sakchi.webp",
    width: 900,
    height: 900,
    alt: "Reception and waiting area at Diagnos Lab, Sakchi",
  },
  {
    src: "/images/ultrasound/diagnos-lab-entrance-sakchi.webp",
    width: 900,
    height: 1200,
    alt: "Entrance of Diagnos Lab in Sakchi, Jamshedpur",
  },
] satisfies LpPhoto[];
