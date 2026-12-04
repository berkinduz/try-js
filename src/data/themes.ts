// Syntax palettes describe the editor canvas independently of the surrounding UI.
export type SyntaxThemeId =
  | "one-dark"
  | "one-light"
  | "dracula"
  | "github-light"
  | "monokai"
  | "solarized-dark";

export type UiTheme = "light" | "dark";
export type InterfaceTheme = UiTheme | "system";
export type SyntaxThemePreference = SyntaxThemeId | "auto";

export const INTERFACE_THEME_KEY = "jspark:interfaceTheme";
export const SYNTAX_THEME_KEY = "jspark:syntaxTheme";
export const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";

export function storedInterfaceTheme(value?: string | null): InterfaceTheme {
  if (value === "light" || value === '"light"') return "light";
  if (value === "dark" || value === '"dark"') return "dark";
  return "system";
}

export const SYNTAX_THEMES: {
  id: SyntaxThemeId;
  label: string;
  mode: UiTheme;
}[] = [
  { id: "one-dark", label: "One Dark", mode: "dark" },
  { id: "one-light", label: "One Light", mode: "light" },
  { id: "dracula", label: "Dracula", mode: "dark" },
  { id: "github-light", label: "GitHub Light", mode: "light" },
  { id: "monokai", label: "Monokai", mode: "dark" },
  { id: "solarized-dark", label: "Solarized Dark", mode: "dark" },
];

export const SYNTAX_THEME_GROUPS = (["light", "dark"] as const).map((mode) => ({
  label: mode === "light" ? "Light" : "Dark",
  themes: SYNTAX_THEMES.filter((theme) => theme.mode === mode),
}));

export const SYNTAX_THEME_MODES = Object.fromEntries(
  SYNTAX_THEMES.map(({ id, mode }) => [id, mode]),
) as Record<SyntaxThemeId, UiTheme>;

export function legacyInterfaceTheme(
  savedInterface: string | null | undefined,
  savedSyntax: string | null,
  modes: Readonly<Record<string, UiTheme | undefined>>,
): UiTheme | undefined {
  if (savedInterface != null || savedSyntax == null) return;
  const mode = modes[savedSyntax];
  return mode === "light" || mode === "dark" ? mode : undefined;
}

/** Light or dark canvas for this syntax palette. */
export function getUiModeForSyntax(id: SyntaxThemeId): UiTheme {
  return SYNTAX_THEME_MODES[id];
}
