# CHANGELOG: PatchMyCity

All notable changes to this project will be documented in this file.
Format follows Keep a Changelog (Added, Changed, Fixed, Security).

---

## [1.3.0] - 2026-11-28

### Fixed
- **Production Map OpenStreetMap 403 Access Blocked:**
  - Resolved `403 Access blocked – App is not following the tile usage policy of OpenStreetMap's volunteer-run servers` in deployed Render environments.
  - Replaced unrestricted direct dependency on volunteer-run standard OSM tile server with a CDN-backed basemap architecture.
  - Implemented `client/src/config/mapConfig.ts` providing **CARTO Voyager** as the default production tile provider (`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png`, subdomains `a, b, c, d`, maxZoom 20).
  - Added support for alternative commercial providers via environment variables (`VITE_MAP_PROVIDER=maptiler` with `VITE_MAPTILER_API_KEY`, `VITE_MAP_PROVIDER=stadia` with `VITE_STADIA_API_KEY`, or custom CDN URLs).
  - Added explicit guard preventing `tile.openstreetmap.org` from being configured, enforcing compliance with OpenStreetMap's Tile Usage Policy.
  - Added graceful Leaflet tile error handling in `client/src/components/Map/CityMap.tsx` with error thresholding to prevent infinite network retry loops.
  - Added user-facing fallback alert banners for missing API credentials and unreachable network tiles while keeping coordinate selection, markers, popups, and report submissions fully operational.
  - Added automatic container dimension recalculation (`map.invalidateSize()`) on mount and window resize to eliminate tile distortion or gray areas.
  - Documented configuration options in `.env.example` and added `VITE_MAP_PROVIDER: carto` to `render.yaml`.
  - Added comprehensive test coverage in `client/src/config/mapConfig.test.ts` (7 new tests).

---

## [1.2.0] - 2026-11-27

### Added
- **Render Production Deployment Configuration:**
  - Authored `render.yaml` declaring full-stack Node.js Web Service on Render with unified build (`npm install --include=dev && npm run build`) and start command (`npm start`).
  - Added multi-path static asset resolution (`client/dist`) and SPA wildcard routing with path exclusion for `/api` and `/assets`.
- **Supabase Persistence & Resilience Layer:**
  - Integrated `@supabase/supabase-js` into `server/src/services/supabase.ts` for reports, events, evidence, quests, members, and point transactions.
  - Added automatic database synchronization on startup and asynchronous persistence with non-blocking error handling.
  - Enhanced `GET /api/v1/health` with comprehensive, honest database status reporting (`connected`, `unconfigured_in_memory_mode`, or `connection_error`).
- **Comprehensive Production-Readiness Test Suite:**
  - Expanded test suite from 14 to 29 automated tests across 5 test suites.
  - Added client localization integrity tests in `client/src/i18n.test.ts`.
  - Added server tests for health check, image validation, audit event generation, state machine transitions, duplicate backing rejection, evidence points, and 404 envelope.

### Changed
- **Gemini Model Configuration & Timeout Hardening:**
  - Verified active API model availability and configured `gemini-3.5-flash`.
  - Added `withTimeout` wrapper and image payload resolver in `server/src/services/gemini.ts` handling data URLs, base64 strings, and remote HTTP/HTTPS images with graceful fallback to structured mock data.
- **Client Test Script:**
  - Added `"test": "vitest run"` script to `client/package.json` enabling unified workspace testing (`npm test`).

### Fixed
- **Client Production TypeScript Exclude Pattern:**
  - Excluded `**/*.test.ts`, `**/*.test.tsx` from [`client/tsconfig.json`](file:///d:/Hack_Wave/client/tsconfig.json) so production `tsc` during Render build does not attempt to typecheck test files that depend on devDependencies like `vitest`.
- **Cleaned Untracked Scratch Files:**
  - Safely removed accidental scratch files `client/inde.html` and `client/styl.css`.
- **Image Upload Security & Format Validation:**
  - Added MIME type and 10MB file size checks on client file input.
  - Added server-side validation against non-image schemes and malicious payloads.

---

## [1.1.0] - 2026-10-25

### Changed
- **Geographic Center Localized to Bhopal, MP:**
  - Shifted default interactive map center to Bhopal civic coordinates (`23.2599, 77.4126`).
  - Seed demo reports and active quests updated to prominent Bhopal landmarks: MP Nagar Zone-1, VIP Road Lake Promenade, and New Market TT Nagar.
  - Report pin selection default coordinates and address placeholders updated to Bhopal.

### Fixed
- **PostCSS Glass Shadow HMR Issue:**
  - Resolved `shadow-glass class does not exist` Vite/PostCSS error by defining native CSS box-shadow properties and utilities in `client/src/index.css`.

---

## [1.0.0] - 2026-10-25

### Added
- **Full-Stack Architecture:**
  - Single coherent repository with `server/` (Express, TypeScript, Zod, Helmet, Rate Limiter) and `client/` (React, Vite, TypeScript, Tailwind CSS, Leaflet).
  - Versioned PostgreSQL schema migrations (`supabase/migrations/`) with Row Level Security (RLS) policies and seed data (`is_demo = TRUE`).
- **Google Gemini 2.5 Flash Vision Integration:**
  - Dedicated backend service `server/src/services/gemini.ts` using official `@google/generative-ai` SDK.
  - Zod structured output validation for image diagnostics, translation, and quest generation.
  - Prompt-injection sanitization and transparent Mock Mode fallback when API credentials are absent.
- **Enforced Lifecycle State Machine:**
  - Strict server-side state transitions following Section 5.1 domain rules.
  - Immutable append-only audit trail (`report_events`) tracking actor, from_status, to_status, and justification.
  - Verification requirements: minimum accepted evidence and admin or community confirmations.
- **Geospatial & Weighted Duplicate Radar:**
  - Haversine distance screening (max 100 meters, within 30 days).
  - Multi-factor scoring (distance 0.5, category 0.3, time 0.2) with 0.6 threshold preventing duplicate clutter.
- **Deterministic Points & Badges Engine:**
  - Unique composite idempotency key `{event_type}:{source_id}:{user_id}` on all point transactions.
  - Daily point caps preventing farming.
  - Rule-based badges: First Spark, Evidence Hero, Quest Squad Member, Neighborhood Guardian.
- **City Quest Mode (Signature Innovation):**
  - Verified issues unlock collaborative neighborhood missions.
  - Safety screening prohibiting hazardous manual repair instructions.
  - Squad enlistment and photographic evidence submissions.
- **Bilingual & Accessible UI:**
  - Seamless English and Hindi (Devanagari) internationalization (`en.json`, `hi.json`).
  - Accessible list alternative to the interactive map (`ReportListView`).
  - WCAG AA high-contrast design system.
- **End-to-End Verification:**
  - Vitest test suite with 14 passing unit and integration tests across state machine, points idempotency, duplicate radar, and API routes.
  - Automated browser subagent recording full demo journey (`full_demo_journey_1792913788766.webp`).
