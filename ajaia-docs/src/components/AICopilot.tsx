'use client';

import { useState } from 'react';
import { useCompletion } from '@ai-sdk/react';
import { Sparkles, X, ChevronRight, Loader2, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface AICopilotProps {
  editor: any; // Tiptap editor instance
  isOpen: boolean;
  onClose: () => void;
}

const ACTIONS = [
  { id: 'summarize', label: 'Summarize document', prompt: 'Please summarize this document.' },
  { id: 'improve', label: 'Improve writing', prompt: 'Improve the writing of the selected text, or the document if nothing is selected.' },
  { id: 'professional', label: 'Rewrite professionally', prompt: 'Rewrite the selected text in a professional tone.' },
  { id: 'casual', label: 'Rewrite casually', prompt: 'Rewrite the selected text in a casual tone.' },
  { id: 'continue', label: 'Continue writing', prompt: 'Continue writing the document based on the current context.' },
  { id: 'explain', label: 'Explain highlighted text', prompt: 'Explain the selected text in simple terms.' },
  { id: 'title', label: 'Generate title', prompt: 'Generate 3 catchy titles for this document.' },
];

export default function AICopilot({ editor, isOpen, onClose }: AICopilotProps) {
  const [errorMsg, setErrorMsg] = useState('');

  const { completion, complete, isLoading, setCompletion } = useCompletion({
    api: '/api/ai/copilot',
    onError: (err) => {
      setErrorMsg(err.message || 'An error occurred while generating the response.');
    },
  });

  if (!isOpen) return null;

  const handleAction = async (prompt: string) => {
    if (!editor) return;
    setErrorMsg('');
    setCompletion('');
    
    const documentContext = editor.getText();
    const { from, to, empty } = editor.state.selection;
    let selectedText = '';
    
    if (!empty) {
      selectedText = editor.state.doc.textBetween(from, to, ' ');
    }

    await complete(prompt, {
      body: {
        documentContext,
        selectedText
      }
    });
  };

  const handleApply = () => {
    if (!editor || !completion) return;
    // Replace selection if there is one, otherwise append to end
    const { empty } = editor.state.selection;
    if (!empty) {
      editor.commands.insertContent(completion);
    } else {
      editor.commands.focus('end');
      editor.commands.insertContent(`\n\n${completion}`);
    }
  };

  return (
    <div className="copilot-sidebar">
      <div className="copilot-header">
        <div className="flex items-center gap-2 font-semibold">
          <Bot size={18} className="text-blue-600" />
          AI Copilot
        </div>
        <button onClick={onClose} className="btn-icon">
          <X size={16} />
        </button>
      </div>

      <div className="copilot-actions">
        {ACTIONS.map((action) => (
          <button
            key={action.id}
            className="copilot-action-btn"
            onClick={() => handleAction(action.prompt)}
            disabled={isLoading}
          >
            <Sparkles size={14} className="text-blue-500" />
            <span>{action.label}</span>
            <ChevronRight size={14} className="ml-auto opacity-50" />
          </button>
        ))}
      </div>

      {(completion || isLoading || errorMsg) && (
        <div className="copilot-response-container">
          <div className="copilot-response-header">
            <span className="font-medium text-sm">Response</span>
            {isLoading && <Loader2 size={14} className="spin text-blue-500" />}
          </div>
          
          <div className="copilot-response-body markdown-body">
            {errorMsg ? (
              <div className="text-red-500 text-sm">{errorMsg}</div>
            ) : (
              <ReactMarkdown>{completion}</ReactMarkdown>
            )}
          </div>

          {completion && !isLoading && !errorMsg && (
            <div className="copilot-response-actions">
              <button className="btn btn-primary w-full text-sm py-1.5" onClick={handleApply}>
                Apply to document
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
