<h1 align="center">
  <img src="public/favicon.svg" alt="" width="44" height="44"><br>
  TryJS
</h1>

<p align="center">
  Run JavaScript, TypeScript, HTML/CSS and React in your browser.<br>
  Free and open source. No signup.
</p>

<p align="center">
  <strong><a href="https://tryjs.app/">Open TryJS</a></strong> ·
  <a href="https://tryjs.app/snippets">Examples</a> ·
  <a href="https://tryjs.app/features">Features</a>
</p>

<p align="center">
  <a href="https://tryjs.app/"><picture>
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="docs/images/hero-demo-dark.gif">
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
    <img src="docs/images/hero-light.webp" alt="JavaScript in TryJS with an object, number and string in the console" width="960">
  </picture></a>
</p>

## Why TryJS

- **See results as you edit.** Code runs automatically and updates the console or preview.
- **Import npm packages by name.** Use standard imports for browser-compatible packages.
- **Share a working example.** Send one link or embed an editable playground.

## Four playgrounds

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
        <img src="docs/images/hero-light.webp" alt="JavaScript editor and console with colored values" width="480">
      </picture><br>
      <strong><a href="https://tryjs.app/">JavaScript</a></strong><br>
      Run a snippet and inspect the result in the console.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/typescript-dark.webp">
        <img src="docs/images/typescript-light.webp" alt="TypeScript editor showing a type error and a hover tooltip" width="480">
      </picture><br>
      <strong><a href="https://tryjs.app/typescript">TypeScript</a></strong><br>
      Run TypeScript with live type checks, completions and hover hints.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/web-dark.webp">
        <img src="docs/images/web-light.webp" alt="Web playground with HTML, CSS and JavaScript tabs beside a live preview" width="480">
      </picture><br>
      <strong><a href="https://tryjs.app/web">Web</a></strong><br>
      Edit HTML, CSS and JavaScript in separate tabs and see the page update.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/react-dark.webp">
        <img src="docs/images/react-light.webp" alt="React component code beside its rendered preview" width="480">
      </picture><br>
      <strong><a href="https://tryjs.app/react">React</a></strong><br>
      Try JSX, hooks and CSS with an interactive React 19 preview.
    </td>
  </tr>
</table>

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <ul>
        <li>Expandable console values and clickable JS/TS error locations</li>
        <li>Live TypeScript checks, completions and hover hints</li>
        <li>Browser-compatible npm imports, including pinned versions</li>
        <li>Prettier formatting for the active tab (<kbd>⇧⌥F</kbd> on Mac)</li>
        <li>Playground links, selection links, iframe embeds and PNG export</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <ul>
        <li>My playgrounds with local saves and JSON import and export</li>
        <li>Light and dark themes, syntax themes and editor settings</li>
        <li>Optional Vim keybindings</li>
        <li><a href="https://tryjs.app/snippets">62 runnable examples</a> with search and filters</li>
      </ul>
    </td>
  </tr>
</table>

<p align="center">
  <a href="https://tryjs.app/snippets"><picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/examples-dark.webp">
    <img src="docs/images/examples-light.webp" alt="Examples modal with search and filters for runnable snippets" width="680">
  </picture></a>
</p>

## Share and embed

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/share-dark.webp">
  <img src="docs/images/share-light.webp" alt="Share menu with link, embed and image export actions" width="680">
</picture>

Use **Share** to copy a snapshot of your playground. Select code to copy a link with just that selection in the active tab. **Copy embed code** gives you an iframe with the editor and its output.

```html
<iframe
  src="https://tryjs.app/embed#v=2&amp;code=MYewdgziA2CmB00QHMAUAmABAakwZgEoBuIA&amp;lang=js"
  width="100%" height="400" title="TryJS code playground" loading="lazy"
  sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox">
</iframe>
```

## Privacy

Your code runs in a browser sandbox, and this browser stores your drafts and saved playgrounds. TryJS loads npm modules and React from esm.sh, and fetches package metadata and available type declarations from jsDelivr. TryJS sends usage events to Umami and Vercel Analytics. Your code can make its own network requests, and share links contain the code they open.

## Keyboard shortcuts

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Run | ⌘ Enter | Ctrl + Enter |
| Format | ⇧⌥F | Shift + Alt + F |
| Copy code | ⌘⇧C | Ctrl + Shift + C |
| Save | ⌘ S | Ctrl + S |
| Clear console | ⌘ L | Ctrl + L |

## Run locally

Use Node.js 24 to start the dev server.

```bash
npm ci
npm run dev
```

Run `npm run check` in a separate terminal.

## Tech stack

TypeScript · Preact and Signals · CodeMirror 6 · Sucrase · Prettier · Vite

## Project structure

```text
src/components/  Editors, consoles, previews and page UI
src/sandbox/     Browser execution and TypeScript tooling
src/state/       Drafts, saved playgrounds and settings
src/data/        Examples and page content
scripts/         Build and documentation tools
tests/           Unit and browser tests
```

## Contributing

Include the expected result and browser details when you open a bug report. For a code change, run `npm run check` before opening a pull request.

[Open an issue](https://github.com/berkinduz/try-js/issues)

## Support

[Buy Me a Coffee](https://buymeacoffee.com/berkinduz)

## License

[MIT](LICENSE)
