# Tagger — VS Code Line Tagging Extension

Tagger helps you pin short, persistent tags to lines in your workspace files, with colored priorities and quick navigation.

## Features

- Add a tag to the current line with a title and a priority (green/blue/yellow/red).
- Visual, whole-line decorations for priorities so tagged lines stand out.
- Quick list of all tags and jump-to-tag navigation.
- Tags are stored in VS Code `globalState` so they persist between sessions.

## Commands & Keybindings

- `Tagger: Set Tag on Current Line` — command id: `tagger.setTag`
   - Default keybinding: `Ctrl+Shift+,` (Windows)
- `Tagger: Show All Tags` — command id: `tagger.showTags`
   - Default keybinding: `Ctrl+Shift+.` (Windows)

These commands are contributed in `package.json` and trigger input/quick-pick flows to create or navigate tags.

## How it works (short)

- A tag stores: title, file path, line number, the line text, and a priority (emoji-enhanced).
- Decorations are applied per-priority to the whole line using VS Code decoration types.
- When a file is opened or changed, the extension reapplies decorations for any tags in that file.

## Running the extention

For local install during development:

1. Build the extension: `npm install` then `npm run compile`.
2. Press `F5` in VS Code to launch an Extension Development Host with the extension loaded.

## Development (for contributors)

This project already includes convenient npm scripts in `package.json`:

- `npm run compile` — compile TypeScript (tsc -p ./)
- `npm run watch` — continuous compile
- `npm test` — runs the extension tests (pretest compiles and lints)
- `npm run lint` — run ESLint on `src`

Typical setup:

```powershell
npm install
npm run compile
code .
# Press F5 to run in the Extension Development Host
```

## Tests

Tests (if present) use the VS Code test helper referenced in devDependencies. Run:

```powershell
npm test
```

## Contributing

Contributions are welcome. A simple workflow:

1. Fork the repo and create a feature branch.
2. Add or update tests for new behavior where applicable.
3. Run `npm run lint` and `npm test` locally.
4. Open a pull request describing the change.