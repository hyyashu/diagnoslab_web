/* PostHog's slim build with only the features this site uses, about 26 KB
   (compressed) smaller than the full library. Loaded by scripts/analytics.ts
   once the page is idle.

   Kept: page views, clicks, heatmaps, dead clicks and web vitals
   (Analytics), session replay, error tracking, feature flags, logs (the
   forms call posthog.logger), the PostHog toolbar, and site apps.
   Left out: surveys (turned off), product tours, experiments,
   conversations, metrics, tracing headers and WebMCP. To use one of those
   later, add its *Extensions bundle below. */
import posthog from "posthog-js/dist/module.slim";
import {
  AnalyticsExtensions,
  ErrorTrackingExtensions,
  FeatureFlagsExtensions,
  LogsExtensions,
  SessionReplayExtensions,
  SiteAppsExtensions,
  ToolbarExtensions,
} from "posthog-js/dist/extension-bundles";

export const extensionClasses = {
  ...AnalyticsExtensions,
  ...SessionReplayExtensions,
  ...ErrorTrackingExtensions,
  ...FeatureFlagsExtensions,
  ...LogsExtensions,
  ...ToolbarExtensions,
  ...SiteAppsExtensions,
};

export default posthog;
