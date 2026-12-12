"use client";

import { useSyncExternalStore } from "react";

export interface SessionUser {
  id: string;
  email: string;
  company_name: string;
  created_at: string;
}

export interface Session {
  token: string;
  user: SessionUser;
}

export type SessionState =
  | { status: "loading" }
  | { status: "anon" }
  | { status: "authed"; session: Session };

/**
 * The access token lives in localStorage (the API is a separate origin and uses
 * a Bearer header). Trade-off: readable by any script on the page, so keep the
 * app free of third-party scripts and consider httpOnly cookies later.
 */
const KEY = "arthaloka.session.v1";
const EVENT = "arthaloka:session";
const EXPIRED_FLAG = "arthaloka.session.expired";

const LOADING: SessionState = { status: "loading" };
const ANON: SessionState = { status: "anon" };

let cachedRaw: string | null | undefined;
let cachedState: SessionState = LOADING;

/** Reads the `exp` claim (seconds) of a JWT without verifying it; the server remains the authority. */
function tokenExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

function parse(raw: string | null): SessionState {
  if (!raw) return ANON;
  try {
    const session = JSON.parse(raw) as Session;
    if (!session?.token || !session.user?.id) return ANON;
    const exp = tokenExpiry(session.token);
    if (exp !== null && exp * 1000 <= Date.now()) return ANON;
    return { status: "authed", session };
  } catch {
    return ANON;
  }
}

function read(): SessionState {
  if (typeof window === "undefined") return LOADING;
  const raw = window.localStorage.getItem(KEY);
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  cachedState = parse(raw);
  return cachedState;
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback); // logout / login in another tab
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useSession(): SessionState {
  return useSyncExternalStore(subscribe, read, () => LOADING);
}

export function getSession(): Session | null {
  const state = read();
  return state.status === "authed" ? state.session : null;
}

export function getToken(): string | null {
  return getSession()?.token ?? null;
}

export function setSession(session: Session) {
  window.sessionStorage.removeItem(EXPIRED_FLAG);
  window.localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(EVENT));
}

/** `expired: true` marks a server-side rejection so the login page can explain it. */
export function clearSession(options: { expired?: boolean } = {}) {
  if (options.expired) window.sessionStorage.setItem(EXPIRED_FLAG, "1");
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

const noopSubscribe = () => () => {};

/** True while the last sign-out was caused by a rejected token; cleared by the next successful sign-in. */
export function useSessionExpiredNotice(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => window.sessionStorage.getItem(EXPIRED_FLAG) === "1",
    () => false,
  );
}
