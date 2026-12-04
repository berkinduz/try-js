import { computed, effect, signal } from "@preact/signals";
import {
  INTERFACE_THEME_KEY, SYNTAX_THEME_KEY, SYNTAX_THEME_MODES, SYSTEM_THEME_QUERY,
  legacyInterfaceTheme, storedInterfaceTheme,
} from "../data/themes";
import type { InterfaceTheme, UiTheme } from "../data/themes";
import { readLocal, writeLocal } from "../utils/storage";

function loadInterfaceTheme(): InterfaceTheme {
  const saved = readLocal(INTERFACE_THEME_KEY);
  const migrated = legacyInterfaceTheme(saved, readLocal(SYNTAX_THEME_KEY), SYNTAX_THEME_MODES);
  if (migrated) writeLocal(INTERFACE_THEME_KEY, JSON.stringify(migrated));
  return migrated ?? storedInterfaceTheme(saved);
}

export const interfaceTheme = signal(loadInterfaceTheme());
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
