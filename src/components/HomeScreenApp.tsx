import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";

export function HomeScreenApp() {
  const [installed] = useState(() => window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
  const [offlineReady, setOfflineReady] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    if (Capacitor.isNativePlatform() || !import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    let active = true;
    const online = () => setOffline(!navigator.onLine);
    window.addEventListener("online", online);
    window.addEventListener("offline", online);
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).then(registration => {
      if (!active) return;
      if (registration.waiting) setWaiting(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (active && worker.state === "installed" && navigator.serviceWorker.controller) setWaiting(registration.waiting);
        });
      });
      navigator.serviceWorker.ready.then(() => { if (active) setOfflineReady(true); });
    }).catch(() => { /* Online simulator remains available if caching is unavailable. */ });
    return () => { active = false; window.removeEventListener("online", online); window.removeEventListener("offline", online); };
  }, []);
  if (Capacitor.isNativePlatform()) return null;
  const update = () => {
    if (!window.confirm("Save your current scenario in Reports before updating. Reload the app now?")) return;
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
    waiting?.postMessage("ACTIVATE_UPDATE");
  };
  return <aside className="home-screen-app" aria-label="Home Screen app">
    <div className="row"><span role="status">{offline ? "Offline · local simulation" : offlineReady ? "Ready for offline use" : "Card Simulator for your Home Screen"}</span><div className="actions">{!installed && <button onClick={() => setHelp(!help)} aria-expanded={help}>Install on iPhone</button>}{waiting && <button onClick={update}>Update available</button>}</div></div>
    {help && <div><p>In Safari, tap Share → Add to Home Screen → enable Open as Web App if shown → Add. Open Card Simulator from its new icon.</p><p>Open it once online and wait for “Ready for offline use” before disconnecting. Calculations and locally saved scenarios work offline; email and cloud services require internet.</p><p>Save your work in Reports. Keep a JSON backup before moving between Safari and the Home Screen app, or deleting the app.</p></div>}
    {offline && <p>Cloud sync, sign-in and email services are unavailable offline. Save scenarios locally in Reports.</p>}
  </aside>;
}
