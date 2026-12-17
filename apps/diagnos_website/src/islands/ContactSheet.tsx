import { useEffect, useRef, useState } from "preact/hooks";
import { ArrowRight, Check, ChevronDown, MessageCircle, Phone, UserRound, X } from "lucide-preact";
import { FieldError, leadIntent, topicValue, useLeadForm } from "@/islands/useLeadForm";
import { CONTACT_EVENT, contactTopics, type ContactRequest, type ContactTopic, type SheetChoice } from "@/lib/contactSheet";
import { PHONE_HREF, WHATSAPP_HREF, whatsappHref as whatsappLink } from "@/lib/contact";
import { rupees } from "@/lib/format";

type ContactSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  /* The chip selected when the sheet opens. */
  topic?: ContactTopic;
  /* Set by the Book buttons: the test or package being booked, shown at
     the top, and the card's lead metadata. */
  item?: { name: string; price?: number; originalPrice?: number };
  sourceData?: Record<string, unknown>;
  /* The Call now / WhatsApp buttons' links (paid landing pages have their
     own call number). The WhatsApp link can follow the `choice`. */
  phoneHref?: string;
  whatsappHref?: string | ((choice: string) => string);
  /* An optional "Which scan?" select, set to `initial`, in place of the
     item box. The chosen option goes in the lead's source under
     `sourceKey`, after `prefix` ("Ultrasound: NT Scan"). */
  choice?: SheetChoice;
};

type SheetProps = Required<Pick<ContactSheetProps, "onClose">> & {
  title?: string;
  initialTopic: ContactTopic;
  item?: ContactSheetProps["item"];
  sourceData?: ContactSheetProps["sourceData"];
  phoneHref: string;
  whatsappHref: NonNullable<ContactSheetProps["whatsappHref"]>;
  choice?: SheetChoice;
};

/* The page's one contact sheet, mounted by
   components/layout/ContactSheetMount.astro. It opens for any click on a
   [data-contact] element (see lib/contactSheet), and takes a request made
   before it had loaded. */
