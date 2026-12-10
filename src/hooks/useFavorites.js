"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

const FavoritesContext = createContext(null);
const KEY = "buenbocado:favorites:v1";
const ACCOUNT_KEY = "buenbocado:favorites:account:v1:";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getGuestSnapshot() {
  try {
    return localStorage.getItem(KEY) || "[]";
  } catch {
    return "[]";
  }
}

function parseGuestSnapshot(snapshot) {
  try {
    const ids = JSON.parse(snapshot);
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function readLocal() {
  return parseGuestSnapshot(getGuestSnapshot());
}

function readAccountFavorites(userId) {
  try {
    const ids = JSON.parse(localStorage.getItem(`${ACCOUNT_KEY}${userId}`) || "[]");
    return Array.isArray(ids)
      ? [...new Set(ids.filter((id) => typeof id === "string" && UUID_PATTERN.test(id)))]
      : [];
  } catch {
    return [];
  }
}

function writeAccountFavorites(userId, ids) {
  try {
    localStorage.setItem(`${ACCOUNT_KEY}${userId}`, JSON.stringify([...new Set(ids)]));
  } catch {
    // Keep the online Supabase list usable if browser storage is unavailable.
  }
}

function subscribeGuest(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener("buenbocado:favorites-changed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("buenbocado:favorites-changed", callback);
  };
}

function writeLocal(ids) {
  localStorage.setItem(KEY, JSON.stringify([...new Set(ids)]));
  window.dispatchEvent(new Event("buenbocado:favorites-changed"));
}

export function FavoritesProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accountFavorites, setAccountFavorites] = useState([]);
  const [ready, setReady] = useState(false);
  const requestNumber = useRef(0);
  const guestSnapshot = useSyncExternalStore(subscribeGuest, getGuestSnapshot, () => "[]");
  const guestFavorites = useMemo(() => parseGuestSnapshot(guestSnapshot), [guestSnapshot]);

  const loadAccountFavorites = useCallback(async (supabase, account) => {
    const requestId = ++requestNumber.current;
    const cachedIds = readAccountFavorites(account.id);
    const guestIds = readLocal().filter((id) => UUID_PATTERN.test(id));
    setAccountFavorites([...new Set([...cachedIds, ...guestIds])]);
    setReady(!navigator.onLine);
    if (!navigator.onLine) return;
    setReady(false);

    // Move UUID favorites saved before login into the signed-in account.
    if (guestIds.length) {
      const { error } = await supabase.from("favorites").upsert(
        guestIds.map((placeId) => ({ user_id: account.id, place_id: placeId })),
        { onConflict: "user_id,place_id", ignoreDuplicates: true },
      );
      if (!error) {
        const remaining = readLocal().filter((id) => !UUID_PATTERN.test(id));
        writeLocal(remaining);
      }
    }

    const { data, error } = await supabase
      .from("favorites")
      .select("place_id")
      .eq("user_id", account.id);
    if (requestId !== requestNumber.current) return;
    if (error) {
      console.error("No se pudieron cargar los guardados", error.message);
      setAccountFavorites([...new Set([...cachedIds, ...guestIds])]);
    } else {
      const ids = (data || []).map((row) => row.place_id);
      writeAccountFavorites(account.id, ids);
      setAccountFavorites(ids);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      queueMicrotask(() => setReady(true));
      return;
    }

    let active = true;
    function applyUser(nextUser) {
      setUser(nextUser);
      if (!nextUser) {
        requestNumber.current += 1;
        setAccountFavorites([]);
        setReady(true);
        return;
      }
      queueMicrotask(() => {
        if (active) loadAccountFavorites(supabase, nextUser);
      });
    }

    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      applyUser(session?.user ?? null),
    );
    supabase.auth.getUser().then(({ data: result }) => {
      if (active && result.user) applyUser(result.user);
      else if (active && !navigator.onLine) {
        supabase.auth.getSession().then(({ data: sessionData }) => {
          if (active) applyUser(sessionData.session?.user ?? null);
        });
      } else if (active) applyUser(null);
    });

    function refreshWhenOnline() {
      if (!navigator.onLine) return;
      supabase.auth.getSession().then(({ data: sessionData }) => {
        if (active && sessionData.session?.user)
          loadAccountFavorites(supabase, sessionData.session.user);
      });
    }
    window.addEventListener("online", refreshWhenOnline);

    return () => {
      active = false;
      window.removeEventListener("online", refreshWhenOnline);
      data.subscription.unsubscribe();
    };
  }, [loadAccountFavorites]);

  const toggle = useCallback(async (placeId) => {
    if (user && UUID_PATTERN.test(placeId)) {
      const supabase = createClient();
      if (!supabase) return { ok: false };
      const currentlySaved = accountFavorites.includes(placeId);
      const result = currentlySaved
        ? await supabase.from("favorites").delete().eq("place_id", placeId).eq("user_id", user.id)
        : await supabase.from("favorites").insert({ user_id: user.id, place_id: placeId });
      if (result.error) return { ok: false };
      setAccountFavorites((ids) => currentlySaved
        ? ids.filter((id) => id !== placeId)
        : [...new Set([...ids, placeId])],
      );
      return { ok: true };
    }

    try {
      const ids = readLocal();
      const next = ids.includes(placeId)
        ? ids.filter((id) => id !== placeId)
        : [...ids, placeId];
      writeLocal(next);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }, [accountFavorites, user]);

  const value = useMemo(() => ({
    favorites: user ? accountFavorites : guestFavorites,
    toggle,
    ready,
    user,
  }), [accountFavorites, guestFavorites, ready, toggle, user]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const value = useContext(FavoritesContext);
  if (!value) throw new Error("useFavorites debe usarse dentro de FavoritesProvider");
  return value;
}
