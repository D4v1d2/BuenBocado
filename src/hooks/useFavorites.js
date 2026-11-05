"use client";
import { useSyncExternalStore } from "react";
const KEY = "buenbocado:favorites:v1";
const EVENT = "buenbocado:favorites-changed";
function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(KEY) || "[]";
  } catch {
    return "[]";
  }
}
function parse(raw) {
  try {
    const ids = JSON.parse(raw);
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}
export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  function toggle(id) {
    const ids = parse(snapshot());
    localStorage.setItem(
      KEY,
      JSON.stringify(
        ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id],
      ),
    );
    window.dispatchEvent(new Event(EVENT));
  }
  return { favorites: parse(raw), toggle };
}
