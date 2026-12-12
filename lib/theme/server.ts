import { cookies } from "next/headers";
import { isTheme, THEME_COOKIE, type Theme } from "./config";

/** Reads the colour theme chosen by the user (cookie); defaults to the system setting. */
export async function getRequestTheme(): Promise<Theme> {
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(value) ? value : "system";
}
