import { useId, useState } from "preact/hooks";
import { useSyncExternalStore } from "preact/compat";
import type { TargetedKeyboardEvent } from "preact";
import { Mic, Search } from "lucide-preact";
import { buttonClass } from "@/components/ui/button";
import { rupees } from "@/lib/format";
import { capture } from "@/scripts/analytics";

/* One entry of /search-index.json (pages/search-index.json.ts). Keys are
   short because every page can end up loading it. */
type SearchEntry = {
  /* title */ t: string;
  /* href */ h: string;
  /* kind */ k: "Test" | "Package" | "Scan";
  /* price, 0 when unpriced */ p: number;
};

/* One fetch per page view, shared by every search box on the page. */
let indexPromise: Promise<SearchEntry[]> | null = null;
const loadIndex = () =>
  (indexPromise ??= fetch("/search-index.json")
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => {
      indexPromise = null;
      return [];
    }));

const kindRank: Record<SearchEntry["k"], number> = { Scan: 0, Package: 1, Test: 2 };

function match(index: SearchEntry[], query: string): SearchEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return index
    .filter((e) => {
      const title = e.t.toLowerCase();
      return words.every((w) => title.includes(w));
    })
    .sort((a, b) => {
      const aStarts = a.t.toLowerCase().startsWith(words[0]) ? 0 : 1;
      const bStarts = b.t.toLowerCase().startsWith(words[0]) ? 0 : 1;
      return aStarts - bStarts || kindRank[a.k] - kindRank[b.k] || a.t.localeCompare(b.t);
    })
    .slice(0, 6);
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};
const speechCtor = () =>
  (window as SpeechWindow).SpeechRecognition ??
  (window as SpeechWindow).webkitSpeechRecognition;
const noopSubscribe = () => () => {};

type SiteSearchProps = {
  /* "hero": the large desktop bar with mic and Search buttons.
     "header": the compact mobile field. */
  variant: "hero" | "header";
};

export default function SiteSearch({ variant }: SiteSearchProps) {
  /* With the variant in it: every Astro island counts useId from the same
     start (Preact 11 ignores the per-island seed Astro sets), and the
     header and hero boxes share a page. */
  const listId = `search-${variant}-${useId()}`;
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchEntry[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [listening, setListening] = useState(false);
  const canListen = useSyncExternalStore(noopSubscribe, () => !!speechCtor(), () => false);

  const results = match(index, query);
  const showList = open && query.trim().length > 0;

  const prime = () => {
    loadIndex().then(setIndex);
  };

  const go = (entry?: SearchEntry) => {
    capture("catalog_search_selected", {
      result_count: results.length,
      result_type: entry?.k ?? "browse_all",
      search_surface: variant,
    });
    setOpen(false);
    window.location.assign(entry ? entry.h : "/tests/#tests-section");
  };

  const onKeyDown = (e: TargetedKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const listen = () => {
    const Ctor = speechCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      setQuery(said);
      setOpen(true);
      setActive(0);
      prime();
    };
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const hero = variant === "hero";

  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        go(results[active]);
      }}
    >
      <div
        className={
          hero
            ? "flex items-center gap-3 rounded-full border border-dl-line bg-white py-2 pl-6 pr-2 shadow-[0_12px_32px_rgba(22,24,29,0.08)]"
            : "flex items-center gap-2.5 rounded-full bg-dl-bg py-1.5 pl-4 pr-1.5"
        }
      >
        <Search className={`${hero ? "size-5" : "size-[18px]"} shrink-0 text-dl-muted`} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onInput={(e) => {
            setQuery(e.currentTarget.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => {
            prime();
            setOpen(true);
          }}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          placeholder={
            hero
              ? "Search for tests, packages, ultrasound, X-ray…"
              : "Search tests, packages, scans…"
          }
          aria-label="Search tests, packages and scans"
          role="combobox"
          /* Preact 11's types only allow a combobox search input next to a
             `list` attribute; it stays unset, as on the old site. */
          list={undefined}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          className={`min-w-0 flex-1 bg-transparent text-dl-ink outline-none placeholder:text-dl-muted [&::-webkit-search-cancel-button]:hidden ${
            hero ? "text-[16.5px]" : "text-sm"
          }`}
        />

        {hero ? (
          <>
            {canListen && (
              <button
                type="button"
                onClick={listen}
                aria-label="Search by voice"
                className={`flex size-[42px] shrink-0 items-center justify-center rounded-full transition-colors ${
                  listening ? "bg-dl-red text-white" : "bg-dl-bg text-dl-ink-2 hover:bg-dl-red-soft"
                }`}
              >
                <Mic className="size-[18px]" aria-hidden="true" />
              </button>
            )}
            <button type="submit" className={buttonClass("primary", "lg")}>
              Search
            </button>
          </>
        ) : null}
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-[120] mt-2 overflow-hidden rounded-2xl border border-dl-line bg-white py-1.5 shadow-[0_16px_40px_rgba(22,24,29,0.12)]"
        >
          {results.length === 0 ? (
            <li className="px-4 py-3 text-sm text-dl-muted">
              {index.length ? "No matches. Press Enter to browse all tests." : "Loading…"}
            </li>
          ) : (
            results.map((entry, i) => (
              <li
                key={entry.h}
                role="option"
                aria-selected={i === active}
                /* mousedown, not click: the input's blur would close the
                   list before a click registered. */
                onMouseDown={(e) => {
                  e.preventDefault();
                  go(entry);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 ${
                  i === active ? "bg-dl-bg" : ""
                }`}
              >
                <span className="min-w-0 truncate text-sm font-medium text-dl-ink">{entry.t}</span>
                <span className="flex shrink-0 items-center gap-2 text-xs text-dl-muted">
                  {entry.p > 0 && <span className="font-semibold text-dl-ink-2">{rupees(entry.p)}</span>}
                  <span className="rounded-md bg-dl-red-soft px-1.5 py-0.5 font-semibold text-dl-red">{entry.k}</span>
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </form>
  );
}
