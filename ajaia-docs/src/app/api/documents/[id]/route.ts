import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { UpdateDocumentRequest } from '@/lib/types';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/documents/[id]
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;

  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*, owner:users!documents_owner_id_fkey(*)')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Document not found' }, { status: 404 });
      }
      throw error;
    }

    return NextResponse.json({ data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch document';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PUT /api/documents/[id]
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const userId = request.headers.get('x-user-id');

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized: missing user id header' }, { status: 400 });
  }

  try {
    // 1. Check document owner
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('owner_id')
      .eq('id', id)
      .single();

    if (docError || !doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // 2. Check if shared with edit permission if not the owner
    if (doc.owner_id !== userId) {
      const { data: share, error: shareError } = await supabase
        .from('document_shares')
        .select('permission')
        .eq('document_id', id)
        .eq('user_id', userId)
        .single();

      if (shareError || !share || share.permission !== 'edit') {
        return NextResponse.json(
          { error: 'Forbidden: you do not have permission to edit this document' },
          { status: 403 }
        );
      }
    }

    const body: UpdateDocumentRequest = await request.json();
    const updates: Record<string, unknown> = {};

    if (body.title !== undefined) {
      const title = body.title.trim();
      if (title.length === 0) {
        return NextResponse.json({ error: 'Title cannot be empty' }, { status: 400 });
      }
      if (title.length > 200) {
        return NextResponse.json({ error: 'Title must be 200 characters or fewer' }, { status: 400 });
      }
      updates.title = title;
    }

    if (body.content !== undefined) {
      updates.content = body.content;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('documents')
      .update(updates)
      .eq('id', id)
      .select('*, owner:users!documents_owner_id_fkey(*)')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Document not found' }, { status: 404 });
      }
      throw error;
    }

    return NextResponse.json({ data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update document';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE /api/documents/[id]
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const userId = request.headers.get('x-user-id');

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized: missing user id header' }, { status: 400 });
  }

  try {
    // Check owner
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('owner_id')
      .eq('id', id)
      .single();

    if (docError || !doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    if (doc.owner_id !== userId) {
      return NextResponse.json({ error: 'Forbidden: only the owner can delete this document' }, { status: 403 });
    }

    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete document';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
