'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Share2, Save, Check, Loader2, Download, FileText, FileCode, Printer, Sparkles, Clock } from 'lucide-react';
import Editor from '@/components/Editor';
import ShareDialog from '@/components/ShareDialog';
import AICopilot from '@/components/AICopilot';
import VersionHistory from '@/components/VersionHistory';
import type { Document, User } from '@/lib/types';
import { jsonToMarkdown } from '@/lib/export';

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
  const [editorInstance, setEditorInstance] = useState<any>(null);
  const [showExport, setShowExport] = useState(false);
  const [showCopilot, setShowCopilot] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [sharePermission, setSharePermission] = useState<'view' | 'edit' | null>(null);
  const [activeUsers, setActiveUsers] = useState<any[]>([]);
  const lastSnapshotRef = useRef<number>(Date.now());

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);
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

  // Close export dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (exportRef.current && !exportRef.current.contains(event.target as Node)) {
        setShowExport(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch document
  useEffect(() => {
    fetchDocument();
  }, [docId]);

  // Fetch share permission if not owner
  useEffect(() => {
    if (doc && currentUser) {
      if (doc.owner_id === currentUser.id) {
        setSharePermission('edit');
      } else {
        fetch(`/api/shares?documentId=${docId}`)
          .then((r) => r.json())
          .then((json) => {
            if (json.data) {
              const myShare = json.data.find((s: any) => s.user_id === currentUser.id);
              setSharePermission(myShare ? myShare.permission : null);
            }
          })
          .catch(() => setSharePermission(null));
      }
    }
  }, [doc, currentUser, docId]);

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
    return sharePermission === 'edit';
  }, [doc, currentUser, sharePermission]);

  // Auto-save with debounce
  const saveContent = useCallback(
    async (content: Record<string, unknown>) => {
      setSaveStatus('saving');
      try {
        const res = await fetch(`/api/documents/${docId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': currentUser?.id || '',
          },
          body: JSON.stringify({ content }),
        });
        if (res.ok) {
          setSaveStatus('saved');
          
          // Auto-snapshot logic: Take a snapshot every 5 minutes if content was saved
          const now = Date.now();
          if (now - lastSnapshotRef.current > 5 * 60 * 1000) {
             createSnapshot(content);
             lastSnapshotRef.current = now;
          }
        } else {
          setSaveStatus('error');
        }
      } catch {
        setSaveStatus('error');
      }
    },
    [docId, currentUser]
  );

  const createSnapshot = async (content: Record<string, unknown>) => {
    try {
      await fetch(`/api/documents/${docId}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, user_id: currentUser?.id }),
      });
    } catch (e) {
      console.error('Failed to create snapshot', e);
    }
  };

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
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser?.id || '',
        },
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
      createSnapshot(pendingContentRef.current);
      lastSnapshotRef.current = Date.now();
    } else if (editorInstance) {
      // Force snapshot of current content even if no pending changes
      createSnapshot(editorInstance.getJSON());
      lastSnapshotRef.current = Date.now();
      setSaveStatus('saved');
    }
  };

  const handleExportText = () => {
    if (!editorInstance || !doc) return;
    const text = editorInstance.getText();
    downloadFile(text, `${doc.title}.txt`, 'text/plain;charset=utf-8');
    setShowExport(false);
  };

  const handleExportMarkdown = () => {
    if (!editorInstance || !doc) return;
    const markdown = jsonToMarkdown(editorInstance.getJSON());
    downloadFile(markdown, `${doc.title}.md`, 'text/markdown;charset=utf-8');
    setShowExport(false);
  };

  const handleExportHtml = (isWord: boolean = false) => {
    if (!editorInstance || !doc) return;
    const bodyHtml = editorInstance.getHTML();
    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${doc.title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #0f172a;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 20px;
    }
    h1 { font-size: 2.25rem; font-weight: 700; margin-top: 0; margin-bottom: 0.5em; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.5em; }
    h2 { font-size: 1.5rem; font-weight: 600; margin-top: 1.5em; margin-bottom: 0.5em; }
    h3 { font-size: 1.25rem; font-weight: 600; margin-top: 1.25em; margin-bottom: 0.5em; }
    p { margin-top: 0; margin-bottom: 1em; }
    ul { list-style-type: disc; margin-left: 20px; margin-bottom: 1em; }
    ol { list-style-type: decimal; margin-left: 20px; margin-bottom: 1em; }
    li { margin-bottom: 0.25em; }
    strong { font-weight: bold; }
    em { font-style: italic; }
    u { text-decoration: underline; }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

    downloadFile(
      fullHtml,
      `${doc.title}${isWord ? '.doc' : '.html'}`,
      isWord ? 'application/msword;charset=utf-8' : 'text/html;charset=utf-8'
    );
    setShowExport(false);
  };

  const handleExportPdf = async () => {
    setShowExport(false);
    const element = document.querySelector('.editor-content');
    if (!element || !doc) return;

    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const opt = {
        margin:       0.5,
        filename:     `${doc.title}.pdf`,
        image:        { type: 'jpeg' as const, quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
      };
      html2pdf().set(opt as any).from(element as HTMLElement).save();
    } catch (err) {
      console.error('Failed to export PDF:', err);
    }
  };

  const downloadFile = (content: string, filename: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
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
                if (canEdit()) setIsEditing(true);
              }}
              title={canEdit() ? 'Click to rename' : ''}
            >
              {doc.title}
            </h1>
          )}
        </div>

        <div className="header-right">
          {/* Active Users Presence */}
          {activeUsers.length > 0 && (
            <div className="active-users flex items-center gap-1 mr-2">
              {activeUsers.map((u, i) => (
                <div
                  key={i}
                  className="avatar-dot large"
                  style={{ background: u.color, width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '12px', fontWeight: 'bold' }}
                  title={`${u.name} (Online)`}
                >
                  {u.name.charAt(0).toUpperCase()}
                </div>
              ))}
            </div>
          )}

          {/* Save status indicator */}
          {canEdit() && (
            <span className={`save-status ${saveStatus}`}>
              {saveStatus === 'saving' && <><Loader2 size={14} className="spin" /> Saving...</>}
              {saveStatus === 'saved' && <><Check size={14} /> Saved</>}
              {saveStatus === 'unsaved' && 'Unsaved changes'}
              {saveStatus === 'error' && 'Save failed'}
            </span>
          )}

          {canEdit() && (
            <button className="btn btn-ghost" onClick={() => setShowHistory(!showHistory)} title="Version History">
              <Clock size={18} className={showHistory ? 'text-blue-500' : ''} />
            </button>
          )}

          {canEdit() && (
            <button className="btn btn-ghost" onClick={() => setShowCopilot(!showCopilot)} title="AI Copilot">
              <Sparkles size={18} className={showCopilot ? 'text-blue-500' : ''} />
            </button>
          )}

          {canEdit() && (
            <button className="btn btn-ghost" onClick={handleManualSave} title="Save now">
              <Save size={18} />
            </button>
          )}

          <div ref={exportRef} className="export-dropdown-container" style={{ position: 'relative' }}>
            <button className="btn btn-secondary" onClick={() => setShowExport(!showExport)} title="Export document">
              <Download size={16} />
              Export
            </button>
            {showExport && (
              <div className="export-dropdown">
                <button className="export-option" onClick={handleExportPdf}>
                  <Printer size={16} className="export-option-icon" />
                  <span>PDF Document (.pdf)</span>
                </button>
                <button className="export-option" onClick={() => handleExportHtml(true)}>
                  <FileText size={16} className="export-option-icon" />
                  <span>Word Document (.doc)</span>
                </button>
                <button className="export-option" onClick={handleExportMarkdown}>
                  <FileCode size={16} className="export-option-icon" />
                  <span>Markdown (.md)</span>
                </button>
                <button className="export-option" onClick={handleExportText}>
                  <FileText size={16} className="export-option-icon" />
                  <span>Plain Text (.txt)</span>
                </button>
                <button className="export-option" onClick={() => handleExportHtml(false)}>
                  <FileCode size={16} className="export-option-icon" />
                  <span>HTML Webpage (.html)</span>
                </button>
              </div>
            )}
          </div>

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

      {/* Main Content Area with potential sidebars */}
      <div className="editor-main-content" style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <Editor
            content={doc.content}
            importHtml={importHtml}
            onUpdate={handleContentUpdate}
            readOnly={!canEdit()}
            onLoad={setEditorInstance}
            documentId={doc.id}
            currentUser={currentUser}
            onActiveUsersChange={setActiveUsers}
          />
        </div>
        
        <AICopilot 
          editor={editorInstance} 
          isOpen={showCopilot} 
          onClose={() => setShowCopilot(false)} 
        />

        <VersionHistory
          documentId={docId}
          isOpen={showHistory}
          onClose={() => setShowHistory(false)}
          onRestore={(content) => {
            if (editorInstance) {
              editorInstance.commands.setContent(content);
              handleContentUpdate(content); // Trigger save
            }
          }}
        />
      </div>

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
