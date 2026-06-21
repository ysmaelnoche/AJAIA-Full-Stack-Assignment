import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// POST /api/upload
// Accepts a file (FormData: file + ownerId) and creates a new document from it.
// Supported file types: .txt, .md
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const ownerId = formData.get('ownerId') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!ownerId) {
      return NextResponse.json({ error: 'ownerId is required' }, { status: 400 });
    }

    // Validate file type
    const fileName = file.name;
    const ext = fileName.split('.').pop()?.toLowerCase();

    if (!ext || !['txt', 'md', 'docx'].includes(ext)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Only .txt, .md, and .docx files are accepted.' },
        { status: 400 }
      );
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 2MB.' },
        { status: 400 }
      );
    }

    const title = fileName.replace(/\.(txt|md|docx)$/i, '') || 'Imported Document';

    // Convert content to Tiptap-compatible JSON
    let html: string;

    if (ext === 'docx') {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mammoth = await import('mammoth');
      const result = await mammoth.convertToHtml({ buffer });
      html = result.value;
    } else if (ext === 'md') {
      const text = await file.text();
      html = markdownToHtml(text);
    } else {
      const text = await file.text();
      // Plain text: wrap each line in a paragraph
      html = text
        .split('\n')
        .map((line) => `<p>${escapeHtml(line) || '<br>'}</p>`)
        .join('');
    }

    // Create document with HTML content — Tiptap will parse it
    // We store the HTML as a simple content structure that Tiptap can understand
    const content = htmlToTiptapJson(html);

    const { data, error } = await supabase
      .from('documents')
      .insert({ title, owner_id: ownerId, content })
      .select('*, owner:users!documents_owner_id_fkey(*)')
      .single();

    if (error) throw error;

    return NextResponse.json({ data }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to upload file';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ---- Helpers ----

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Basic markdown-to-HTML conversion.
 * Handles: headings, bold, italic, unordered lists, ordered lists, paragraphs.
 * This is intentionally minimal — not a full spec-compliant parser.
 */
function markdownToHtml(md: string): string {
  const lines = md.split('\n');
  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  for (const line of lines) {
    const trimmed = line.trim();

    // Close list if the current line is not a list item
    if (inUl && !trimmed.startsWith('- ') && !trimmed.startsWith('* ')) {
      htmlParts.push('</ul>');
      inUl = false;
    }
    if (inOl && !/^\d+\.\s/.test(trimmed)) {
      htmlParts.push('</ol>');
      inOl = false;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      htmlParts.push(`<h3>${inlineFormat(escapeHtml(trimmed.slice(4)))}</h3>`);
    } else if (trimmed.startsWith('## ')) {
      htmlParts.push(`<h2>${inlineFormat(escapeHtml(trimmed.slice(3)))}</h2>`);
    } else if (trimmed.startsWith('# ')) {
      htmlParts.push(`<h1>${inlineFormat(escapeHtml(trimmed.slice(2)))}</h1>`);
    }
    // Unordered list
    else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inUl) {
        htmlParts.push('<ul>');
        inUl = true;
      }
      htmlParts.push(`<li>${inlineFormat(escapeHtml(trimmed.slice(2)))}</li>`);
    }
    // Ordered list
    else if (/^\d+\.\s/.test(trimmed)) {
      if (!inOl) {
        htmlParts.push('<ol>');
        inOl = true;
      }
      htmlParts.push(`<li>${inlineFormat(escapeHtml(trimmed.replace(/^\d+\.\s/, '')))}</li>`);
    }
    // Empty line
    else if (trimmed === '') {
      htmlParts.push('<p><br></p>');
    }
    // Regular paragraph
    else {
      htmlParts.push(`<p>${inlineFormat(escapeHtml(trimmed))}</p>`);
    }
  }

  if (inUl) htmlParts.push('</ul>');
  if (inOl) htmlParts.push('</ol>');

  return htmlParts.join('');
}

/** Handle **bold** and *italic* inline formatting */
function inlineFormat(text: string): string {
  // Bold: **text**
  let result = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Italic: *text*
  result = result.replace(/\*(.+?)\*/g, '<em>$1</em>');
  return result;
}

/**
 * Convert an HTML string into a minimal Tiptap-compatible JSON document.
 * Instead of building a full parser, we store the HTML in a way Tiptap can parse
 * on the client side. We use a special "htmlImport" flag so the editor knows
 * to parse it.
 */
function htmlToTiptapJson(html: string): Record<string, unknown> {
  // We'll store raw HTML and let the frontend parse it via Tiptap's `content` option
  // which accepts HTML strings. We use a wrapper format.
  return {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: '__HTML_IMPORT__',
          },
        ],
      },
    ],
    _importHtml: html,
  };
}
