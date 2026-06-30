import { streamText, LanguageModel } from 'ai';

export interface AIProviderConfig {
  model: LanguageModel;
}

/**
 * Abstract AI Provider configuration.
 * Currently uses Gemini via the @ai-sdk/google provider, but can be easily swapped
 * to any provider that implements Vercel AI SDK's LanguageModel (OpenAI, Anthropic, etc).
 */
export async function getAIModel(): Promise<LanguageModel> {
  // If no API key is provided, we can fallback to a mock model or throw a clear error.
  if (!process.env.GEMINI_API_KEY) {
    console.warn("No GEMINI_API_KEY found. AI features will fail.");
  }
  
  const { google } = await import('@ai-sdk/google');
  
  // We use the recommended text model for general tasks
  return google('gemini-2.5-flash');
}

export async function generateCopilotStream(prompt: string, documentContext: string, selectedText?: string) {
  const model = await getAIModel();

  let contextInfo = `CURRENT DOCUMENT CONTEXT:\n${documentContext}`;
  if (selectedText) {
    contextInfo += `\n\nUSER HAS HIGHLIGHTED THIS SPECIFIC TEXT:\n${selectedText}`;
  }

  const system = `You are a helpful AI Copilot inside a collaborative document editor.
Your task is to assist the user based on their request and the provided context.
Format your responses in clean Markdown. Be concise and professional.
If the user asks to modify text, provide just the new text without conversational filler so they can easily copy it.

${contextInfo}`;

  const result = streamText({
    model,
    system,
    prompt,
  });

  return result.toTextStreamResponse();
}
