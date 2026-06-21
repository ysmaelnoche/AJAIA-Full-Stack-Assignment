'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { useEffect, useRef, useCallback } from 'react';
import Toolbar from './Toolbar';

interface EditorProps {
  content: Record<string, unknown> | null;
  importHtml?: string;
  onUpdate: (content: Record<string, unknown>) => void;
  readOnly?: boolean;
  onLoad?: (editor: any) => void;
}

export default function Editor({ content, importHtml, onUpdate, readOnly = false, onLoad }: EditorProps) {
  const hasInitialized = useRef(false);

  const handleUpdate = useCallback(
    ({ editor }: { editor: { getJSON: () => Record<string, unknown> } }) => {
      onUpdate(editor.getJSON());
    },
    [onUpdate]
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
    ],
    content: importHtml || content || { type: 'doc', content: [{ type: 'paragraph' }] },
    editable: !readOnly,
    onUpdate: handleUpdate,
    editorProps: {
      attributes: {
        class: 'editor-content',
      },
    },
  });

  // Call onLoad when editor is ready
  useEffect(() => {
    if (editor && onLoad) {
      onLoad(editor);
    }
  }, [editor, onLoad]);

  // Handle initial content loading (when content arrives from API after editor init)
  useEffect(() => {
    if (editor && !hasInitialized.current && content) {
      // If this is an HTML import, use the HTML content
      if (importHtml) {
        editor.commands.setContent(importHtml);
      } else {
        editor.commands.setContent(content);
      }
      hasInitialized.current = true;
    }
  }, [editor, content, importHtml]);

  // Update editable state
  useEffect(() => {
    if (editor) {
      editor.setEditable(!readOnly);
    }
  }, [editor, readOnly]);

  if (!editor) {
    return (
      <div className="editor-loading">
        <div className="loading-spinner" />
        <span>Loading editor...</span>
      </div>
    );
  }

  return (
    <div className="editor-wrapper">
      {!readOnly && <Toolbar editor={editor} />}
      <div className="editor-container">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
