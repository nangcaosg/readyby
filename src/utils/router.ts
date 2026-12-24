import { useCallback, useEffect, useState } from 'react';

export type AppRoute = '/' | '/login' | '/privacy' | '/terms';

const NAV_EVENT = 'readyby:navigate';

export function normalizePathname(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (cleaned === '/login') return '/login';
  if (cleaned === '/privacy') return '/privacy';
  if (cleaned === '/terms') return '/terms';
  return '/';
}

export function getCurrentRoute(): AppRoute {
  if (typeof window === 'undefined') return '/';
  return normalizePathname(window.location.pathname);
}

export function navigateTo(path: AppRoute, options?: { replace?: boolean }): void {
  if (typeof window === 'undefined') return;
  const target = normalizePathname(path);
  const current = normalizePathname(window.location.pathname);
  if (current !== target) {
    if (options?.replace) {
      window.history.replaceState({ route: target }, '', target);
    } else {
      window.history.pushState({ route: target }, '', target);
    }
  }
  window.dispatchEvent(new CustomEvent(NAV_EVENT, { detail: target }));
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
}

export function goBackOrFallback(fallback: AppRoute = '/'): void {
  if (typeof window === 'undefined') return;
  if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
    window.history.back();
    return;
  }
  navigateTo(fallback);
}

export function useAppRoute(): {
  route: AppRoute;
  navigate: (path: AppRoute, options?: { replace?: boolean }) => void;
} {
  const [route, setRoute] = useState<AppRoute>(() => getCurrentRoute());

  useEffect(() => {
    const syncRoute = () => setRoute(getCurrentRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener(NAV_EVENT, syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener(NAV_EVENT, syncRoute);
    };
  }, []);

  const navigate = useCallback((path: AppRoute, options?: { replace?: boolean }) => {
    navigateTo(path, options);
  }, []);

  return { route, navigate };
}
