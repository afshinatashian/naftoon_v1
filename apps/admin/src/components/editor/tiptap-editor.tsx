import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import CharacterCount from '@tiptap/extension-character-count';
import Typography from '@tiptap/extension-typography';
import { useEffect, useRef } from 'react';
import { EditorToolbar } from './editor-toolbar';
import { cn } from '@/lib/utils';
import { uploadImage } from '@/lib/media';
import { toast } from 'sonner';

interface TiptapEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: number;
  onReady?: (editor: Editor) => void;
}

export function TiptapEditor({
  value,
  onChange,
  placeholder = 'Tell your story…',
  className,
  minHeight = 360,
  onReady,
}: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: { HTMLAttributes: { class: 'rounded-md bg-muted p-3 text-sm' } },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { class: 'text-primary underline underline-offset-2 hover:opacity-80', rel: 'noopener noreferrer', target: '_blank' },
      }),
      Image.configure({
        HTMLAttributes: { class: 'rounded-lg my-4' },
        inline: false,
        allowBase64: false,
      }),
      Placeholder.configure({ placeholder, emptyEditorClass: 'is-editor-empty' }),
      Typography,
      CharacterCount,
    ],
    content: value || '',
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-sm dark:prose-invert max-w-none focus:outline-none',
          'prose-headings:font-semibold prose-headings:tracking-tight',
          'prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl',
          'prose-p:leading-relaxed prose-p:my-3',
          'prose-a:text-primary prose-a:no-underline hover:prose-a:underline',
          'prose-img:rounded-lg prose-img:my-6',
          'prose-blockquote:border-l-primary prose-blockquote:not-italic prose-blockquote:font-normal',
          'prose-code:bg-muted prose-code:rounded prose-code:px-1 prose-code:py-0.5 prose-code:text-[0.85em] prose-code:font-medium prose-code:before:content-none prose-code:after:content-none',
          'prose-pre:bg-muted prose-pre:text-foreground',
          'min-h-[var(--tt-min-h)]',
        ),
        style: `--tt-min-h: ${minHeight}px`,
      },
      handleDrop(view, event) {
        const files = Array.from(event.dataTransfer?.files || []);
        const image = files.find((f) => f.type.startsWith('image/'));
        if (!image) return false;
        event.preventDefault();
        (async () => {
          try {
            const asset = await uploadImage(image, { folder: 'articles' });
            const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
            const pos = coords?.pos ?? view.state.selection.from;
            const node = view.state.schema.nodes.image.create({ src: asset.url, alt: image.name });
            view.dispatch(view.state.tr.insert(pos, node));
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Image upload failed');
          }
        })();
        return true;
      },
      handlePaste(view, event) {
        const files = Array.from(event.clipboardData?.files || []);
        const image = files.find((f) => f.type.startsWith('image/'));
        if (!image) return false;
        event.preventDefault();
        (async () => {
          try {
            const asset = await uploadImage(image, { folder: 'articles' });
            const node = view.state.schema.nodes.image.create({ src: asset.url, alt: image.name });
            view.dispatch(view.state.tr.replaceSelectionWith(node));
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Image upload failed');
          }
        })();
        return true;
      },
    },
  });

  // Sync external value changes (e.g. from autosave reload) without losing cursor when value matches.
  const lastSetRef = useRef(value);
  useEffect(() => {
    if (!editor) return;
    if (value === lastSetRef.current) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || '', false);
      lastSetRef.current = value;
    }
  }, [editor, value]);

  useEffect(() => {
    if (editor && onReady) onReady(editor);
  }, [editor, onReady]);

  return (
    <div className={cn('rounded-lg border border-input bg-card overflow-hidden focus-within:ring-2 focus-within:ring-ring', className)}>
      <EditorToolbar editor={editor} />
      <div className="px-5 py-4">
        <EditorContent editor={editor} />
      </div>
      <div className="flex items-center justify-between border-t border-border px-3 py-1.5 text-xs text-muted-foreground bg-muted/30">
        <span>
          {editor?.storage.characterCount?.words?.() ?? 0} words ·{' '}
          {editor?.storage.characterCount?.characters?.() ?? 0} characters
        </span>
        <span>Markdown shortcuts enabled · drag/paste images</span>
      </div>
    </div>
  );
}
