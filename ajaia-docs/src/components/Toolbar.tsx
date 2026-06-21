'use client';

import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  RemoveFormatting,
} from 'lucide-react';
import type { Editor } from '@tiptap/react';

interface ToolbarProps {
  editor: Editor;
}

interface ToolbarButton {
  icon: React.ReactNode;
  label: string;
  action: () => void;
  isActive?: boolean;
}

export default function Toolbar({ editor }: ToolbarProps) {
  const buttons: (ToolbarButton | 'divider')[] = [
    {
      icon: <Bold size={18} />,
      label: 'Bold',
      action: () => editor.chain().focus().toggleBold().run(),
      isActive: editor.isActive('bold'),
    },
    {
      icon: <Italic size={18} />,
      label: 'Italic',
      action: () => editor.chain().focus().toggleItalic().run(),
      isActive: editor.isActive('italic'),
    },
    {
      icon: <UnderlineIcon size={18} />,
      label: 'Underline',
      action: () => editor.chain().focus().toggleUnderline().run(),
      isActive: editor.isActive('underline'),
    },
    'divider',
    {
      icon: <Heading1 size={18} />,
      label: 'Heading 1',
      action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
      isActive: editor.isActive('heading', { level: 1 }),
    },
    {
      icon: <Heading2 size={18} />,
      label: 'Heading 2',
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      isActive: editor.isActive('heading', { level: 2 }),
    },
    {
      icon: <Heading3 size={18} />,
      label: 'Heading 3',
      action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
      isActive: editor.isActive('heading', { level: 3 }),
    },
    'divider',
    {
      icon: <List size={18} />,
      label: 'Bullet List',
      action: () => editor.chain().focus().toggleBulletList().run(),
      isActive: editor.isActive('bulletList'),
    },
    {
      icon: <ListOrdered size={18} />,
      label: 'Numbered List',
      action: () => editor.chain().focus().toggleOrderedList().run(),
      isActive: editor.isActive('orderedList'),
    },
    'divider',
    {
      icon: <Undo2 size={18} />,
      label: 'Undo',
      action: () => editor.chain().focus().undo().run(),
    },
    {
      icon: <Redo2 size={18} />,
      label: 'Redo',
      action: () => editor.chain().focus().redo().run(),
    },
    {
      icon: <RemoveFormatting size={18} />,
      label: 'Clear formatting',
      action: () => editor.chain().focus().clearNodes().unsetAllMarks().run(),
    },
  ];

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting toolbar">
      {buttons.map((btn, i) =>
        btn === 'divider' ? (
          <div key={`div-${i}`} className="toolbar-divider" />
        ) : (
          <button
            key={btn.label}
            type="button"
            onClick={btn.action}
            className={`toolbar-btn ${btn.isActive ? 'active' : ''}`}
            title={btn.label}
            aria-label={btn.label}
            aria-pressed={btn.isActive}
          >
            {btn.icon}
          </button>
        )
      )}
    </div>
  );
}
