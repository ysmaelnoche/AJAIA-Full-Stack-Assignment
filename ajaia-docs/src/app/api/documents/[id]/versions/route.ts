import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/documents/[id]/versions
// List all versions for a document
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;

  try {
    const { data, error } = await supabase
      .from('document_versions')
      .select('id, document_id, user_id, created_at, user:users!document_versions_user_id_fkey(name, avatar_color)')
      .eq('document_id', id)
      .order('created_at', { ascending: false });

    if (error) {
      // If table doesn't exist, return empty array to prevent breaking the app before migration is run
      if (error.code === '42P01') {
        return NextResponse.json({ data: [] });
      }
      throw error;
    }

    return NextResponse.json({ data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch versions';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/documents/[id]/versions
// Create a new version snapshot
export async function POST(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;

  try {
    const body = await request.json();
    const { content, user_id } = body;

    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('document_versions')
      .insert({
        document_id: id,
        user_id: user_id || null,
        content: content,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create version';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
