---
name: pwa-and-cache
description: Runbook for maintaining PWA assets, manifest configurations, service worker caching, and TanStack Query exponential retries.
---

# PWA and Caching Strategy Skill

## Progressive Web App (PWA) Maintenance
1. **Manifest Configuration**: Defined in `app/manifest.ts`. Update theme colors, application name, and icon arrays here.
2. **Service Worker**: Registered via `components/pwa/pwa-register.tsx` upon window load.
3. **Install Prompt**: Managed via `components/pwa/pwa-install-banner.tsx` intercepting `beforeinstallprompt`.

## TanStack Query Caching & Retries
- Queries default to `staleTime: 5 * 60 * 1000` (5 minutes) and `gcTime: 15 * 60 * 1000`.
- Exponential backoff retry strategy: `retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)`.
- Skip retries on 401, 403, and 404 client HTTP status codes.
