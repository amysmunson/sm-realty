# Troubleshooting

## Missing Environment Variables

If the app fails to start or a server action throws an environment error, check that these variables are set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `TURNSTILE_SECRET_KEY`
- `RESEND_API_KEY`
- `RESEND_TO_EMAIL`

## Supabase Connection Issues

Symptoms:

- Empty pages where data should appear.
- Failed inserts from forms.
- Admin pages that cannot load or save records.

Things to check:

- The Supabase URL and keys.
- Row-level security rules.
- Whether the app is using the browser client or the service-role client for the workflow.

## Turnstile Problems

Symptoms:

- Contact, rental, or showing submissions fail immediately.
- Errors mentioning missing or invalid Turnstile tokens.

Things to check:

- The widget is mounted on the page.
- The secret key exists in the environment.
- The token field is being posted as `cf-turnstile-response`.

## Email Delivery Problems

Symptoms:

- Requests save successfully but no email arrives.
- Console output mentions Resend failures.

Things to check:

- `RESEND_API_KEY` and `RESEND_TO_EMAIL` are present.
- The sender address is allowed by the Resend account setup.
- The request actually completed in Supabase even if email failed.

## Login And Signup Problems

Symptoms:

- Magic-link issues in deployment.
- Signup appears to succeed but the user profile record is not created.

Things to check:

- Supabase Auth settings.
- The registration API route.
- The `users` table insert after sign-up.
- The deployed domain and redirect settings in Supabase.

## Theme Toggle Issues

Symptoms:

- Theme preference resets unexpectedly.
- Dark or light mode does not match the manual selection.

Things to check:

- Browser localStorage access.
- The `html.theme-light` and `html.theme-dark` classes.
- Whether the user has an explicit stored preference.

## Admin Save Conflicts

Symptoms:

- Save buttons remain enabled after a save.
- The page warns that there are pending saves.

Things to check:

- Whether a row-level save returned an error.
- Whether a modal save was closed too early.
- Whether a row is still dirty in local component state.
