import { reloadEditor } from "../../utils/reload-editor";

export function PlaygroundLoadFailure() {
  return <section class="startup__error" role="alert">
    <h2>The editor could not load</h2>
    <p>Check your connection and reload the page to try again.</p>
    <button type="button" onClick={(event) => void reloadEditor(event.currentTarget)}>
      Reload editor
    </button>
  </section>;
}
