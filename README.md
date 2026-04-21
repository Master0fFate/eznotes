# EzNotes

EzNotes is a personal knowledge base SPA built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, Dexie, and Zustand. It runs fully client-side and supports optional multi-provider AI through a unified abstraction.

## Features

- Three-pane shell: Sidebar, Editor, AI Assistant panel.
- Markdown-first note editing with Edit / Preview / Split modes.
- Dexie IndexedDB persistence for notes, settings, and version snapshots.
- Command palette (Ctrl/Cmd+K) with full-text search powered by MiniSearch.
- **Quick Note Creation** — Press `Ctrl+N` to instantly create a timestamped note.
- **Trash & Recovery** — View, restore, or permanently delete trashed notes from the sidebar.
- **Export & Import** — Export notes as JSON backup or ZIP (Markdown files). Import from JSON backups.
- **Version History** — Automatic versioning with smart pruning (keeps last 50 versions per note).
- **Guided Onboarding** — Interactive first-note creation with Markdown examples.
- **Performance Optimizations** — Debounced saves (500ms) and search index rebuilds (1s).
- Multi-provider AI architecture:
  - OpenAI
  - Anthropic Claude
  - Google Gemini
  - Mistral
  - Groq
  - Ollama (local)
  - OpenAI-compatible custom endpoints
- Provider settings cards with API key, base URL, model selection, and test action.
- Graceful AI fallback message when providers are not configured.

## Tech Stack

- Next.js 14 App Router
- TypeScript
- Tailwind CSS
- Framer Motion
- Dexie.js + dexie-react-hooks
- Zustand
- React Markdown + GFM + KaTeX

## Quick Start

1. Install dependencies:

```bash
pnpm install
```

2. Start development server:

```bash
pnpm dev
```

3. Open http://localhost:3000

## Build

```bash
pnpm build
pnpm start
```

The app is configured for static export with output export in Next config.

## Environment Variables (Optional)

Client-side mode works without environment variables.

When deploying with server-side proxy, you can provide keys in runtime environment and map them in API route logic:

- OPENAI_API_KEY
- ANTHROPIC_API_KEY
- GEMINI_API_KEY
- MISTRAL_API_KEY
- GROQ_API_KEY

## AI Architecture Notes

- Provider metadata lives in lib/ai/provider-registry.ts.
- Adapter contract is defined in lib/ai/provider-adapter.ts and lib/ai/types.ts.
- useAI reads active provider/model from Zustand and streams normalized chunks.
- app/api/ai/chat/route.ts provides a proxy entrypoint when using server-hosted keys.

## Data Model

Dexie tables in lib/db/schema.ts:

- notebooks
- notes
- versions
- settings

Notes are queried reactively via useLiveQuery, and full-text index updates are handled in lib/db/search.ts.

## Accessibility and Motion

- Focus-visible ring styling for interactive controls.
- AI panel uses complementary landmark role.
- Command palette and settings use modal/dialog behavior.
- Motion is implemented via Framer Motion and respects reduced-motion in global CSS.

## Current Scope

This implementation includes complete project structure and runnable core behavior with the following retention-focused features:

- **Instant Capture** — Quick note creation via `Ctrl+N` or command palette
- **Data Safety** — Trash view with restore/delete, version history with auto-pruning
- **Data Portability** — Full export/import support (JSON and ZIP formats)
- **Performance** — Debounced saves and search indexing for smooth typing experience
- **User Onboarding** — Guided first-note creation with Markdown examples

Some advanced features are scaffolded in lightweight form (for example, full block editor parity with Tiptap/Milkdown and provider-specific streaming nuances).
