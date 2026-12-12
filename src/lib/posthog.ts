import posthog from "posthog-js";
import { Capacitor } from "@capacitor/core";

const key = Capacitor.isNativePlatform() ? undefined : import.meta.env.VITE_POSTHOG_KEY;
const host = import.meta.env.VITE_POSTHOG_HOST || "https://app.posthog.com";

export const posthogEnabled = Boolean(key);
if (key) {
  posthog.init(key, {
    api_host: host,
    capture_pageview: true,
    capture_pageleave: true,
    session_recording: { maskAllInputs: true },
    persistence: "localStorage+cookie",
  });
}

export function track(event: string, properties?: Record<string, unknown>) {
  if (posthogEnabled) posthog.capture(event, properties);
}

export default posthog;
