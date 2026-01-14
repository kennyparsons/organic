import { useState, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import Mention from '@tiptap/extension-mention';
import suggestion from './suggestion';

interface RichTextEditorProps {
  content: string;
  isEditing: boolean;
  people?: any[];
  onUpdate: (content: string) => void;
}

const RichTextEditor = ({ content, isEditing, people = [], onUpdate }: RichTextEditorProps) => {
  const [mode, setMode] = useState<'wysiwyg' | 'markdown'>('wysiwyg');

  // NOTE: People are now passed as props, so internal fetching is technically redundant if parent handles it.
  // But for standalone usage without parent fetching, we might keep it or remove it.
  // The PartnerProfile refactor passed people down, so this might not be needed anymore?
  // Actually, RichTextEditor in previous step (PGID 95502) was updated to ACCEPT people prop and REMOVE internal fetching logic.
  // Let me verify the current content.
  
  const editor = useEditor({
//...
    extensions: [
      StarterKit,
      LinkExtension,
      Mention.configure({
        HTMLAttributes: {
          class: 'bg-blue-100 text-blue-600 rounded px-1 py-0.5 font-medium',
        },
        suggestion: suggestion(people),
      }),
    ],
    content: content,
    editable: isEditing && mode === 'wysiwyg',
    onUpdate: ({ editor }) => {
      onUpdate(editor.getHTML());
    },
  }, [isEditing, mode, people]); // Re-create editor when people list changes to update suggestion context

  // Sync content if it changes externally (e.g. from markdown mode)
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!isEditing) {
    return (
      <div 
        className="prose max-w-none text-sm text-gray-700" 
        dangerouslySetInnerHTML={{ __html: content }} 
      />
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-2">
        <div className="flex gap-2">
          <button 
            type="button"
            onClick={() => setMode('wysiwyg')}
            className={`text-xs px-2 py-1 rounded transition-colors ${mode === 'wysiwyg' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            Visual
          </button>
          <button 
            type="button"
            onClick={() => setMode('markdown')}
            className={`text-xs px-2 py-1 rounded transition-colors ${mode === 'markdown' ? 'bg-blue-100 text-blue-700 font-bold' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            Markdown
          </button>
        </div>
      </div>

      {mode === 'wysiwyg' ? (
        <EditorContent editor={editor} className="min-h-[100px] outline-none prose max-w-none text-sm" />
      ) : (
        <textarea
          value={content}
          onChange={(e) => onUpdate(e.target.value)}
          className="w-full min-h-[100px] font-mono text-sm bg-gray-50 p-2 border border-gray-200 rounded outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Type markdown or HTML here..."
        />
      )}
      <div className="text-[10px] text-gray-400 text-right">
        {people.length} people loaded for mentions
      </div>
    </div>
  );
};

export default RichTextEditor;
