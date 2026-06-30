'use client';

import { useState, useEffect } from 'react';
import { Clock, X, RotateCcw, ChevronRight } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import type { User } from '@/lib/types';

interface VersionHistoryProps {
  documentId: string;
  isOpen: boolean;
  onClose: () => void;
  onRestore: (content: any) => void;
}

export default function VersionHistory({ documentId, isOpen, onClose, onRestore }: VersionHistoryProps) {
  const [versions, setVersions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<any>(null);
  const [previewContent, setPreviewContent] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchVersions();
    }
  }, [isOpen, documentId]);

  const fetchVersions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/versions`);
      const json = await res.json();
      if (json.data) {
        setVersions(json.data);
      }
    } catch (e) {
      console.error('Failed to fetch versions', e);
    } finally {
      setLoading(false);
    }
  };

  const loadVersionPreview = async (version: any) => {
    setSelectedVersion(version);
    setPreviewLoading(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/versions/${version.id}`);
      const json = await res.json();
      if (json.data) {
        setPreviewContent(json.data.content);
      }
    } catch (e) {
      console.error('Failed to load version preview', e);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleRestore = () => {
    if (previewContent) {
      onRestore(previewContent);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="version-history-sidebar">
      <div className="version-history-header">
        <div className="flex items-center gap-2 font-semibold">
          <Clock size={18} className="text-gray-600" />
          Version History
        </div>
        <button onClick={onClose} className="btn-icon">
          <X size={16} />
        </button>
      </div>

      <div className="version-history-content">
        <div className="version-list">
          {loading ? (
            <div className="p-4 text-center text-sm text-gray-500">Loading versions...</div>
          ) : versions.length === 0 ? (
            <div className="p-4 text-center text-sm text-gray-500">
              No version history available yet.<br/>
              <span className="text-xs mt-2 block">Tip: Save your document to create a version snapshot.</span>
            </div>
          ) : (
            versions.map((v) => (
              <button
                key={v.id}
                className={`version-item ${selectedVersion?.id === v.id ? 'active' : ''}`}
                onClick={() => loadVersionPreview(v)}
              >
                <div className="version-item-header">
                  <span className="version-time">{formatDistanceToNow(new Date(v.created_at), { addSuffix: true })}</span>
                  <span className="version-date">{format(new Date(v.created_at), 'MMM d, yyyy h:mm a')}</span>
                </div>
                {v.user && (
                  <div className="version-user">
                    <span className="avatar-dot small" style={{ background: v.user.avatar_color }} />
                    <span className="text-xs">{v.user.name}</span>
                  </div>
                )}
              </button>
            ))
          )}
        </div>

        {selectedVersion && (
          <div className="version-preview">
            <div className="version-preview-header">
              <span className="font-medium text-sm">Preview</span>
              <button 
                className="btn btn-primary text-xs py-1 px-3 flex items-center gap-1"
                onClick={handleRestore}
                disabled={previewLoading}
              >
                <RotateCcw size={14} />
                Restore this version
              </button>
            </div>
            <div className="version-preview-body">
              {previewLoading ? (
                <div className="p-4 text-center text-sm text-gray-500">Loading preview...</div>
              ) : (
                <div className="preview-content-overlay">
                  <p className="text-xs text-gray-500 mb-2">
                    Note: Document preview is limited in this view. Restoring will apply the full content.
                  </p>
                  <div className="text-sm border p-3 rounded bg-white max-h-[300px] overflow-y-auto">
                     {/* Just a simple raw text preview or JSON structure to show it loaded */}
                     <pre className="text-xs whitespace-pre-wrap font-mono text-gray-600">
                       {JSON.stringify(previewContent, null, 2)}
                     </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
