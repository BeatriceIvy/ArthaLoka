"use client";

import { clearRegistryFor } from "@/lib/datasets/registry";
import { clearSession, getSession } from "./session";

/** Ends the session and wipes this account's cached dataset list from the browser. */
export function logout() {
  const session = getSession();
  if (session) clearRegistryFor(session.user.id);
  clearSession();
}
