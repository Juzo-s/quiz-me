"use client";

import { useSyncExternalStore } from "react";

/**
 * UI preferences stored in localStorage and mirrored as classes on <html>
 * (`light`, `sb-collapsed`). The inline script in the root layout applies them
 * before first paint, so there is no flash.
 */

export type ColorScheme = "dark" | "light";

import { SIDEBAR_KEY, THEME_KEY } from "./boot";

const EVENT = "qm-prefs-change";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

function setClass(cls: string, on: boolean, key: string, value: string) {
  document.documentElement.classList.toggle(cls, on);
  try {
    if (on) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function useColorScheme(): [ColorScheme, (s: ColorScheme) => void] {
  const scheme = useSyncExternalStore(
    subscribe,
    () => (document.documentElement.classList.contains("light") ? "light" : "dark"),
    () => "dark" as const,
  );
  return [scheme, (s) => setClass("light", s === "light", THEME_KEY, "light")];
}

export function useSidebarCollapsed(): [boolean, () => void] {
  const collapsed = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("sb-collapsed"),
    () => false,
  );
  return [collapsed, () => setClass("sb-collapsed", !collapsed, SIDEBAR_KEY, "collapsed")];
}
