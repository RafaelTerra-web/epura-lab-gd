"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type WebkitDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type WebkitEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type ScreenOrientationLockable = ScreenOrientation & {
  lock?: (orientation: string) => Promise<void>;
  unlock?: () => void;
};

export function useFullscreenOrientation(
  containerRef: React.RefObject<HTMLDivElement | null>
) {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState(false);
  const [orientationLocked, setOrientationLocked] = useState(false);
  const [showRotateHint, setShowRotateHint] = useState(false);

  const savedScrollRef = useRef<{ x: number; y: number } | null>(null);
  const orientationLockedRef = useRef(false);
  const hintTimerRef = useRef<number | null>(null);

  const isFullscreen = isNativeFullscreen || isCssFullscreen;

  const unlockOrientationSafe = useCallback(() => {
    if (!orientationLockedRef.current) return;
    orientationLockedRef.current = false;
    setOrientationLocked(false);
    try {
      const so = screen?.orientation as ScreenOrientationLockable | undefined;
      so?.unlock?.();
    } catch {
      // ignore unsupported browsers
    }
  }, []);

  const restoreScrollSafe = useCallback(() => {
    const saved = savedScrollRef.current;
    if (!saved) return;
    savedScrollRef.current = null;
    requestAnimationFrame(() => {
      window.scrollTo(saved.x, saved.y);
    });
  }, []);

  const tryLockLandscape = useCallback(async () => {
    const isMobileLike =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024);
    if (!isMobileLike) return;

    try {
      const so = screen?.orientation as ScreenOrientationLockable | undefined;
      if (so && typeof so.lock === "function") {
        await so.lock("landscape");
        orientationLockedRef.current = true;
        setOrientationLocked(true);
        setShowRotateHint(false);
        return;
      }
    } catch {
      // Safari / iOS / unsupported desktop browsers reject lock()
    }

    // Fallback hint when portrait & orientation lock is unsupported (e.g. iPhone Safari)
    if (window.innerHeight > window.innerWidth) {
      setShowRotateHint(true);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = window.setTimeout(() => setShowRotateHint(false), 4000);
    }
  }, []);

  // Sync native fullscreen changes (standard + webkit)
  useEffect(() => {
    const onFsChange = () => {
      const doc = document as WebkitDoc;
      const el = containerRef.current;
      const active = Boolean(
        el && (document.fullscreenElement === el || doc.webkitFullscreenElement === el)
      );
      setIsNativeFullscreen(active);
      if (active) setIsCssFullscreen(false);
      if (!active) {
        unlockOrientationSafe();
        setShowRotateHint(false);
        restoreScrollSafe();
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, [containerRef, restoreScrollSafe, unlockOrientationSafe]);

  // Dismiss rotate hint automatically once device rotates to landscape
  useEffect(() => {
    if (!isFullscreen) return;
    const onOrient = () => {
      if (window.innerWidth > window.innerHeight) {
        setShowRotateHint(false);
      }
    };
    window.addEventListener("orientationchange", onOrient);
    window.addEventListener("resize", onOrient);
    return () => {
      window.removeEventListener("orientationchange", onOrient);
      window.removeEventListener("resize", onOrient);
    };
  }, [isFullscreen]);

  // Lock background page scroll cleanly during CSS fullscreen fallback
  useEffect(() => {
    if (!isCssFullscreen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevDocOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevDocOverflow;
    };
  }, [isCssFullscreen]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      unlockOrientationSafe();
    };
  }, [unlockOrientationSafe]);

  const enterFullscreen = useCallback(async () => {
    const el = containerRef.current as WebkitEl | null;
    if (!el) return;
    savedScrollRef.current = { x: window.scrollX, y: window.scrollY };

    try {
      if (typeof el.requestFullscreen === "function") {
        await el.requestFullscreen();
        await tryLockLandscape();
        return;
      }
      if (typeof el.webkitRequestFullscreen === "function") {
        await Promise.resolve(el.webkitRequestFullscreen());
        const doc = document as WebkitDoc;
        if (doc.webkitFullscreenElement !== el) {
          await new Promise<void>((resolve) => {
            const finish = () => {
              window.clearTimeout(timeout);
              document.removeEventListener("webkitfullscreenchange", finish);
              resolve();
            };
            const timeout = window.setTimeout(finish, 250);
            document.addEventListener("webkitfullscreenchange", finish, { once: true });
          });
        }
        if (doc.webkitFullscreenElement === el) {
          await tryLockLandscape();
          return;
        }
      }
    } catch {
      // Fall through to CSS fullscreen fallback (iPhone Safari, etc.)
    }

    setIsCssFullscreen(true);
    await tryLockLandscape();
  }, [containerRef, tryLockLandscape]);

  const exitFullscreen = useCallback(async () => {
    const doc = document as WebkitDoc;
    const el = containerRef.current;

    unlockOrientationSafe();
    setShowRotateHint(false);

    if (isCssFullscreen) {
      setIsCssFullscreen(false);
      restoreScrollSafe();
      return;
    }

    try {
      if (document.fullscreenElement === el && typeof document.exitFullscreen === "function") {
        await document.exitFullscreen();
      } else if (
        doc.webkitFullscreenElement === el &&
        typeof doc.webkitExitFullscreen === "function"
      ) {
        await Promise.resolve(doc.webkitExitFullscreen());
      }
    } catch {
      // ignore
    }
    restoreScrollSafe();
  }, [containerRef, isCssFullscreen, restoreScrollSafe, unlockOrientationSafe]);

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreen) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen, isFullscreen]);

  return {
    isNativeFullscreen,
    isCssFullscreen,
    isFullscreen,
    orientationLocked,
    showRotateHint,
    dismissRotateHint: () => setShowRotateHint(false),
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}
