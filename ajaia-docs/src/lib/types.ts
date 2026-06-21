// ============================================================
// Shared types for Ajaia Docs
// ============================================================

export interface User {
  id: string;
  name: string;
  email: string;
  avatar_color: string;
  created_at: string;
}

export interface Document {
  id: string;
  title: string;
  content: Record<string, unknown> | null; // Tiptap JSON
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentWithOwner extends Document {
  owner?: User;
}

export interface DocumentShare {
  id: string;
  document_id: string;
  user_id: string;
  permission: 'view' | 'edit';
  created_at: string;
  // Joined fields
  user?: User;
}

// API request/response shapes
export interface CreateDocumentRequest {
  title?: string;
  owner_id: string;
  content?: Record<string, unknown>;
}

export interface UpdateDocumentRequest {
  title?: string;
  content?: Record<string, unknown>;
}

export interface CreateShareRequest {
  document_id: string;
  user_id: string;
  permission: 'view' | 'edit';
}

export interface ApiError {
  error: string;
}

export interface ApiSuccess<T> {
  data: T;
}
