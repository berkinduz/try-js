import { ShareMenu } from "../Playgrounds/ShareMenu";
import { CopyCodeButton } from "./EditorControls";
import { FormatButton } from "./FormatButton";
import "./EditorActionGroup.css";

export function EditorActionGroup({ showShare = true }: { showShare?: boolean }) {
  return <div class="editor-action-group" role="group" aria-label="Editor actions">
    <CopyCodeButton />
    <FormatButton />
    {showShare && <ShareMenu />}
  </div>;
}
