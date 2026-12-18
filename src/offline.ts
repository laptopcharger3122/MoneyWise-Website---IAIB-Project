import { useEffect, useState } from 'react';

export type OfflineChipStatus = 'ready' | 'caching' | 'offline';

type Listener = (status: OfflineChipStatus) => void;

const listeners = new Set<Listener>();
let hasCachedResources = false;
let initialized = false;

function computeStatus(): OfflineChipStatus {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'offline';
  }
  return hasCachedResources ? 'ready' : 'caching';
}

function notifyListeners() {
  const next = computeStatus();
  listeners.forEach((listener) => listener(next));
}

function waitForWindowLoad(): Promise<void> {
  if (typeof document === 'undefined' || document.readyState === 'complete') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    window.addEventListener('load', () => resolve(), { once: true });
  });
}

function collectLoadedUrls(): string[] {
  const urls: string[] = [];
  if (
    typeof performance !== 'undefined' &&
    typeof performance.getEntriesByType === 'function'
  ) {
    const entries = performance.getEntriesByType('resource');
    for (const entry of entries) {
      if (entry && typeof entry.name === 'string' && entry.name.length > 0) {
        urls.push(entry.name);
      }
    }
  }
  if (typeof window !== 'undefined' && window.location?.href) {
    urls.push(window.location.href);
  }
  return Array.from(new Set(urls));
}

export function initOfflineSupport(): void {
  if (initialized || typeof window === 'undefined') {
    return;
  }
  initialized = true;

  window.addEventListener('online', notifyListeners);
  window.addEventListener('offline', notifyListeners);

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
    notifyListeners();
    return;
  }

  try {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'CACHE_URLS_DONE') {
        hasCachedResources = true;
        notifyListeners();
      }
    });
  } catch {
    // Ignore message listener errors on restricted environments
  }

  void (async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      const [readyRegistration] = await Promise.all([
        navigator.serviceWorker.ready,
        waitForWindowLoad(),
      ]);

      const target = readyRegistration.active || navigator.serviceWorker.controller;
      const urls = collectLoadedUrls();

      if (target && typeof target.postMessage === 'function') {
        target.postMessage({ type: 'CACHE_URLS', urls });
      }
    } catch {
      // Service worker registration or caching failed silently without blocking the app
    }
  })();
}

export function useOfflineStatus(): OfflineChipStatus {
  const [status, setStatus] = useState<OfflineChipStatus>(() => computeStatus());

  useEffect(() => {
    setStatus(computeStatus());
    const listener: Listener = (next) => setStatus(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return status;
}
