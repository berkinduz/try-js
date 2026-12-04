export const DEFAULT_JS_CODE = "";

export const DEFAULT_TS_CODE = "";

export const DEFAULT_WEB_HTML = `<main>
  <h1>Hello, Web</h1>
  <p>Edit the HTML, CSS, and JavaScript tabs to see your changes.</p>
  <button type="button" id="greet">Say hello</button>
</main>`;

export const DEFAULT_WEB_CSS = `body {
  margin: 0;
  font: 16px/1.5 system-ui, sans-serif;
}

main {
  width: min(100% - 3rem, 30rem);
  margin: 3rem auto;
}

h1 {
  margin: 0;
  font-size: 1.75rem;
}

p {
  margin: 0.5rem 0 1rem;
}

#greet {
  padding: 0.5rem 0.75rem;
  font: inherit;
  cursor: pointer;
}`;

export const DEFAULT_WEB_JS = `const button = document.querySelector("#greet");

button?.addEventListener("click", () => {
  button.textContent = "Hello!";
});

console.log("Preview ready.");`;

export const DEFAULT_REACT_CODE = `import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div className="container">
      <h1>React Playground</h1>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}

export default Counter;
`;

export const DEFAULT_REACT_CSS = `.container {
  font-family: system-ui, sans-serif;
  padding: 2rem;
}

button {
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: 1px solid ButtonBorder;
  color: ButtonText;
  background: ButtonFace;
  cursor: pointer;
}

button:hover {
  background: color-mix(in srgb, ButtonFace 90%, ButtonText);
}
`;

export const AUTO_RUN_DELAY = 500;
export const EXECUTION_TIMEOUT = 5000;
export const MODULE_EXECUTION_TIMEOUT = 15000;
export const MIN_PANE_SIZE = 200;
export const DEFAULT_SPLIT_RATIO = 0.55;
export const MOBILE_BREAKPOINT = 768;
