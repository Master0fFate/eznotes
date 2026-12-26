# EzNotes

Write Markdown, search your library and return to earlier drafts in a browser. Notes live on the device. You can start writing without an account or a connection to an AI service.

![EzNotes showing a weekend plan side by side with its Markdown preview](docs/workspace.png)

## Start locally

Use Node.js 24 and pnpm 11.25.0 on Windows, macOS or Linux.

```sh
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The server binds to the local machine. Use a current browser with IndexedDB enabled.

**Keeping an existing library?** Open the same URL in the same browser profile. A different scheme, hostname or port has a separate library, even when both URLs reach the same server. For example, `localhost` and `127.0.0.1` have separate storage. Export a JSON backup before changing devices, origins or profiles, and before clearing site data.

## Write and find notes

- Use **New note** for a blank page. On first launch, the welcome tour can also create a Markdown example.
- Pin a note, add a `#tag` in the text, or search titles and bodies. Search indexes notes in a background worker when you open the search dialog. A local fallback handles browsers that block workers.
- Switch between Edit and Preview, or use Split on wide screens. Check a task in the preview to change the Markdown. The preview loads code highlighting and math support as needed.
- Use **Back to notes** on smaller screens. The **…** menu offers Rename and Duplicate. The bin button moves a note to Trash. Deleted notes stay in Trash until you restore or permanently delete them.
- Use Settings to switch between light and dark themes and choose an accent color.

| Action | Windows and Linux | macOS |
| --- | --- | --- |
| Search notes and commands | Ctrl + K | ⌘ + K |
| Create a timestamped note | Ctrl + Alt + N | ⌘ + Option + N |
| Save now | Ctrl + S | ⌘ + S |
| Bold, italic or underline | Ctrl + B, I or U | ⌘ + B, I or U |
| Close a dialog | Esc | Esc |

The shorter Ctrl + N or ⌘ + N shortcut also works in browsers that pass it to the page. You can always type `quick note` in search.

## Saving and backups

EzNotes saves each note independently after a 400 ms pause and requests a save when you leave a field or switch notes. Wait for the save time in the footer to update before closing the page. To review an earlier draft, open **Search** and type `history` with a note selected. **Version history** keeps up to 50 previous text snapshots per note. Restoring one saves the text it replaces.

The library uses IndexedDB. Browser storage can be cleared or evicted, and private browsing sessions may discard it. EzNotes does not sync between devices.

| Export | Contents |
| --- | --- |
| Export as Markdown in the editor | The current note as a single `.md` file |
| Markdown ZIP in Export / Import | One file per note outside Trash, with unique filenames for duplicate titles |
| JSON Backup in Export / Import | Notes, trash, notebooks, version history and database settings. Provider credentials and chat history are excluded. |

Restore a JSON backup from **Export / Import → Restore JSON**. EzNotes validates the file before writing. Records with matching IDs are replaced in one transaction. Other records stay in place. Keep backups private because they contain readable note text.

## Optional assistant

In **Settings**, choose the provider to configure, enter any required credentials and use **Test Connection**. Choose the model under **Preferred Model**. In **AI Assistant**, select that provider to use it for chat and rewriting. Supported connections include OpenAI, Anthropic, Gemini, Groq, Mistral, OpenRouter, Ollama and OpenAI-compatible endpoints.

- Provider requests start when you test the connection, open the model picker, send a message or request a rewrite. Credentials are stored unencrypted in the browser’s local storage. Use a private device and trusted endpoints.
- Chat includes earlier turns in the current conversation. Choose a note from the `@` menu or select its name next to **Context** to include it. Context starts off. Attach text, Markdown or CSV for minutes, or a PNG, JPEG or WebP for a vision-capable model.
- **Ask AI** sends the selected text for rewriting, or the whole note if nothing is selected. Review the proposed change before applying it.
- Changing the provider, URL or key starts a fresh conversation. The assistant does not need access to the rest of the library.

## Build and test

```sh
pnpm lint
pnpm typecheck
pnpm build
pnpm exec playwright install --with-deps chromium firefox webkit
pnpm test
```

`pnpm build` creates both distributions. The Playwright suite starts the production server automatically. Tests cover upgrades from older libraries, draft saves, search, backups, keyboard controls, responsive layouts and simulated provider responses. They require no API keys.

| Distribution | Command | How to run |
| --- | --- | --- |
| Local Next.js server | `pnpm build:server` | `pnpm start` starts the app and its built-in provider routes on port 3000. |
| Static site | `pnpm build:static` | Serve `out/` at the root of an HTTP or HTTPS origin. Opening files with `file://` is unsupported. |

The server forwards requests for built-in provider URLs. Custom endpoints and all requests from the static site go directly from the browser to the configured provider, which must allow the site’s origin through CORS. Use HTTPS for remote endpoints. Plain HTTP is limited to loopback addresses. The server is intended for local use.

To test a running static build, set `EZNOTES_BASE_URL` to its origin before running `pnpm test`. Run `pnpm build:server` again before using `pnpm start` after a standalone static build.
