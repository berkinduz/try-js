import { ReactEditor } from "../ReactEditor/ReactEditor";
import { ReactPreview, reactConsoleOutput } from "../ReactPreview/ReactPreview";
import { WebPlaygroundPage } from "./WebPlaygroundPage";

function clearOutput() { reactConsoleOutput.value = []; }

export function ReactPlayground() {
  return <WebPlaygroundPage surface="react" editor={<ReactEditor />} preview={<ReactPreview />} clearOutput={clearOutput} />;
}
