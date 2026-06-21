'use client';

import { useState, useEffect } from 'react';
import { X, UserPlus, Trash2, Shield, Pencil } from 'lucide-react';
import type { User, DocumentShare } from '@/lib/types';

interface ShareDialogProps {
  documentId: string;
  ownerId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function ShareDialog({ documentId, ownerId, isOpen, onClose }: ShareDialogProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [shares, setShares] = useState<DocumentShare[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [permission, setPermission] = useState<'view' | 'edit'>('edit');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      fetchShares();
      setError('');
      setSuccess('');
    }
  }, [isOpen, documentId]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const json = await res.json();
      if (json.data) {
        // Filter out the owner — can't share with yourself
        setUsers(json.data.filter((u: User) => u.id !== ownerId));
      }
    } catch {
      setError('Failed to load users');
    }
  };

  const fetchShares = async () => {
    try {
      const res = await fetch(`/api/shares?documentId=${documentId}`);
      const json = await res.json();
      if (json.data) setShares(json.data);
    } catch {
      setError('Failed to load shares');
    }
  };

  const handleShare = async () => {
    if (!selectedUserId) {
      setError('Please select a user');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: documentId,
          user_id: selectedUserId,
          permission,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error || 'Failed to share');
        return;
      }

      setSuccess('Document shared successfully!');
      setSelectedUserId('');
      fetchShares();
    } catch {
      setError('Failed to share document');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveShare = async (shareId: string) => {
    try {
      await fetch(`/api/shares/${shareId}`, { method: 'DELETE' });
      fetchShares();
    } catch {
      setError('Failed to remove share');
    }
  };

  if (!isOpen) return null;

  // Users who haven't been shared with yet
  const availableUsers = users.filter(
    (u) => !shares.some((s) => s.user_id === u.id)
  );

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>
            <UserPlus size={20} />
            Share Document
          </h2>
          <button className="dialog-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="dialog-body">
          {/* Add share form */}
          <div className="share-form">
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="share-select"
              disabled={availableUsers.length === 0}
            >
              <option value="">
                {availableUsers.length === 0
                  ? 'All users already have access'
                  : 'Select a user...'}
              </option>
              {availableUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>

            <select
              value={permission}
              onChange={(e) => setPermission(e.target.value as 'view' | 'edit')}
              className="permission-select"
            >
              <option value="edit">Can edit</option>
              <option value="view">Can view</option>
            </select>

            <button
              className="btn btn-primary"
              onClick={handleShare}
              disabled={loading || !selectedUserId}
            >
              {loading ? 'Sharing...' : 'Share'}
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {/* Current shares */}
          <div className="shares-list">
            <h3>People with access</h3>
            {shares.length === 0 ? (
              <p className="shares-empty">Not shared with anyone yet.</p>
            ) : (
              shares.map((share) => (
                <div key={share.id} className="share-item">
                  <div className="share-user">
                    <span
                      className="avatar-dot large"
                      style={{ background: share.user?.avatar_color || '#666' }}
                    />
                    <div>
                      <span className="share-name">{share.user?.name}</span>
                      <span className="share-email">{share.user?.email}</span>
                    </div>
                  </div>
                  <div className="share-actions">
                    <span className={`permission-badge ${share.permission}`}>
                      {share.permission === 'edit' ? (
                        <><Pencil size={12} /> Edit</>
                      ) : (
                        <><Shield size={12} /> View</>
                      )}
                    </span>
                    <button
                      className="btn-icon danger"
                      onClick={() => handleRemoveShare(share.id)}
                      title="Remove access"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
