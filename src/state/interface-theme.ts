import { computed, effect, signal } from "@preact/signals";
import { INTERFACE_THEME_KEY, SYSTEM_THEME_QUERY, storedInterfaceTheme } from "../data/themes";
import type { InterfaceTheme, UiTheme } from "../data/themes";
import { readLocal, writeLocal } from "../utils/storage";

export const interfaceTheme = signal(storedInterfaceTheme(readLocal(INTERFACE_THEME_KEY)));
const systemTheme = signal<UiTheme>("dark");
export const theme = computed<UiTheme>(() => interfaceTheme.value === "system" ? systemTheme.value : interfaceTheme.value);

export function setInterfaceTheme(preference: InterfaceTheme) {
  interfaceTheme.value = preference;
  writeLocal(INTERFACE_THEME_KEY, JSON.stringify(preference));
}

/** Activate live theme changes after the initial theme is set by the HTML bootstrap. */
export function initializeInterfaceTheme() {
  const media = window.matchMedia(SYSTEM_THEME_QUERY);
  const updateSystemTheme = () => { systemTheme.value = media.matches ? "dark" : "light"; };
  updateSystemTheme();
  media.addEventListener("change", updateSystemTheme);
  effect(() => { document.documentElement.dataset.theme = theme.value; });
}
