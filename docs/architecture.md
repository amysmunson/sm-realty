# Architecture

## Overview

Shen Munson Realty is a Next.js App Router application that serves a public real-estate website and an authenticated admin dashboard. The app combines server components, client components, server actions, and a small API route for account creation.

The project is organized around three main concerns:

- Public marketing pages and listing pages.
- Lead-capture flows for contact, rental applications, and showing requests.
- Admin tooling for editing property data, homepage media, agents, and inbound requests.

## Rendering Model

The app uses the Next.js App Router under `app/`.

- Page routes such as `app/page.js`, `app/about/page.js`, and `app/properties/[id]/page.js` render the public site.
- Client components handle interactive UI such as the dashboard, profile page, photo viewers, and editing tables.
- Server actions handle form submission for contact, rental, and showing request flows.
- The registration route under `app/api/register-auth/route.js` performs account creation through the `lib/auth` helper.

## Shared Layout

The root layout in `app/layout.js` loads the global font, global CSS, shared styles, the site header, and the footer. This keeps the public pages and admin pages visually consistent while allowing route-level customization.

The site shell is intentionally shared:

- `app/components/utils/SiteHeader.js` renders the responsive header and theme toggle.
- `app/components/utils/Footer.js` renders the footer links and contact information.
- `app/styles.css` contains the shared utility classes for buttons, cards, banners, tables, modals, headings, and nav elements.
- `app/globals.css` owns the theme variables and global color behavior.

## Data Access Layer

Application code never talks to a backend SDK directly. Instead, pages,
components, server actions, and route handlers go through a set of
provider-agnostic wrappers in `lib/`:

- `lib/db.js` — database reads and writes (`selectRows`, `insertRows`, `updateRows`, `deleteRows`, plus a named helper for the compound homepage-photo query).
- `lib/storage.js` — file storage (`getPublicUrl`, `uploadFile`, `removeFiles`).
- `lib/auth.js` — authentication (`getSessionUserId`, `onAuthChange`, `signInWithEmailPassword`, `signOut`, `signUpWithEmailPassword`).

These wrappers are backed by a single adapter, `lib/providers/supabase/client.js`,
which is the only module in the codebase that imports the Supabase SDK. Swapping
to a different backend means reimplementing the three `lib/` wrappers (and this
adapter) — no page, component, or action needs to change.

The helpers return a `{ data, error }` shape so call sites handle results
uniformly regardless of the underlying provider.

## Data Flow

The application treats the database (currently Supabase) as the central system of record.

- Public pages read through `lib/db` and `lib/storage` to display properties, agents, and photos.
- Form submissions write through `lib/db` and then trigger notification email as a best-effort side effect.
- Admin edit screens load data through `lib/db`, mutate records in place, and keep the UI synced with optimistic or local state updates where practical.

The data adapter exposes two client modes:

- A default browser/anon client for public reads and low-risk inserts (and RLS-respecting admin reads).
- A service-role client for server-side workflows that need elevated permissions, selected by passing `{ admin: true }` to the `lib/db` helpers.