export default function ContactSheetHost() {
  const [request, setRequest] = useState<ContactRequest | null>(null);

  useEffect(() => {
    const open = (r: ContactRequest) => {
      window.__dlContact = null;
      setRequest(r);
    };
    if (window.__dlContact) open(window.__dlContact);
    const onOpen = (e: CustomEvent<ContactRequest>) => open(e.detail);
    window.addEventListener(CONTACT_EVENT, onOpen);
    return () => window.removeEventListener(CONTACT_EVENT, onOpen);
  }, []);

  /* backCloses: opening adds a history entry, so the phone's back gesture
     closes the sheet instead of leaving the page. */
  useEffect(() => {
    if (!request?.backCloses) return;
    history.pushState({ dlSheet: true }, "");
    const onPop = () => setRequest(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [request]);

  /* Closing by button or Esc takes back the history entry added on open. */
  const close = () => {
    if (request?.backCloses && history.state?.dlSheet) history.back();
    else setRequest(null);
  };

  /* The request's WhatsApp message, following the choice: a scan from the
     groups gets `chosen`; nothing or an extra option ("Not sure") gets
     `text`. */
  const wa = request?.whatsapp;
  const extra = request?.choice?.extra ?? [];
  const whatsappHref = wa
    ? (chosen: string) =>
        whatsappLink(wa.chosen && chosen && !extra.includes(chosen) ? wa.chosen.replaceAll("{choice}", chosen) : wa.text)
    : undefined;

  return (
    <ContactSheet
      isOpen={!!request}
      onClose={close}
      title={request?.title}
      topic={request?.topic}
      item={request?.item}
      sourceData={request?.sourceData}
      phoneHref={request?.phoneHref}
      whatsappHref={whatsappHref}
      choice={request?.choice}
    />
  );
}

/* DL.pen "Contact Pop-up (Mobile)": a bottom sheet with call / WhatsApp
   shortcuts and a callback form. On desktop the same content sits in a
   centred card. The topic travels in `source`, like the radiology
   form's service. */
function ContactSheet({
  isOpen,
  onClose,
  title,
  topic: initialTopic = "Book a test",
  item,
  sourceData,
  phoneHref = PHONE_HREF,
  whatsappHref = WHATSAPP_HREF,
  choice,
}: ContactSheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Hides the chat and call/WhatsApp buttons (see globals.css).
    document.body.dataset.sheetOpen = "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      delete document.body.dataset.sheetOpen;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  const viewport = useKeyboardViewport(isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-x-0 top-0 z-[100] flex h-dvh items-end justify-center md:items-center md:p-6"
      style={viewport}
    >
      <div
        className="animate-fade-in absolute inset-0 bg-dl-ink/55 backdrop-blur-[4px]"
        onClick={onClose}
        aria-hidden
      />
      {/* Remounted on every open, so each visit starts with a clean form. */}
      <Sheet
        onClose={onClose}
        title={title}
        initialTopic={initialTopic}
        item={item}
        sourceData={sourceData}
        phoneHref={phoneHref}
        whatsappHref={whatsappHref}
        choice={choice}
      />
    </div>
  );
}

function Sheet({ onClose, title, initialTopic, item, sourceData, phoneHref, whatsappHref, choice }: SheetProps) {
  /* A fixed id: there is one sheet per page, and Preact 11 numbers useId
     from the same seed in every Astro island, so ids would collide. */
  const titleId = "contact-sheet-title";
  const nameRef = useRef<HTMLInputElement>(null);
  const [topic, setTopic] = useState<ContactTopic>(initialTopic);
  const [chosen, setChosen] = useState(choice?.initial ?? "");
  const waHref = typeof whatsappHref === "function" ? whatsappHref(chosen) : whatsappHref;
  const { nameInput, phoneInput, nameError, phoneError, submitting, submitted, error, handleSubmit } = useLeadForm();

  // Desktop only: on phones the keyboard would cover the sheet before
  // anyone has seen it.
  useEffect(() => {
    if (window.matchMedia("(min-width: 48rem)").matches) nameRef.current?.focus({ preventScroll: true });
  }, []);

  const homeCollection = topic === "Home collection";
  const onSubmit = handleSubmit(() => ({
    source: {
      ...sourceData,
      /* Optional: left empty, the lead says just the prefix ("Ultrasound"). */
      ...(choice &&
        (chosen || choice.prefix) && {
          [choice.sourceKey]: chosen && choice.prefix ? `${choice.prefix}: ${chosen}` : chosen || choice.prefix,
        }),
      contact_topic: topicValue(topic),
    },
    intent: leadIntent({ homeCollection, booking: !!item }),
  }));

  const input =
    "flex h-11 items-center gap-2.5 rounded-xl border border-dl-line bg-white px-3.5 transition focus-within:border-[1.5px] focus-within:border-dl-red focus-within:shadow-[0_4px_14px_rgba(217,45,39,0.2)]";
  const label = "flex gap-[3px] text-[13px] font-semibold text-dl-ink";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onFocusIn={(e) => {
        // Once the keyboard has opened and the sheet has shrunk, bring the
        // field being typed in back into view.
        const field = e.target as HTMLElement;
        if (field.matches("input, select, textarea")) setTimeout(() => field.scrollIntoView({ block: "center" }), 300);
      }}
      className="animate-sheet-up md:animate-fade-in relative flex max-h-full w-full flex-col gap-3.5 overflow-y-auto overscroll-contain rounded-t-[26px] bg-white px-5 pt-2.5 shadow-[0_-10px_40px_rgba(22,24,29,0.2)] md:max-w-[440px] md:rounded-[26px] md:p-7 md:shadow-[0_20px_60px_rgba(22,24,29,0.25)]"
      style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="flex justify-center md:hidden" aria-hidden="true">
        <span className="h-[5px] w-10 rounded-full bg-dl-line" />
      </div>

      <div className="flex items-center gap-3">
        <h2 id={titleId} className="flex-1 font-display text-[22px] font-extrabold tracking-[-0.02em] text-dl-ink">
          {title ?? (item ? "Book" : "Contact us")}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-dl-line bg-dl-bg text-dl-ink-2 hover:text-dl-ink"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      {item && !choice && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-dl-bg px-3.5 py-2.5">
          <span className="text-[14.5px] font-bold leading-snug text-dl-ink">{item.name}</span>
          {typeof item.price === "number" && item.price > 0 && (
            <span className="flex shrink-0 items-baseline gap-1.5">
              <span className="font-display text-[17px] font-extrabold text-dl-ink">{rupees(item.price)}</span>
              {item.originalPrice && item.originalPrice > item.price ? (
                <s className="text-xs text-dl-muted">{rupees(item.originalPrice)}</s>
              ) : null}
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <a
          href={phoneHref}
          className="flex h-[46px] items-center justify-center gap-2 rounded-xl border border-dl-red/20 bg-dl-red-soft text-[14.5px] font-bold text-dl-red"
        >
          <Phone className="size-[17px]" aria-hidden="true" />
          Call now
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-[46px] items-center justify-center gap-2 rounded-xl border border-dl-green/20 bg-dl-green/[0.08] text-[14.5px] font-bold text-dl-green"
        >
          <MessageCircle className="size-[17px]" aria-hidden="true" />
          WhatsApp
        </a>
      </div>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-dl-line" />
        <span className="text-xs font-medium text-dl-muted">or request a callback</span>
        <span className="h-px flex-1 bg-dl-line" />
      </div>

      {submitted ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
          <span className="flex size-12 items-center justify-center rounded-full bg-dl-green/10 text-dl-green">
            <Check className="size-6" aria-hidden="true" />
          </span>
          <p className="font-display text-lg font-extrabold text-dl-ink">Thank you!</p>
          <p className="text-sm text-dl-ink-2">Our team will call you back shortly.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className={label}>
                Full name <span className="font-bold text-dl-red" aria-hidden="true">*</span>
              </span>
              <span className={input}>
                <UserRound className="size-[18px] shrink-0 text-dl-red" aria-hidden="true" />
                <input
                  ref={nameRef}
                  {...nameInput}
                  required
                  placeholder="Your full name"
                  className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-dl-ink outline-none placeholder:font-normal placeholder:text-dl-muted"
                />
              </span>
              <FieldError message={nameError} />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className={label}>
                Mobile number <span className="font-bold text-dl-red" aria-hidden="true">*</span>
              </span>
              <span className={input}>
                <span className="text-[15px] font-semibold text-dl-ink">+91</span>
                <span className="h-[22px] w-px bg-dl-line" aria-hidden="true" />
                <input
                  {...phoneInput}
                  required
                  placeholder="98765 43210"
                  className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-dl-ink outline-none placeholder:font-normal placeholder:text-dl-muted"
                />
              </span>
              <FieldError message={phoneError} />
            </label>

            {choice && (
              <label className="flex flex-col gap-1.5">
                <span className={label}>
                  {choice.label} <span className="font-normal text-dl-muted">(optional)</span>
                </span>
                <span className={`${input} relative`}>
                  <select
                    value={chosen}
                    onChange={(e) => setChosen(e.currentTarget.value)}
                    className={`min-w-0 flex-1 appearance-none bg-transparent pr-7 text-[15px] outline-none ${
                      chosen ? "font-medium text-dl-ink" : "text-dl-muted"
                    }`}
                  >
                    <option value="">Select a scan</option>
                    {choice.groups.map((g) => (
                      <optgroup key={g.title} label={g.title}>
                        {g.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    {choice.extra?.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 size-4 text-dl-ink-2" aria-hidden="true" />
                </span>
              </label>
            )}

            {!item && (
              <fieldset className="flex flex-col">
                <legend className="mb-2 text-[13px] font-semibold text-dl-ink">What can we help with?</legend>
                <div className="flex flex-wrap gap-2">
                  {contactTopics.map((t) => {
                    const on = t === topic;
                    return (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setTopic(t)}
                        className={`inline-flex items-center gap-[5px] rounded-full py-2 text-[13px] ${
                          on
                            ? "border-[1.5px] border-dl-red bg-dl-red-soft pl-[11px] pr-[13px] font-bold text-dl-red"
                            : "border border-dl-line bg-white px-3.5 font-medium text-dl-ink-2 hover:border-dl-ink-2"
                        }`}
                      >
                        {on && <Check className="size-3.5" aria-hidden="true" />}
                        {t}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}
          </div>

          {error && (
            <p className="-mt-2 text-sm font-semibold text-dl-red" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-dl-red text-base font-semibold text-white shadow-[0_8px_20px_rgba(217,45,39,0.25)] transition-colors hover:bg-dl-red-dark active:scale-[0.99] disabled:opacity-60"
          >
            {submitting ? "Sending…" : "Request callback"}
            {!submitting && <ArrowRight className="size-[18px]" aria-hidden="true" />}
          </button>
        </form>
      )}
    </div>
  );
}

/* iOS opens the keyboard over the page without resizing it, so a sheet
   pinned to the bottom of the screen ends up behind the keyboard. While the
   sheet is open this pins its overlay to the visible part of the screen
   (the visual viewport) instead. */
function useKeyboardViewport(active: boolean) {
  const [style, setStyle] = useState<{ top: number; height: number }>();

  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return;
    const update = () => setStyle({ top: vv.offsetTop, height: vv.height });
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      setStyle(undefined);
    };
  }, [active]);

  return style;
}
