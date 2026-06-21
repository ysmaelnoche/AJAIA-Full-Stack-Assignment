'use client';

import { FileText, Trash2, Clock, Users } from 'lucide-react';
import type { Document, User } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface DocumentListProps {
  owned: Document[];
  shared: (Document & { shared_permission?: string })[];
  currentUser: User;
  onDelete: (id: string) => void;
}

export default function DocumentList({ owned, shared, currentUser, onDelete }: DocumentListProps) {
  const router = useRouter();

  return (
    <div className="document-list">
      {/* Owned Documents */}
      <section className="doc-section">
        <h2 className="section-title">
          <FileText size={20} />
          My Documents
          <span className="section-count">{owned.length}</span>
        </h2>

        {owned.length === 0 ? (
          <div className="empty-state">
            <FileText size={40} strokeWidth={1} />
            <p>No documents yet. Create your first one!</p>
          </div>
        ) : (
          <div className="doc-grid">
            {owned.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                isOwned
                currentUserId={currentUser.id}
                onClick={() => router.push(`/documents/${doc.id}`)}
                onDelete={() => onDelete(doc.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Shared Documents */}
      <section className="doc-section">
        <h2 className="section-title">
          <Users size={20} />
          Shared with Me
          <span className="section-count">{shared.length}</span>
        </h2>

        {shared.length === 0 ? (
          <div className="empty-state">
            <Users size={40} strokeWidth={1} />
            <p>No documents have been shared with you yet.</p>
          </div>
        ) : (
          <div className="doc-grid">
            {shared.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                isOwned={false}
                currentUserId={currentUser.id}
                permission={doc.shared_permission}
                onClick={() => router.push(`/documents/${doc.id}`)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ---- Document Card ----

interface DocumentCardProps {
  doc: Document & { owner?: User; shared_permission?: string };
  isOwned: boolean;
  currentUserId: string;
  permission?: string;
  onClick: () => void;
  onDelete?: () => void;
}

function DocumentCard({ doc, isOwned, permission, onClick, onDelete }: DocumentCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className="doc-card" onClick={onClick}>
      <div className="doc-card-header">
        <div className="doc-card-icon">
          <FileText size={24} />
        </div>
        {isOwned && onDelete && (
          <button
            className="doc-card-delete"
            title="Delete document"
            onClick={(e) => {
              e.stopPropagation();
              if (confirmDelete) {
                onDelete();
                setConfirmDelete(false);
              } else {
                setConfirmDelete(true);
                setTimeout(() => setConfirmDelete(false), 3000);
              }
            }}
          >
            <Trash2 size={16} />
            {confirmDelete && <span className="delete-confirm">Click again</span>}
          </button>
        )}
      </div>

      <h3 className="doc-card-title">{doc.title}</h3>

      <div className="doc-card-meta">
        <span className="doc-card-date">
          <Clock size={14} />
          {formatDate(doc.updated_at)}
        </span>

        {!isOwned && doc.owner && (
          <span className="doc-card-owner">
            <span
              className="avatar-dot"
              style={{ background: doc.owner.avatar_color }}
            />
            {doc.owner.name}
          </span>
        )}

        {!isOwned && permission && (
          <span className={`permission-badge ${permission}`}>
            {permission === 'edit' ? 'Can edit' : 'View only'}
          </span>
        )}

        {isOwned && (
          <span className="ownership-badge">Owner</span>
        )}
      </div>
    </div>
  );
}
