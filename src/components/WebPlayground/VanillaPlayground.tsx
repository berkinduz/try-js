import { WebEditor } from "../WebEditor/WebEditor";
import { WebPreview, webConsoleOutput } from "../WebPreview/WebPreview";
import { WebPlaygroundPage } from "./WebPlaygroundPage";

function clearOutput() { webConsoleOutput.value = []; }

export function VanillaPlayground() {
  return <WebPlaygroundPage surface="web" editor={<WebEditor />} preview={<WebPreview />} clearOutput={clearOutput} />;
}
