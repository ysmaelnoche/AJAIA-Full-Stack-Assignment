import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { CreateDocumentRequest } from '@/lib/types';

// GET /api/documents?userId=<uuid>
// Returns documents owned by the user + documents shared with them
export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ error: 'userId query parameter is required' }, { status: 400 });
  }

  try {
    // Fetch owned documents
    const { data: owned, error: ownedError } = await supabase
      .from('documents')
      .select('*, owner:users!documents_owner_id_fkey(*)')
      .eq('owner_id', userId)
      .order('updated_at', { ascending: false });

    if (ownedError) throw ownedError;

    // Fetch shared documents (via document_shares join)
    const { data: shares, error: sharesError } = await supabase
      .from('document_shares')
      .select('permission, document:documents(*, owner:users!documents_owner_id_fkey(*))')
      .eq('user_id', userId);

    if (sharesError) throw sharesError;

    const shared = (shares || [])
      .filter((s) => s.document !== null)
      .map((s) => ({
        ...s.document,
        shared_permission: s.permission,
      }));

    return NextResponse.json({ owned: owned || [], shared });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch documents';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/documents
export async function POST(request: NextRequest) {
  try {
    const body: CreateDocumentRequest = await request.json();

    if (!body.owner_id) {
      return NextResponse.json({ error: 'owner_id is required' }, { status: 400 });
    }

    const title = (body.title || 'Untitled Document').trim();
    if (title.length === 0) {
      return NextResponse.json({ error: 'Title cannot be empty' }, { status: 400 });
    }
    if (title.length > 200) {
      return NextResponse.json({ error: 'Title must be 200 characters or fewer' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('documents')
      .insert({
        title,
        owner_id: body.owner_id,
        content: body.content || { type: 'doc', content: [{ type: 'paragraph' }] },
      })
      .select('*, owner:users!documents_owner_id_fkey(*)')
      .single();

    if (error) throw error;

    return NextResponse.json({ data }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create document';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
