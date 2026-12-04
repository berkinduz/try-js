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

export const INTERFACE_THEME_KEY = "jspark:interfaceTheme";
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

const syntaxThemeById = Object.fromEntries(
  SYNTAX_THEMES.map((t) => [t.id, t]),
) as Record<SyntaxThemeId, (typeof SYNTAX_THEMES)[number]>;

/** Light or dark canvas for this syntax palette. */
export function getUiModeForSyntax(id: SyntaxThemeId): UiTheme {
  return syntaxThemeById[id].mode;
}
