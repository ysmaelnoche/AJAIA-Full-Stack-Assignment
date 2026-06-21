/**
 * Helper to convert Tiptap JSON structure into Markdown
 */
export function jsonToMarkdown(node: any): string {
  if (!node) return '';

  if (node.type === 'doc') {
    return node.content?.map(jsonToMarkdown).join('\n\n') || '';
  }

  if (node.type === 'paragraph') {
    return node.content?.map(jsonToMarkdown).join('') || '';
  }

  if (node.type === 'text') {
    let text = node.text || '';
    if (node.marks) {
      for (const mark of node.marks) {
        if (mark.type === 'bold') {
          text = `**${text}**`;
        }
        if (mark.type === 'italic') {
          text = `*${text}*`;
        }
        if (mark.type === 'underline') {
          // Markdown doesn't have native underline, so we use HTML tags
          text = `<u>${text}</u>`;
        }
      }
    }
    return text;
  }

  if (node.type === 'heading') {
    const level = node.attrs?.level || 1;
    const hashes = '#'.repeat(level);
    const content = node.content?.map(jsonToMarkdown).join('') || '';
    return `${hashes} ${content}`;
  }

  if (node.type === 'bulletList') {
    return node.content?.map((li: any) => `- ${jsonToMarkdown(li).trim()}`).join('\n') || '';
  }

  if (node.type === 'orderedList') {
    return node.content?.map((li: any, index: number) => `${index + 1}. ${jsonToMarkdown(li).trim()}`).join('\n') || '';
  }

  if (node.type === 'listItem') {
    // List items in Tiptap contain paragraphs or other nodes
    return node.content?.map(jsonToMarkdown).join('') || '';
  }

  return '';
}
