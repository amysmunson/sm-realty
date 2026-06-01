// Provider-agnostic authentication. Application code calls these helpers instead
// of touching the auth SDK directly

import { getDefaultClient, createStatelessClient } from "@/lib/providers/supabase/client";

// The id of the currently signed-in user, or null if there's no session.
export async function getSessionUserId() {
  const {
    data: { session },
  } = await getDefaultClient().auth.getSession();
  return session?.user?.id || null;
}

// Subscribe to auth state changes. `callback` receives the current user id
// (or null) whenever it changes. Returns a function that unsubscribes.
export function onAuthChange(callback) {
  const {
    data: { subscription },
  } = getDefaultClient().auth.onAuthStateChange((_event, session) => {
    callback(session?.user?.id || null);
  });

  return () => subscription.unsubscribe();
}

// Sign in with email + password. Returns { error }.
export async function signInWithEmailPassword(email, password) {
  const { error } = await getDefaultClient().auth.signInWithPassword({ email, password });
  return { error };
}

// Sign the current user out.
export async function signOut() {
  return getDefaultClient().auth.signOut();
}

// Create a new account with email + password and optional user metadata.
// Uses a stateless client so it can run in a route handler without disturbing
// the shared session. Returns { userId, error }.
export async function signUpWithEmailPassword({ email, password, metadata }) {
  const { data, error } = await createStatelessClient().auth.signUp({
    email,
    password,
    options: { data: metadata },
  });
  return { userId: data?.user?.id, error };
}
