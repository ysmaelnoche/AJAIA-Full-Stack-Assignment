'use client';

import { useEditor, EditorContent, AnyExtension } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { useEffect, useRef, useCallback, useState } from 'react';
import Toolbar from './Toolbar';
import type { User } from '@/lib/types';

interface EditorProps {
  content: Record<string, unknown> | null;
  importHtml?: string;
  onUpdate: (content: Record<string, unknown>) => void;
  readOnly?: boolean;
  onLoad?: (editor: any) => void;
  documentId?: string;
  currentUser?: User | null;
  onActiveUsersChange?: (users: any[]) => void;
}

export default function Editor(props: EditorProps) {
  const { documentId, currentUser } = props;
  const [ydoc, setYdoc] = useState<Y.Doc | null>(null);
  const [provider, setProvider] = useState<WebsocketProvider | null>(null);

  useEffect(() => {
    if (!documentId) return;
    
    const doc = new Y.Doc();
    // Using port 1234 as defined in our ws-server.js
    const wsProvider = new WebsocketProvider('ws://localhost:1234', documentId, doc);

    setYdoc(doc);
    setProvider(wsProvider);

    return () => {
      wsProvider.destroy();
      doc.destroy();
    };
  }, [documentId]);

  if (!documentId || !currentUser) {
    // Fallback to offline editor if no collab props provided
    return <EditorInner {...props} ydoc={null} provider={null} currentUser={null} />;
  }

  if (!ydoc || !provider) {
    return (
      <div className="editor-loading">
        <div className="loading-spinner" />
        <span>Connecting to real-time server...</span>
      </div>
    );
  }

  return <EditorInner {...props} ydoc={ydoc} provider={provider} currentUser={currentUser} />;
}

interface EditorInnerProps extends EditorProps {
  ydoc: Y.Doc | null;
  provider: WebsocketProvider | null;
  currentUser: User | null;
}

function EditorInner({ content, importHtml, onUpdate, readOnly = false, onLoad, ydoc, provider, currentUser, onActiveUsersChange }: EditorInnerProps) {
  const hasInitialized = useRef(false);
  const providerRef = useRef(provider);
  providerRef.current = provider;

  const handleUpdate = useCallback(
    ({ editor }: { editor: { getJSON: () => Record<string, unknown> } }) => {
      onUpdate(editor.getJSON());
    },
    [onUpdate]
  );

  const extensions: AnyExtension[] = [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
      // @ts-ignore - StarterKit options include history but TS sometimes complains
      history: ydoc ? false : undefined, // Disable Tiptap history if using Yjs
    }),
    Underline,
  ];

  if (ydoc && provider && currentUser) {
    extensions.push(
      Collaboration.configure({
        document: ydoc,
      }),
      CollaborationCursor.configure({
        provider: provider,
        user: {
          name: currentUser.name,
          color: currentUser.avatar_color,
        },
      })
    );
  }

  const editor = useEditor({
    extensions,
    content: !ydoc ? (importHtml || content || { type: 'doc', content: [{ type: 'paragraph' }] }) : undefined,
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

  // Handle initial content loading
  useEffect(() => {
    if (editor && !hasInitialized.current && (content || importHtml)) {
      if (ydoc && provider) {
        // For Yjs, we wait until synced. If the document is completely empty (new room),
        // we populate it with our database content.
        const handleSync = (isSynced: boolean) => {
          if (isSynced && editor.isEmpty) {
             if (importHtml) editor.commands.setContent(importHtml);
             else if (content) editor.commands.setContent(content);
          }
        };
        
        if (provider.synced) {
          handleSync(true);
        } else {
          provider.on('sync', handleSync);
        }
      } else {
        // Offline mode
        if (importHtml) {
          editor.commands.setContent(importHtml);
        } else if (content) {
          editor.commands.setContent(content);
        }
      }
      hasInitialized.current = true;
    }
  }, [editor, content, importHtml, ydoc, provider]);

  // Track active users
  useEffect(() => {
    if (!provider || !onActiveUsersChange) return;
    
    const updateUsers = () => {
      const states = Array.from(provider.awareness.getStates().values());
      const users = states.map((state: any) => state.user).filter(Boolean);
      
      // Deduplicate by name
      const uniqueUsers = Array.from(new Map(users.map(u => [u.name, u])).values());
      onActiveUsersChange(uniqueUsers);
    };

    provider.awareness.on('change', updateUsers);
    updateUsers();

    return () => {
      provider.awareness.off('change', updateUsers);
    };
  }, [provider, onActiveUsersChange]);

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
