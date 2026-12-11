import type { PostHog } from "posthog-js";

/* PostHog, started once the page is idle instead of before it paints (it is
   the largest script the site loads; scripts/posthogClient.ts trims it to
   the features the site uses). Anything
   that wants to report something calls capture() or withPosthog() at any
   time: calls made before PostHog has loaded wait in a queue and run as
   soon as it starts. Nothing happens when the env vars are unset. */

const TOKEN = import.meta.env.PUBLIC_POSTHOG_PROJECT_TOKEN;
const HOST = import.meta.env.PUBLIC_POSTHOG_HOST;

export const analyticsOn = !!(TOKEN && HOST);

let ph: PostHog | null = null;
let started = false;
const queue: ((p: PostHog) => void)[] = [];

/* Runs `fn` with PostHog now, or once it has loaded. */
export function withPosthog(fn: (p: PostHog) => void) {
  if (!analyticsOn) return;
  if (ph) fn(ph);
  else queue.push(fn);
}

export const capture = (event: string, props?: Record<string, unknown>) =>
  withPosthog((p) => p.capture(event, props));

/* The PostHog session id if PostHog has loaded, for records saved straight
   away (e.g. a Call tap) that can't wait for it. */
export const sessionId = (): string | undefined => ph?.get_session_id?.() || undefined;

/* Called once per page by components/layout/Tracking.astro. */
export function startAnalytics() {
  if (!analyticsOn || started) return;
  started = true;
  const load = () =>
    import("./posthogClient").then(({ default: posthog, extensionClasses }) => {
      posthog.init(TOKEN!, {
        __extensionClasses: extensionClasses,
        api_host: HOST,
        defaults: "2026-08-30",
        capture_exceptions: true,
        /* Replays never record what people type (name, phone, email). */
        session_recording: { maskAllInputs: true },
        /* No surveys on this site: without this PostHog downloads its
           survey code (about 50 KB) on every page. */
        disable_surveys: true,
        debug: import.meta.env.DEV,
      });
      ph = posthog;
      for (const fn of queue.splice(0)) fn(posthog);
    });
  if ("requestIdleCallback" in window) requestIdleCallback(() => void load(), { timeout: 4000 });
  else setTimeout(() => void load(), 2000);
}
