# Integrations

## Data, Storage, and Auth Layer

Application code accesses the backend only through provider-agnostic wrappers, so
the provider below can be swapped without touching pages, components, or actions:

- `lib/db.js` — database reads and writes.
- `lib/storage.js` — file storage (image uploads and public URLs).
- `lib/auth.js` — authentication (session, sign-in, sign-out, sign-up).

`lib/providers/supabase/client.js` is the single adapter that implements these
against Supabase; it is the only module that imports the Supabase SDK. To move to
a different backend, reimplement the wrappers above and this adapter.

## Supabase

Supabase is the current backend behind the data/storage/auth layer.

Used for:

- Database reads and writes.
- Auth sign-up and login profile storage.
- Admin editing flows.
- Public property, agent, and photo data.

Implementation notes:

- `lib/providers/supabase/client.js` creates the clients: a default (publishable/anon key) client, and a service-role client for privileged server-side access.
- Privileged server workflows opt into the service-role client by passing `{ admin: true }` to the `lib/db` helpers.
- The app stores public data such as properties, photos, contact requests, rental applications, showing requests, availability, agents, and users in Supabase tables, and images in the `photo_bucket` storage bucket.

## Vercel

Vercel is the deployment target for the public site and admin UI.

Used for:

- Hosting.
- Environment variable management.
- Preview and production deployments.

Implementation notes:

- The repo is already structured for Vercel's Next.js deployment model.
- Build output uses the standard `next build` and `next start` commands.

## Cloudflare Turnstile

Turnstile protects the public request forms.

Used in:

- Contact submission.
- Rental application submission.
- Showing request submission.

Implementation notes:

- `lib/verifyTurnstile.js` validates the token server-side.
- The server action or route handler should fail early if the token is missing or invalid.
- The client-side widgets provide the token under the `cf-turnstile-response` field.

## Resend

Resend is used for notification email delivery.

Used for:

- Contact request notifications.
- Rental application notifications.
- Showing request notifications.
- Registration-related notification flows where configured.

Implementation notes:

- `lib/sendNotificationEmail.js` posts to the Resend API.
- Email sending is best-effort: database writes should still succeed even if email delivery fails.
- Replies are directed to the submitter where available.
