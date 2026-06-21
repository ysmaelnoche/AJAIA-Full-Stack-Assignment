# Architecture Notes — Ajaia Docs

## Overview

Ajaia Docs is a lightweight collaborative document editor built as a single Next.js 16 application with Supabase PostgreSQL for persistence. It covers four core surfaces: document editing, persistence, file import, and document sharing.

## Architectural Decisions

### 1. Next.js App Router (monolith)

**Choice:** Single Next.js application using the App Router with API route handlers for the backend.

**Why:** For a take-home assignment with a 4–6 hour timebox, a monolith is the right call. Separate frontend and backend repos would add deployment complexity and CORS configuration without meaningful benefit at this scale. Next.js API routes give proper server-side request handling with the same deployment target.

### 2. Supabase PostgreSQL for persistence

**Choice:** Supabase (hosted PostgreSQL) with the `@supabase/supabase-js` client.

**Why:**
- Zero infrastructure to manage — free tier, instant setup
- Real SQL database (not a toy store), supporting relational joins for shares
- The Supabase JS client is lightweight and works in both server and client contexts
- Schema lives in a single SQL file (`supabase/schema.sql`) that reviewers can run in 30 seconds

**Tradeoff:** Requires a Supabase account. I judged this acceptable since (a) it's free, (b) it takes < 2 minutes to set up, and (c) the instructions say "do not require reviewers to pay for a dependency."

### 3. Tiptap v3 for rich text editing

**Choice:** Tiptap (ProseMirror-based) with StarterKit + Underline extension.

**Why:**
- Already included in the project scaffold — no additional dependency
- Outputs structured JSON that stores cleanly in a JSONB column
- Extensible if we want to add collaboration later (Tiptap has a collab extension)
- The StarterKit covers all required formatting: bold, italic, headings, lists. Underline is added via a separate extension.

**What I skipped:** Tables, images, embeds, code blocks with syntax highlighting. These are real features but not in the requirement list.

### 4. Mock auth via seeded users

**Choice:** Three pre-seeded users in the database, switchable via a dropdown in the UI. User selection persisted in `localStorage`.

**Why:** The assignment says "You may simulate users with seeded accounts, mocked auth, or a lightweight login flow if that keeps the scope reasonable." Building real auth (OAuth, email/password, sessions) would consume 1–2 hours of the timebox for zero additional product insight. Seeded users let me demonstrate the full sharing flow without that cost.

### 5. Auto-save with debounce

**Choice:** Content is auto-saved 1 second after the user stops typing, via a debounced `PUT` to the API.

**Why:** Auto-save is what users expect from a Google Docs-inspired product. The 1-second debounce prevents excessive API calls while ensuring data isn't lost. A visible save status indicator (Saved / Saving / Unsaved) gives the user confidence.

### 6. File import (not attachment)

**Choice:** Upload `.txt` / `.md` files and convert them into new editable documents, rather than attaching files to existing documents.

**Why:** "Import as document" is the higher-value product flow — it creates a new editable document from the uploaded file, demonstrating the full pipeline (upload → parse → persist → edit). Attachment would be simpler but less interesting.

**Markdown parsing:** Intentionally basic (headings, bold, italic, lists). A production app would use a proper parser like `remark` or `marked`, but the simple regex-based approach handles the common cases and avoids adding dependencies.

## Data Model

```
users
  id (UUID, PK)
  name, email, avatar_color
  created_at

documents
  id (UUID, PK)
  title, content (JSONB)
  owner_id → users.id
  created_at, updated_at (auto-trigger)

document_shares
  id (UUID, PK)
  document_id → documents.id
  user_id → users.id
  permission ('view' | 'edit')
  created_at
  UNIQUE(document_id, user_id)
```

## API Design

All API routes follow consistent patterns:
- `GET` for reads, `POST` for creates, `PUT` for updates, `DELETE` for deletes
- JSON responses with `{ data: T }` on success, `{ error: string }` on failure
- Input validation with descriptive error messages
- Proper HTTP status codes (201 for created, 400 for validation errors, 404 for not found)

## What I'd Build Next (with another 2–4 hours)

1. **Real-time collaboration** — Tiptap has a Yjs-based collab extension; with Supabase Realtime or a separate WebSocket server, this would give live cursors and concurrent editing.
2. **Version history** — Store snapshots on save; add a timeline UI to browse and restore previous versions.
3. **DOCX import** — Use `mammoth.js` to parse `.docx` files into HTML for import.
4. **Export** — PDF and Markdown export from the editor content.
5. **Real authentication** — Supabase Auth with magic links or OAuth, replacing the mock user switcher.
