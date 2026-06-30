import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

interface RouteParams {
  params: Promise<{ id: string; versionId: string }>;
}

// GET /api/documents/[id]/versions/[versionId]
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { id, versionId } = await params;

  try {
    const { data, error } = await supabase
      .from('document_versions')
      .select('*')
      .eq('id', versionId)
      .eq('document_id', id)
      .single();

    if (error) {
       if (error.code === '42P01') {
        return NextResponse.json({ error: 'Versions table not created yet' }, { status: 404 });
      }
      throw error;
    }

    return NextResponse.json({ data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch version';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
