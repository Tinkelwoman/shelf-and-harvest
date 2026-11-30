"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "shelf-harvest-install-dismissed-v1";

function detectIosSafariNonStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  if (isStandalone) return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
}

export default function PwaManager() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-fatal in restricted/dev contexts
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (localStorage.getItem(DISMISS_KEY) !== "1") {
        setInstallEvent(e as BeforeInstallPromptEvent);
      }
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    // Check iOS Safari install tip asynchronously to avoid hydration mismatch & cascading renders
    const timer = window.setTimeout(() => {
      if (localStorage.getItem(DISMISS_KEY) !== "1" && detectIosSafariNonStandalone()) {
        setShowIosGuide(true);
      }
    }, 300);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.clearTimeout(timer);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosGuide(false);
    setInstallEvent(null);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore
    }
  };

  const handleInstallClick = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  if (dismissed || (!installEvent && !showIosGuide)) return null;

  return (
    <div className="install-banner" role="region" aria-label="Install app">
      <div className="install-banner-inner">
        {installEvent ? (
          <>
            <span style={{ fontSize: 13 }}>
              <strong>Install Shelf &amp; Harvest</strong> for full-screen standalone mode in the
              kitchen.
            </span>
            <div className="row-wrap" style={{ gap: 6 }}>
              <button
                type="button"
                id="pwa-install-btn"
                className="btn btn-primary btn-sm"
                onClick={handleInstallClick}
              >
                <Download size={14} /> Install App
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleDismiss}
                aria-label="Dismiss install banner"
              >
                <X size={15} />
              </button>
            </div>
          </>
        ) : (
          <>
            <span
              style={{
                fontSize: 13,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                flexWrap: "wrap",
              }}
            >
              <strong>Add to Home Screen:</strong> tap{" "}
              <Share size={14} style={{ display: "inline" }} /> <strong>Share</strong> →{" "}
              <strong>Add to Home Screen</strong> for full-screen app mode.
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleDismiss}
              aria-label="Dismiss iOS install tip"
            >
              <X size={15} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
