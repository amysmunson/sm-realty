// Supabase provider. 
// The only module in the codebase that imports the Supabase
// SDK directly. Everything else goes through lib/db.js, lib/storage.js, and
// lib/auth.js. 

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Storage bucket used for all property/agent/homepage images.
export const STORAGE_BUCKET = "photo_bucket";

// Default client (publishable / anon key). Session-aware in the browser and
// anonymous on the server. Used for all public reads/writes and the
// RLS-respecting admin UI. Created lazily so the SDK isn't instantiated until
// it's actually needed.
let defaultClient = null;
export function getDefaultClient() {
  if (!defaultClient) {
    if (!supabaseUrl || !publishableKey) {
      throw new Error("Missing Supabase environment variables.");
    }
    defaultClient = createClient(supabaseUrl, publishableKey);
  }
  return defaultClient;
}

// Service-role client. Server-only — bypasses row-level security. Used by
// privileged server actions (e.g. creating a showing request and its
// availability rows in one step).
let serviceClient = null;
export function getServiceClient() {
  const serviceKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Missing Supabase server env vars.");
  }
  if (!serviceClient) {
    serviceClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return serviceClient;
}

// A fresh, stateless client for one-off auth calls (e.g. sign-up) in route
// handlers, where we don't want to touch or persist the shared session.
export function createStatelessClient() {
  if (!supabaseUrl || !publishableKey) {
    throw new Error("Missing Supabase environment variables.");
  }
  return createClient(supabaseUrl, publishableKey);
}
