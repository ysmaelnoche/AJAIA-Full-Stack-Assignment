# AI Workflow Notes — Ajaia Docs

## Tools Used

- **Gemini / Claude (via Antigravity IDE agent):** Primary AI coding assistant for scaffolding components, API routes, and CSS. Used for code generation, architectural planning, and documentation.

## Where AI Materially Sped Up Work

1. **Boilerplate generation:** API route handlers with consistent error handling patterns, TypeScript types, and Supabase query construction were generated rapidly. Writing 6 API route files with full CRUD, validation, and error handling by hand would have taken 60–90 minutes; AI generated working first drafts in minutes.

2. **CSS design system:** The comprehensive `globals.css` with component styles, animations, responsive breakpoints, and Tiptap editor styling was generated as a cohesive system rather than being built incrementally. This saved significant time on visual polish.

3. **Component architecture:** AI suggested the component decomposition (Editor, Toolbar, DocumentList, ShareDialog, UploadDialog, UserSwitcher) and generated consistent prop interfaces across them.

4. **Markdown-to-HTML conversion:** The basic markdown parser in the upload API route was generated quickly. A production app would use a proper parser, but the regex-based approach handles common patterns for the demo.

5. **Documentation:** README, architecture notes, and this file were drafted by AI and reviewed for accuracy.

## What I Changed or Rejected

1. **SQLite → Supabase:** Initially planned SQLite with better-sqlite3, but switched to Supabase PostgreSQL for easier reviewer setup (no native module compilation issues on Windows) and to demonstrate working with a real hosted database.

2. **Client-side Supabase calls → API routes:** AI initially suggested using the Supabase client directly in React components. I chose API routes instead to demonstrate backend design skills and maintain a cleaner separation of concerns.

3. **Over-engineered auth:** Early AI suggestions included JWT tokens and middleware-based auth. Rejected in favor of seeded mock users to protect the time budget — real auth would have consumed 1–2 hours for zero additional product insight in a take-home.

4. **Complex markdown parser:** AI generated a full markdown parser with support for tables, links, images, and code blocks. Simplified to just headings, bold, italic, and lists — the minimum needed to demonstrate the import flow.

5. **Tailwind-only styling:** AI defaulted to Tailwind utility classes everywhere. I used a hybrid approach — Tailwind for layout utilities in the root layout, vanilla CSS with custom properties for the design system. This gives better maintainability and demonstrates CSS architecture skills.

## How I Verified Correctness

1. **Manual testing:** After each major feature (CRUD, editor, sharing, upload), tested the full user flow in the browser across all three mock users.

2. **API testing:** Verified each API route returns correct status codes and error messages for valid and invalid inputs.

3. **Cross-user sharing flow:** Created a document as Alice, shared with Bob (edit permission), switched to Bob to verify access, then switched to Carol to verify no access.

4. **File import:** Tested with sample `.txt` and `.md` files to verify content conversion and document creation.

5. **Persistence:** Verified documents survive page refresh, browser close/reopen, and user switching.

6. **Automated tests:** Wrote integration tests for the documents API to verify CRUD operations, validation, and error handling.
