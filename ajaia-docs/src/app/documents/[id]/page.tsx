'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Share2, Save, Check, Loader2 } from 'lucide-react';
import Editor from '@/components/Editor';
import ShareDialog from '@/components/ShareDialog';
import type { Document, User } from '@/lib/types';

export default function DocumentEditor() {
  const params = useParams();
  const router = useRouter();
  const docId = params.id as string;

  const [doc, setDoc] = useState<Document & { owner?: User } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved' | 'error'>('saved');
  const [showShare, setShowShare] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [titleValue, setTitleValue] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingContentRef = useRef<Record<string, unknown> | null>(null);

  // Get current user from localStorage
  useEffect(() => {
    const savedId = localStorage.getItem('ajaia_current_user');
    if (savedId) {
      fetch('/api/users')
        .then((r) => r.json())
        .then((json) => {
          if (json.data) {
            const user = json.data.find((u: User) => u.id === savedId);
            setCurrentUser(user || json.data[0]);
          }
        });
    }
  }, []);

  // Fetch document
  useEffect(() => {
    fetchDocument();
  }, [docId]);

  const fetchDocument = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents/${docId}`);
      const json = await res.json();
      if (json.error) {
        setError(json.error);
        return;
      }
      setDoc(json.data);
      setTitleValue(json.data.title);
    } catch {
      setError('Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  // Determine if current user can edit
  const canEdit = useCallback(() => {
    if (!doc || !currentUser) return false;
    if (doc.owner_id === currentUser.id) return true;
    // Check if shared with edit permission (we'd need to check shares)
    // For now, allow edit if user has access (they can see the doc)
    return true; // Simplified — in production, check share permissions
  }, [doc, currentUser]);

  // Auto-save with debounce
  const saveContent = useCallback(
    async (content: Record<string, unknown>) => {
      setSaveStatus('saving');
      try {
        const res = await fetch(`/api/documents/${docId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        });
        if (res.ok) {
          setSaveStatus('saved');
        } else {
          setSaveStatus('error');
        }
      } catch {
        setSaveStatus('error');
      }
    },
    [docId]
  );

  const handleContentUpdate = useCallback(
    (content: Record<string, unknown>) => {
      pendingContentRef.current = content;
      setSaveStatus('unsaved');

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = setTimeout(() => {
        if (pendingContentRef.current) {
          saveContent(pendingContentRef.current);
        }
      }, 1000); // 1s debounce
    },
    [saveContent]
  );

  const handleTitleSave = async () => {
    if (!doc) return;
    const trimmed = titleValue.trim();
    if (trimmed.length === 0 || trimmed.length > 200) return;
    if (trimmed === doc.title) {
      setIsEditing(false);
      return;
    }

    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      });
      const json = await res.json();
      if (json.data) {
        setDoc(json.data);
      }
    } catch {
      // Revert on error
      setTitleValue(doc.title);
    }
    setIsEditing(false);
  };

  const handleManualSave = () => {
    if (pendingContentRef.current) {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveContent(pendingContentRef.current);
    }
  };

  // Determine import HTML if applicable
  const importHtml = doc?.content && typeof doc.content === 'object' && '_importHtml' in doc.content
    ? (doc.content as Record<string, unknown>)._importHtml as string
    : undefined;

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner" />
        <span>Loading document...</span>
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="page-loading">
        <div className="error-state">
          <h2>Document Not Found</h2>
          <p>{error || 'The document could not be loaded.'}</p>
          <button className="btn btn-primary" onClick={() => router.push('/')}>
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isOwner = currentUser?.id === doc.owner_id;

  return (
    <div className="editor-page">
      {/* Editor header */}
      <header className="editor-header">
        <div className="header-left">
          <button
            className="btn btn-ghost"
            onClick={() => router.push('/')}
            title="Back to dashboard"
          >
            <ArrowLeft size={20} />
          </button>

          {isEditing ? (
            <input
              className="title-input"
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleTitleSave();
                if (e.key === 'Escape') {
                  setTitleValue(doc.title);
                  setIsEditing(false);
                }
              }}
              autoFocus
              maxLength={200}
            />
          ) : (
            <h1
              className="doc-title"
              onClick={() => {
                if (isOwner) setIsEditing(true);
              }}
              title={isOwner ? 'Click to rename' : ''}
            >
              {doc.title}
            </h1>
          )}
        </div>

        <div className="header-right">
          {/* Save status indicator */}
          <span className={`save-status ${saveStatus}`}>
            {saveStatus === 'saving' && <><Loader2 size={14} className="spin" /> Saving...</>}
            {saveStatus === 'saved' && <><Check size={14} /> Saved</>}
            {saveStatus === 'unsaved' && 'Unsaved changes'}
            {saveStatus === 'error' && 'Save failed'}
          </span>

          <button className="btn btn-ghost" onClick={handleManualSave} title="Save now">
            <Save size={18} />
          </button>

          {isOwner && (
            <button className="btn btn-secondary" onClick={() => setShowShare(true)}>
              <Share2 size={16} />
              Share
            </button>
          )}

          {doc.owner && !isOwner && (
            <span className="owner-tag">
              <span className="avatar-dot" style={{ background: doc.owner.avatar_color }} />
              Owned by {doc.owner.name}
            </span>
          )}
        </div>
      </header>

      {/* Editor */}
      <Editor
        content={doc.content}
        importHtml={importHtml}
        onUpdate={handleContentUpdate}
        readOnly={!canEdit()}
      />

      {/* Share dialog */}
      <ShareDialog
        documentId={doc.id}
        ownerId={doc.owner_id}
        isOpen={showShare}
        onClose={() => setShowShare(false)}
      />
    </div>
  );
}
