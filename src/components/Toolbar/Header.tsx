import type { ComponentChildren, JSX } from "preact";
import type { PlaygroundSurface } from "../../utils/playground";
import { Brand } from "../Brand/Brand";
import "./Toolbar.css";

interface HeaderProps {
  navigationLabel: string;
  navigation: ComponentChildren;
  actions: ComponentChildren;
  onHome?: JSX.MouseEventHandler<HTMLAnchorElement>;
  reading?: boolean;
  surface?: PlaygroundSurface;
}

export function Header({ navigationLabel, navigation, actions, onHome, reading, surface }: HeaderProps) {
  return <header class={reading ? "toolbar toolbar--reading" : "toolbar"}>
    <div class="toolbar__left">
      <Brand onClick={onHome} surface={surface} />
      <nav class="toolbar__navigation" aria-label={navigationLabel}>{navigation}</nav>
    </div>
    <div class="toolbar__utilities">{actions}</div>
  </header>;
}
