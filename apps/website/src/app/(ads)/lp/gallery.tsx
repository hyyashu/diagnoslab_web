"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { shell } from "@/components/ui/shell";

export type LpPhoto = {
  /* Path under /public, e.g. /images/ultrasound/room.avif. Leave out to
     show a grey placeholder until the photo is ready. */
  src?: string;
  alt: string;
};

/* Photo slider: swipe on phones (the next photo peeks in so people know
   to swipe), arrows on larger screens, dots everywhere. */
export default function Gallery({ title, photos }: { title: string; photos: LpPhoto[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps" });
  const [selected, setSelected] = useState(0);
  const [snaps, setSnaps] = useState<number[]>([]);

  useEffect(() => {
    if (!emblaApi) return;
    const update = () => {
      setSnaps(emblaApi.scrollSnapList());
      setSelected(emblaApi.selectedScrollSnap());
    };
    update();
    emblaApi.on("select", update).on("reInit", update);
    return () => {
      emblaApi.off("select", update).off("reInit", update);
    };
  }, [emblaApi]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const arrow =
    "flex size-[38px] items-center justify-center rounded-full border border-dl-line bg-white text-dl-ink hover:border-dl-ink disabled:opacity-40";

  return (
    /* No visible heading; `title` names the slider for screen readers. */
    <section aria-label={title} aria-roledescription="carousel" className="bg-white py-10 md:py-16">
      <div className={`${shell} flex flex-col gap-5 md:gap-6`}>
        {snaps.length > 1 && (
          <div className="hidden justify-end md:flex">
            <div className="flex gap-2">
              <button type="button" onClick={scrollPrev} disabled={selected === 0} aria-label="Previous photo" className={arrow}>
                <ChevronLeft className="size-[17px]" aria-hidden />
              </button>
              <button
                type="button"
                onClick={scrollNext}
                disabled={selected === snaps.length - 1}
                aria-label="Next photo"
                className={arrow}
              >
                <ChevronRight className="size-[17px]" aria-hidden />
              </button>
            </div>
          </div>
        )}

        <div className="-mx-4 overflow-hidden px-4 md:mx-0 md:px-0" ref={emblaRef}>
          <ul className="flex gap-3 md:gap-4">
            {photos.map((p, i) => (
              <li
                key={p.src ?? `${p.alt}-${i}`}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${photos.length}`}
                className="relative aspect-[3/4] w-[78%] shrink-0 overflow-hidden rounded-[20px] bg-dl-bg sm:w-[calc((100%-12px)/2)] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-48px)/4)]"
              >
                {p.src ? (
                  <Image
                    src={p.src}
                    alt={p.alt}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 78vw"
                    /* Only the first photos are on screen at load. */
                    loading={i < 2 ? "eager" : "lazy"}
                    className="object-cover"
                  />
                ) : (
                  <span className="flex size-full flex-col items-center justify-center gap-2 border border-dashed border-dl-line text-dl-muted">
                    <ImageIcon className="size-8" aria-hidden />
                    <span className="px-4 text-center text-[13px] font-semibold">{p.alt}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {snaps.length > 1 && (
          <div className="flex justify-center gap-1.5">
            {snaps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => emblaApi?.scrollTo(i)}
                aria-label={`Go to photo ${i + 1}`}
                aria-current={i === selected}
                className="flex h-6 items-center px-1"
              >
                <span className={`block h-2 rounded-full transition-all ${i === selected ? "w-5 bg-dl-red" : "w-2 bg-dl-line"}`} />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
