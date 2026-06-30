import { NextRequest, NextResponse } from 'next/server';
import { generateCopilotStream } from '@/lib/ai-provider';

// POST /api/ai/copilot
export async function POST(request: NextRequest) {
  try {
    const { prompt, documentContext, selectedText } = await request.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'AI provider is not configured. Please set the GEMINI_API_KEY environment variable.' },
        { status: 501 }
      );
    }

    // Returns a StreamingTextResponse from the AI SDK
    return await generateCopilotStream(prompt, documentContext || '', selectedText);
  } catch (err: unknown) {
    console.error('AI Copilot Error:', err);
    const message = err instanceof Error ? err.message : 'Failed to generate AI response';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
