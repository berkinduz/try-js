import type { PlaygroundSurface } from "../utils/playground";

interface PlaygroundGuideContent {
  usageHeading: string;
  introduction: string[];
  features: string[];
  questions: { question: string; answer: string; featuresLink?: string }[];
  examples: { slug: string; label: string }[];
}

export const playgroundGuides: Record<PlaygroundSurface, PlaygroundGuideContent> = {
  javascript: {
    usageHeading: "How to use the online JavaScript compiler",
    introduction: [
      "TryJS is a place to run JavaScript online and see exactly what your code does. Paste a function, add a console.log call and change one input at a time. The console sits next to the editor, so you can compare the results without opening your browser’s developer tools. It works in your browser and there’s no signup.",
      "If you’re learning JavaScript, start with a short example and predict the result before you run it. If you’re debugging, cut the original problem down to one function and the input that triggers it. You can import browser-compatible npm packages with a regular import statement, so it’s easy to check how a library handles a particular value.",
      "Use Share to copy a runnable link when you want someone else to try the same code. Choose Copy selection link to share just the part you’re discussing, or Copy embed code to put the editor and its console alongside an explanation on your own site.",
    ],
    features: [
      "Run code as you edit or trigger a run with Cmd or Ctrl + Enter.",
      "Expand objects and arrays in the console to inspect their values.",
      "Jump from supported syntax and runtime errors to the relevant source line.",
      "Import browser-compatible npm modules with standard JavaScript syntax.",
      "Format your script with Prettier and switch syntax themes in Settings.",
      "Keep a browser-local draft, save it by name or download it as JSON.",
      "Share the whole script, share a selection or copy an iframe embed.",
    ],
    questions: [
      {
        question: "How do I run JavaScript online?",
        answer: "Enter console.log(2 + 2) in the editor. With automatic execution enabled, pause briefly and look for 4 in the console. You can also run immediately with Cmd + Enter on macOS or Ctrl + Enter on Windows and Linux.",
      },
      {
        question: "Can I import npm packages?",
        answer: "Yes. TryJS resolves bare imports through esm.sh. Import the package by name with standard module syntax. It needs to support the browser and be reachable over the network, so libraries that depend on Node.js APIs may require a different environment.",
      },
      {
        question: "Why doesn’t my function show anything in the console?",
        answer: "A function declaration creates the function. To see a result, call it with a sample input and pass its return value to console.log. For an asynchronous function, await the result before logging it so you can inspect the resolved value.",
      },
      {
        question: "Is my JavaScript code saved?",
        answer: "TryJS keeps your draft in this browser when local storage is available. My playgrounds gives you a way to name and reopen work. Save a JSON backup if you want a separate copy that you can import on another device.",
        featuresLink: "Explore TryJS’s saving and sharing options.",
      },
      {
        question: "Can I preview HTML or test DOM events?",
        answer: "Use the Web playground to build a page and interact with it. It gives HTML, CSS and JavaScript their own tabs and displays the rendered document in a preview. The JavaScript workspace is geared toward running scripts and inspecting console output.",
      },
    ],
    examples: [
      { slug: "map-filter-reduce", label: "Map, filter and reduce an array" },
      { slug: "sort-array-of-objects", label: "Sort an array of objects" },
      { slug: "remove-duplicates-from-array", label: "Remove duplicates from an array" },
      { slug: "format-date", label: "Format a date" },
      { slug: "fetch-async-await", label: "Read a Fetch response with async and await" },
      { slug: "closures", label: "Make a counter with a closure" },
      { slug: "promise-all", label: "Run promises concurrently" },
    ],
  },
  typescript: {
    usageHeading: "How to check types in the TypeScript playground",
    introduction: [
      "TryJS lets you run TypeScript in the browser and see type errors while you edit. Paste a function with a typed parameter, call it with a sample value and check the console. Then change the input to see how the checker responds. You can start with a blank editor or open a runnable example, with no signup or local setup.",
      "Use the playground to practice narrowing a union, check the type inferred for a generic function or sketch a small API. Hover over a value to read its type and use editor completions to explore available properties. After you add a browser-compatible npm import, TryJS attempts to load its type declarations for the editor.",
      "When a type behaves differently from what you expected, save a short version of the example. Use Share to copy a link for a teammate or copy an iframe embed for a lesson. The recipient can edit the same snippet and check the output in their browser.",
    ],
    features: [
      "Compile TypeScript to JavaScript and run it next to an inspectable console.",
      "See type diagnostics alongside the code that triggered them.",
      "Use type-aware completions and hover information to explore an inferred type.",
      "Import browser-ready npm packages and load available declaration files.",
      "Follow supported error locations back to the relevant editor line.",
      "Format code with Prettier and keep a separate browser-local TypeScript draft.",
      "Copy a runnable TypeScript link or embed the snippet on another page.",
    ],
    questions: [
      {
        question: "How do I compile and run TypeScript online?",
        answer: "Write or paste TypeScript into the editor and pause for automatic execution, or press Cmd or Ctrl + Enter. TryJS turns the source into JavaScript in your browser. Use console.log to see the runtime value and check diagnostics for type feedback.",
      },
      {
        question: "Can TypeScript code run with a type error?",
        answer: "Yes, if the source can be transpiled and the resulting JavaScript can run. Checking types and running code are separate operations in TryJS. Try assigning a string to a number variable and compare the diagnostic with the value printed at runtime.",
      },
      {
        question: "Can I use npm packages and their types?",
        answer: "Use a normal import for a browser-compatible package. TryJS fetches the runtime module through esm.sh and looks for available declarations. If a package runs but the editor can’t find its types, check its name and whether the package publishes declarations.",
      },
      {
        question: "How can I see the type TypeScript inferred?",
        answer: "Hover over a variable or function in the editor. If you’re exploring a union, hover before and after an if statement to see how a check narrows the type. Add or remove an explicit annotation to compare it with inference.",
        featuresLink: "See how TryJS checks snippets and helps you trace errors.",
      },
      {
        question: "How do I share a TypeScript example or save it for later?",
        answer: "Use Share to copy a link that opens the example in TypeScript mode. To keep it just for yourself, give it a name in My playgrounds. Saves are local to this browser, and a JSON download gives you a portable backup.",
      },
    ],
    examples: [
      { slug: "generics", label: "Write a generic function" },
      { slug: "type-guards", label: "Narrow a type with a type guard" },
      { slug: "utility-types", label: "Build types with Pick, Omit and other utilities" },
      { slug: "discriminated-unions", label: "Model alternatives with a discriminated union" },
      { slug: "typescript-enums-vs-unions", label: "Compare enums and literal unions" },
      { slug: "typescript-satisfies", label: "Check a value with satisfies" },
      { slug: "typescript-mapped-types", label: "Transform an object type with mapped types" },
    ],
  },
  web: {
    usageHeading: "How to use the HTML, CSS and JavaScript online editor",
    introduction: [
      "TryJS gives you an HTML, CSS and JavaScript editor with a live preview. Add an element in the HTML tab, style it in the CSS tab and attach a listener in the JavaScript tab. Click around in the preview to see how your page behaves. Everything runs in the browser, and you can start without signing up.",
      "The three tabs make it easy to isolate a layout or interaction. Try resizing the preview while you adjust a grid, or open its console to trace an event and inspect the values it produces. When a small library helps, use a standard import for a browser-compatible npm package in the JavaScript tab.",
      "Use the workspace for a teaching demo, a quick prototype or a short example of a browser bug. The Share menu gives you a link with all three tabs included, or iframe embed code so readers can try your example directly in an article or documentation page.",
    ],
    features: [
      "Edit markup, styles and JavaScript together in separate tabs.",
      "See the rendered page and try its controls in a live browser preview.",
      "Resize the editor and preview split to check your layout at a narrower width.",
      "Read logs and JavaScript errors in the preview console.",
      "Use browser-compatible npm imports in the JavaScript tab.",
      "Format the active tab or save the three parts together as a named playground.",
      "Share or embed the whole example, including style and behavior.",
    ],
    questions: [
      {
        question: "How do I preview HTML and CSS online?",
        answer: "Put your markup in the HTML tab and its style rules in the CSS tab. Select Preview if you’re on a narrow screen. TryJS combines both tabs in the preview document so you can see how a change to the styles affects the page.",
      },
      {
        question: "Can JavaScript respond to clicks in the preview?",
        answer: "Yes. Add a button to the HTML, find it from the JavaScript tab with document.querySelector and attach a click listener. Click the button in the preview and use console.log inside the handler to see when it runs.",
      },
      {
        question: "Where do I see JavaScript errors and console output?",
        answer: "Open the console in the preview pane. Logs from your page appear there alongside errors. When a message includes a source location, select it to return to the line that produced it and narrow down what happened.",
        featuresLink: "Explore the console and source navigation tools.",
      },
      {
        question: "Can I load a library from npm?",
        answer: "Yes. Write a standard import in the JavaScript tab. TryJS resolves npm module names through esm.sh, so choose a package that can run in a browser. A small example with a pinned version makes it easier for someone else to reproduce your result.",
      },
      {
        question: "Does a share link include the HTML, CSS and JavaScript?",
        answer: "Copy link in the Share menu captures the three tabs together. A recipient can change the code and see their own preview. Copy embed code gives you an iframe for the same example, and a JSON download gives you a separate file to keep.",
      },
    ],
    examples: [
      { slug: "css-grid-layout", label: "Lay out cards with CSS Grid" },
      { slug: "css-flexbox-centering", label: "Center an element with Flexbox" },
      { slug: "css-container-queries", label: "Adapt a layout with container queries" },
      { slug: "debounce-search", label: "Debounce a search field" },
      { slug: "localstorage", label: "Save a value with localStorage" },
      { slug: "canvas-drawing", label: "Draw on a canvas" },
      { slug: "vue-reactivity", label: "Experiment with Vue reactivity" },
    ],
  },
  react: {
    usageHeading: "How to compile JSX in the React playground",
    introduction: [
      "TryJS runs React components and JSX in the browser, with a live preview beside the editor. Write your default-exported component in App.jsx and put its styles in App.css. The preview uses React 19, so you can click a button, type into a form and see how the component responds. There’s no signup or local project to configure.",
      "The workspace is useful for learning hooks, designing a small component or distilling a rendering bug into a repeatable example. Start with a counter or a form, then try changing the initial state or moving a piece of logic into a custom hook. You can import browser-compatible npm packages with regular import statements.",
      "If you want another person to reproduce the behavior, copy a link from the Share menu. The link includes your component and styles. For a tutorial, use Copy embed code to let readers experiment with the example on the same page as your explanation.",
    ],
    features: [
      "Compile JSX in the browser and render it with React 19.",
      "Try state, effects and event handlers in the interactive preview.",
      "Edit component styles in the separate App.css tab.",
      "Import browser-compatible npm libraries directly from App.jsx.",
      "Open the preview console to inspect logs and follow supported error locations.",
      "Format the active tab and keep a named copy in My playgrounds.",
      "Share a link or iframe embed that carries your component and styles.",
    ],
    questions: [
      {
        question: "How do I run React JSX online?",
        answer: "Open the React playground and give App.jsx a default export, such as a function that returns a heading. TryJS compiles the JSX in the browser and mounts the exported component in the preview. Add another component in the same tab and render it from the first one.",
      },
      {
        question: "Can I test React hooks and forms?",
        answer: "Yes. Import hooks such as useState, useEffect or useReducer from react. Set up a button or input, then interact with it in the preview. Log a state transition or add visible output to check how the component responds.",
        featuresLink: "Try the interactive React state demo.",
      },
      {
        question: "How do I add CSS to my React component?",
        answer: "Write your styles in App.css and reference the selectors with className in JSX. The playground applies that CSS to the preview. Open App.css to edit or format the stylesheet independently of the component code.",
      },
      {
        question: "Can I install React libraries from npm?",
        answer: "Add a standard import in App.jsx and TryJS will resolve the package through esm.sh. Use a package that supports browser modules and works with React 19. Libraries that need a server, custom build configuration or Node.js APIs require a project with that environment.",
      },
      {
        question: "Can I share a React playground with its CSS?",
        answer: "Yes. Copy link in the Share menu captures App.jsx and App.css together. The recipient can run and edit the example in their browser. If you want it to appear inside a post or a lesson, choose Copy embed code for an interactive iframe.",
      },
    ],
    examples: [
      { slug: "react-controlled-input", label: "Build a controlled input" },
      { slug: "react-useeffect-cleanup", label: "Clean up a React effect" },
      { slug: "react-usereducer", label: "Manage state with useReducer" },
      { slug: "react-custom-hook", label: "Extract a custom hook" },
      { slug: "react-form-actions", label: "Submit a form with a React Action" },
      { slug: "react-optimistic-ui", label: "Update an interface optimistically" },
    ],
  },
};
