# Ajaia Docs — Collaborative Document Editor

A lightweight collaborative document editor built with Next.js, Tiptap, and Supabase. Create, edit, and share rich-text documents with a clean, modern interface.

## Features

- **Rich text editing** — Bold, italic, underline, headings (H1–H3), bullet/numbered lists, undo/redo, clear formatting
- **Document management** — Create, rename, save (auto-save with 1s debounce), and delete documents
- **File import** — Upload `.txt` or `.md` files and convert them into editable documents (max 2MB)
- **Document sharing** — Share documents with other users as "Can edit" or "Can view"; visible ownership badges
- **Mock auth** — Three seeded users (Alice, Bob, Carol) with a user switcher to test sharing flows
- **Persistence** — All data stored in Supabase PostgreSQL; survives refresh

## Tech Stack

| Layer        | Technology                     |
|-------------|-------------------------------|
| Frontend    | Next.js 16, React 19, TypeScript |
| Editor      | Tiptap v3 (ProseMirror)       |
| Styling     | Tailwind CSS v4 + vanilla CSS  |
| Icons       | Lucide React                  |
| Database    | Supabase (PostgreSQL)         |
| Validation  | Zod (available), manual validation on all API routes |

## Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)

## Setup

### 1. Clone and install

```bash
cd ajaia-docs
npm install
```

### 2. Configure Supabase

Copy the env example and fill in your credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Set up the database

Open the [Supabase SQL Editor](https://supabase.com/dashboard/project/_/sql) and run the contents of [`supabase/schema.sql`](supabase/schema.sql). This creates the tables and seeds three mock users.

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Test the app

- You'll be logged in as **Alice** by default
- Create a document, edit with rich text, and see it auto-save
- Switch users via the dropdown in the top right to test sharing
- Import a `.txt` or `.md` file via the "Import File" button
- Share a document with another user and switch to that user to see it

## File Upload

Supported file types:
- `.txt` — Plain text, each line becomes a paragraph
- `.md` — Markdown with basic conversion (headings, bold, italic, lists)

Maximum file size: **2MB**

## Project Structure

```
ajaia-docs/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── documents/        # CRUD for documents
│   │   │   ├── shares/           # Share management
│   │   │   ├── upload/           # File import
│   │   │   └── users/            # User listing
│   │   ├── documents/[id]/       # Editor page
│   │   ├── globals.css           # Full design system
│   │   ├── layout.tsx            # Root layout
│   │   └── page.tsx              # Dashboard
│   ├── components/
│   │   ├── DocumentList.tsx      # Document cards grid
│   │   ├── Editor.tsx            # Tiptap editor wrapper
│   │   ├── ShareDialog.tsx       # Share management modal
│   │   ├── Toolbar.tsx           # Formatting toolbar
│   │   ├── UploadDialog.tsx      # File import modal
│   │   └── UserSwitcher.tsx      # Mock auth switcher
│   └── lib/
│       ├── supabase.ts           # Supabase client
│       └── types.ts              # Shared TypeScript types
├── supabase/
│   └── schema.sql                # Database schema + seeds
├── __tests__/                    # Automated tests
├── ARCHITECTURE.md               # Architecture notes
├── AI_WORKFLOW.md                # AI workflow notes
└── README.md                     # This file
```

## Seeded Users for Testing

| Name            | Email              | Role     |
|----------------|-------------------|----------|
| Alice Johnson  | alice@ajaia.com    | Default  |
| Bob Smith      | bob@ajaia.com      | —        |
| Carol Williams | carol@ajaia.com    | —        |

## Scope Decisions

**Built (core surfaces):**
1. ✅ Document CRUD with rich text editing
2. ✅ PostgreSQL persistence via Supabase
3. ✅ File import (.txt, .md)
4. ✅ Sharing with ownership and permission badges

**Intentionally cut (stretch, out of scope for timebox):**
- Real-time collaboration / WebSocket sync
- Version history / undo beyond session
- Comments / suggestion mode
- PDF / DOCX export
- Real authentication (OAuth, email/password)
- Role-based access control beyond view/edit
