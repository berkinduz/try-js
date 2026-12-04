import {
  DEFAULT_REACT_CODE, DEFAULT_REACT_CSS, DEFAULT_WEB_HTML, DEFAULT_WEB_CSS, DEFAULT_WEB_JS,
} from "../../utils/constants";
import type { PlaygroundSurface } from "../../utils/playground";

export interface EditorStarter {
  name: string;
  description: string;
  code: string;
  css?: string;
  script?: string;
  select?: string;
}

export const editorStarters: Record<PlaygroundSurface, readonly EditorStarter[]> = {
  javascript: [
    { name: "Multiply a number", description: "Change a value and see the result.", code: "const number = 2;\nconsole.log(number * 3);", select: "2" },
    { name: "Map an array", description: "Transform items with map().", code: "const numbers = [1, 2, 3];\nconsole.log(numbers.map((number) => number * 2));" },
    { name: "Inspect an object", description: "Explore the keys of a value.", code: 'const profile = { name: "Ada", visits: 3 };\nconsole.log(Object.keys(profile));' },
  ],
  typescript: [
    { name: "Multiply a typed number", description: "Try a number annotation.", code: "const number: number = 2;\nconsole.log(number * 3);", select: "2" },
    { name: "Describe a user", description: "Define the shape of an object.", code: 'interface User { name: string; active: boolean }\n\nconst user: User = { name: "Ada", active: true };\nconsole.log(user);' },
    { name: "Write a generic", description: "Preserve a value’s type.", code: 'function first<T>(items: T[]): T | undefined {\n  return items[0];\n}\n\nconsole.log(first(["alpha", "beta"]));' },
  ],
  web: [
    { name: "Hello, Web", description: "Start with HTML, CSS and a button.", code: DEFAULT_WEB_HTML, css: DEFAULT_WEB_CSS, script: DEFAULT_WEB_JS },
    { name: "Profile card", description: "Style a small HTML section.", code: '<article class="profile">\n  <h1>Ada Lovelace</h1>\n  <p>Mathematician and programmer</p>\n</article>', css: ".profile { max-width: 24rem; margin: 2rem auto; padding: 1rem; border: 1px solid GrayText; border-radius: .5rem; }" },
    { name: "Click counter", description: "Update the page with an event.", code: '<button id="count">Count: 0</button>', script: 'let count = 0;\nconst button = document.querySelector("#count");\nbutton.addEventListener("click", () => {\n  button.textContent = "Count: " + ++count;\n});' },
  ],
  react: [
    { name: "Counter component", description: "Update state with a button.", code: DEFAULT_REACT_CODE, css: DEFAULT_REACT_CSS },
    { name: "Greeting component", description: "Render JSX with a prop.", code: 'function Greeting({ name }) {\n  return <h1>Hello, {name}</h1>;\n}\n\nexport default function App() {\n  return <Greeting name="Ada" />;\n}' },
    { name: "Render a list", description: "Turn an array into JSX elements.", code: 'const fruits = ["Apple", "Pear", "Peach"];\n\nexport default function App() {\n  return <ul>{fruits.map((fruit) => <li key={fruit}>{fruit}</li>)}</ul>;\n}' },
  ],
};
