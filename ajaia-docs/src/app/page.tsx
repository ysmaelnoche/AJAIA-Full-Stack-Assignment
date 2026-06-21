'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Upload } from 'lucide-react';
import type { User, Document } from '@/lib/types';
import UserSwitcher from '@/components/UserSwitcher';
import DocumentList from '@/components/DocumentList';
import UploadDialog from '@/components/UploadDialog';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [owned, setOwned] = useState<Document[]>([]);
  const [shared, setShared] = useState<(Document & { shared_permission?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [creating, setCreating] = useState(false);

  // Fetch users on mount
  useEffect(() => {
    fetchUsers();
  }, []);

  // Fetch documents when user changes
  useEffect(() => {
    if (currentUser) {
      fetchDocuments(currentUser.id);
      // Persist selected user
      localStorage.setItem('ajaia_current_user', currentUser.id);
    }
  }, [currentUser]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const json = await res.json();
      if (json.error) {
        setError(json.error);
        return;
      }
      setUsers(json.data);

      // Restore saved user or default to first
      const savedId = localStorage.getItem('ajaia_current_user');
      const saved = json.data.find((u: User) => u.id === savedId);
      setCurrentUser(saved || json.data[0] || null);
    } catch {
      setError('Failed to connect to the server. Check that Supabase is configured.');
    }
  };

  const fetchDocuments = useCallback(async (userId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents?userId=${userId}`);
      const json = await res.json();
      if (json.error) {
        setError(json.error);
        return;
      }
      setOwned(json.owned || []);
      setShared(json.shared || []);
    } catch {
      setError('Failed to fetch documents');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCreateDocument = async () => {
    if (!currentUser || creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner_id: currentUser.id }),
      });
      const json = await res.json();
      if (json.data) {
        router.push(`/documents/${json.data.id}`);
      }
    } catch {
      setError('Failed to create document');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteDocument = async (id: string) => {
    if (!currentUser) return;
    try {
      await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
        headers: { 'x-user-id': currentUser.id },
      });
      fetchDocuments(currentUser.id);
    } catch {
      setError('Failed to delete document');
    }
  };

  if (!currentUser) {
    return (
      <div className="page-loading">
        {error ? (
          <div className="error-state">
            <h2>Connection Error</h2>
            <p>{error}</p>
            <p className="error-hint">
              Make sure you have configured your <code>.env.local</code> with valid Supabase credentials
              and run the schema SQL in your Supabase dashboard.
            </p>
          </div>
        ) : (
          <>
            <div className="loading-spinner" />
            <span>Loading...</span>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <h1 className="app-logo">
            <span className="logo-icon">📝</span>
            Ajaia Docs
          </h1>
        </div>
        <div className="header-right">
          <UserSwitcher
            users={users}
            currentUser={currentUser}
            onSwitch={setCurrentUser}
          />
        </div>
      </header>

      {/* Main content */}
      <main className="dashboard-main">
        <div className="dashboard-actions">
          <button
            className="btn btn-primary btn-lg"
            onClick={handleCreateDocument}
            disabled={creating}
          >
            <Plus size={20} />
            {creating ? 'Creating...' : 'New Document'}
          </button>
          <button
            className="btn btn-secondary btn-lg"
            onClick={() => setShowUpload(true)}
          >
            <Upload size={20} />
            Import File
          </button>
        </div>

        {error && (
          <div className="alert alert-error">{error}</div>
        )}

        {loading ? (
          <div className="page-loading inline">
            <div className="loading-spinner" />
            <span>Loading documents...</span>
          </div>
        ) : (
          <DocumentList
            owned={owned}
            shared={shared}
            currentUser={currentUser}
            onDelete={handleDeleteDocument}
          />
        )}
      </main>

      {/* Upload dialog */}
      <UploadDialog
        isOpen={showUpload}
        ownerId={currentUser.id}
        onClose={() => setShowUpload(false)}
        onUploaded={(docId) => {
          router.push(`/documents/${docId}`);
        }}
      />
    </div>
  );
}
