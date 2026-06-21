'use client';

import { useState, useRef } from 'react';
import { Upload, X, FileText, AlertCircle } from 'lucide-react';

interface UploadDialogProps {
  isOpen: boolean;
  ownerId: string;
  onClose: () => void;
  onUploaded: (documentId: string) => void;
}

export default function UploadDialog({ isOpen, ownerId, onClose, onUploaded }: UploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (!ext || !['txt', 'md', 'docx'].includes(ext)) {
      setError('Only .txt, .md, and .docx files are supported.');
      setFile(null);
      return;
    }
    if (f.size > 2 * 1024 * 1024) {
      setError('File too large. Maximum size is 2MB.');
      setFile(null);
      return;
    }
    setError('');
    setFile(f);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('ownerId', ownerId);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error || 'Upload failed');
        return;
      }

      onUploaded(json.data.id);
      setFile(null);
      onClose();
    } catch {
      setError('Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>
            <Upload size={20} />
            Import File
          </h2>
          <button className="dialog-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="dialog-body">
          <div
            className={`upload-drop-zone ${dragActive ? 'active' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.docx"
              className="upload-input"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0]);
              }}
            />

            {file ? (
              <div className="upload-file-info">
                <FileText size={32} />
                <span className="upload-file-name">{file.name}</span>
                <span className="upload-file-size">
                  {(file.size / 1024).toFixed(1)} KB
                </span>
              </div>
            ) : (
              <>
                <Upload size={40} strokeWidth={1.5} />
                <p>Drag & drop a file here, or click to browse</p>
                <span className="upload-hint">Supported: .txt, .md, .docx (max 2MB)</span>
              </>
            )}
          </div>

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <div className="dialog-actions">
            <button className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleUpload}
              disabled={!file || loading}
            >
              {loading ? 'Importing...' : 'Import as Document'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
