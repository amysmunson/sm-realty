"use client";

import { useEffect, useState } from "react";
import { getSessionUserId, onAuthChange } from "@/lib/auth";

export function useCurrentUserId() {
  const [userId, setUserId] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadFromSession() {
      const id = await getSessionUserId();

      if (!active) {
        return;
      }

      setUserId(id || false);
      setLoading(false);
    }

    loadFromSession();

    const unsubscribe = onAuthChange((id) => {
      if (!active) {
        return;
      }

      setUserId(id || false);
      setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { userId, loading };
}
