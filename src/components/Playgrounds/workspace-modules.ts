import { signal } from "@preact/signals";
import type { ComponentType } from "preact";
import type { AppMode, PlaygroundSurface } from "../../utils/playground";

function workspace(importComponent: () => Promise<ComponentType>) {
  const component = signal<ComponentType>();
  let pending: Promise<ComponentType> | undefined;
  return {
    component,
    load() {
      pending ??= importComponent().then((loaded) => {
        component.value = loaded;
        return loaded;
      }, (error: unknown) => {
        pending = undefined;
        throw error;
      });
      return pending;
    },
  };
}

export const workspaceModules = {
  js: workspace(() => import("../JsPlayground/JsPlayground").then(({ JsPlayground }) => JsPlayground)),
  web: workspace(() => import("../WebPlayground/VanillaPlayground").then(({ VanillaPlayground }) => VanillaPlayground)),
  react: workspace(() => import("../WebPlayground/ReactPlayground").then(({ ReactPlayground }) => ReactPlayground)),
} satisfies Record<AppMode, ReturnType<typeof workspace>>;

export function workspaceForSurface(surface: PlaygroundSurface) {
  return workspaceModules[surface === "web" || surface === "react" ? surface : "js"];
}

export function preloadWorkspace(surface: PlaygroundSurface) {
  void workspaceForSurface(surface).load().catch(() => {});
}

export function preloadOtherWorkspaces(activeMode: AppMode) {
  const preload = () => {
    for (const [mode, workspace] of Object.entries(workspaceModules)) {
      if (mode !== activeMode) void workspace.load().catch(() => {});
    }
  };
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(preload);
    return () => window.cancelIdleCallback(id);
  }
  const timer = window.setTimeout(preload, 1000);
  return () => window.clearTimeout(timer);
}
