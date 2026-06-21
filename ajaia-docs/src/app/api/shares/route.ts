import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { CreateShareRequest } from '@/lib/types';

// GET /api/shares?documentId=<uuid>
export async function GET(request: NextRequest) {
  const documentId = request.nextUrl.searchParams.get('documentId');

  if (!documentId) {
    return NextResponse.json({ error: 'documentId query parameter is required' }, { status: 400 });
  }

  try {
    const { data, error } = await supabase
      .from('document_shares')
      .select('*, user:users(*)')
      .eq('document_id', documentId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ data: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch shares';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/shares
export async function POST(request: NextRequest) {
  try {
    const body: CreateShareRequest = await request.json();

    if (!body.document_id || !body.user_id) {
      return NextResponse.json(
        { error: 'document_id and user_id are required' },
        { status: 400 }
      );
    }

    if (!['view', 'edit'].includes(body.permission)) {
      return NextResponse.json(
        { error: 'permission must be "view" or "edit"' },
        { status: 400 }
      );
    }

    // Check that user isn't sharing with themselves (the document owner)
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('owner_id')
      .eq('id', body.document_id)
      .single();

    if (docError) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    if (doc.owner_id === body.user_id) {
      return NextResponse.json(
        { error: 'Cannot share a document with its owner' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('document_shares')
      .upsert(
        {
          document_id: body.document_id,
          user_id: body.user_id,
          permission: body.permission,
        },
        { onConflict: 'document_id,user_id' }
      )
      .select('*, user:users(*)')
      .single();

    if (error) throw error;

    return NextResponse.json({ data }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create share';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
