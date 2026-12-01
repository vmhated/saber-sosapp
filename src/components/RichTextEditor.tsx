import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import Highlight from '@tiptap/extension-highlight';
import { 
  Bold, Italic, Underline as UnderlineIcon, 
  Heading1, Heading2, Heading3, 
  List, ListOrdered, Link as LinkIcon, 
  Image as ImageIcon, Quote, Minus, 
  Undo, Redo, Table as TableIcon,
  AlertCircle, Lightbulb, ShieldAlert
} from 'lucide-react';
import { Button } from './ui/button';
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export function RichTextEditor({ content, onChange, placeholder = 'Comece a escrever...', minHeight = '300px' }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
      }),
      Image.configure({
        allowBase64: true,
      }),
      Placeholder.configure({
        placeholder,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Highlight.configure({
        multicolor: true,
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || "", { emitUpdate: false });
    }
  }, [editor, content]);

  if (!editor) {
    return null;
  }

  const isSafeUrl = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.startsWith("/")) return true;
    try {
      const parsed = new URL(trimmed);
      return ["http:", "https:", "mailto:"].includes(parsed.protocol);
    } catch {
      return false;
    }
  };

  const addLink = () => {
    const url = window.prompt('URL do Link:');
    if (url && isSafeUrl(url)) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
    }
  };

  const addImage = () => {
    const url = window.prompt('URL da Imagem:');
    if (url && isSafeUrl(url)) {
      editor.chain().focus().setImage({ src: url.trim() }).run();
    }
  };

  const addTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const setHighlight = (color: string) => {
    editor.chain().focus().toggleHighlight({ color }).run();
  };

  return (
    <div className="w-full border border-border rounded-xl overflow-hidden bg-background">
      <TooltipProvider>
        <div className="flex flex-wrap items-center gap-1 p-2 bg-muted/30 border-b border-border">
          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleBold().run()} 
            active={editor.isActive('bold')}
            tooltip="Negrito"
          >
            <Bold className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleItalic().run()} 
            active={editor.isActive('italic')}
            tooltip="Itálico"
          >
            <Italic className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleUnderline().run()} 
            active={editor.isActive('underline')}
            tooltip="Sublinhado"
          >
            <UnderlineIcon className="size-4" />
          </ToolbarButton>

          <div className="w-px h-6 bg-border mx-1" />

          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} 
            active={editor.isActive('heading', { level: 1 })}
            tooltip="Título"
          >
            <Heading1 className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} 
            active={editor.isActive('heading', { level: 2 })}
            tooltip="Subtítulo"
          >
            <Heading2 className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} 
            active={editor.isActive('heading', { level: 3 })}
            tooltip="Seção"
          >
            <Heading3 className="size-4" />
          </ToolbarButton>

          <div className="w-px h-6 bg-border mx-1" />

          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleBulletList().run()} 
            active={editor.isActive('bulletList')}
            tooltip="Lista"
          >
            <List className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleOrderedList().run()} 
            active={editor.isActive('orderedList')}
            tooltip="Lista numerada"
          >
            <ListOrdered className="size-4" />
          </ToolbarButton>

          <div className="w-px h-6 bg-border mx-1" />

          <ToolbarButton 
            onClick={addLink} 
            active={editor.isActive('link')}
            tooltip="Inserir link"
          >
            <LinkIcon className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={addImage} 
            tooltip="Inserir imagem"
          >
            <ImageIcon className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={addTable} 
            tooltip="Inserir tabela"
          >
            <TableIcon className="size-4" />
          </ToolbarButton>

          <div className="w-px h-6 bg-border mx-1" />

          <ToolbarButton 
            onClick={() => editor.chain().focus().toggleBlockquote().run()} 
            active={editor.isActive('blockquote')}
            tooltip="Citação"
          >
            <Quote className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => editor.chain().focus().setHorizontalRule().run()} 
            tooltip="Separador"
          >
            <Minus className="size-4" />
          </ToolbarButton>

          <div className="w-px h-6 bg-border mx-1" />

          <ToolbarButton 
            onClick={() => setHighlight('#FEF3C7')} // Amber 100
            active={editor.isActive('highlight', { color: '#FEF3C7' })}
            tooltip="Dica (Amarelo)"
          >
            <Lightbulb className="size-4 text-amber-500" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => setHighlight('#FEE2E2')} // Red 100
            active={editor.isActive('highlight', { color: '#FEE2E2' })}
            tooltip="Atenção (Vermelho)"
          >
            <AlertCircle className="size-4 text-red-500" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => setHighlight('#DBEAFE')} // Blue 100
            active={editor.isActive('highlight', { color: '#DBEAFE' })}
            tooltip="Emergência (Azul)"
          >
            <ShieldAlert className="size-4 text-blue-500" />
          </ToolbarButton>

          <div className="flex-1" />

          <ToolbarButton 
            onClick={() => editor.chain().focus().undo().run()} 
            tooltip="Desfazer"
          >
            <Undo className="size-4" />
          </ToolbarButton>

          <ToolbarButton 
            onClick={() => editor.chain().focus().redo().run()} 
            tooltip="Refazer"
          >
            <Redo className="size-4" />
          </ToolbarButton>
        </div>
      </TooltipProvider>

      <div 
        className="p-4 focus-within:outline-none overflow-y-auto"
        style={{ minHeight }}
      >
        <EditorContent editor={editor} className="prose prose-sm dark:prose-invert max-w-none focus:outline-none tiptap-editor" />
      </div>

      <div className="flex items-center justify-between px-3 py-1 bg-muted/10 border-t border-border/50">
        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
          {editor.getText().split(/\s+/).filter(Boolean).length} palavras
        </span>
        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
          Editor Visual S.O.S Saber
        </span>
      </div>
    </div>
  );
}

function ToolbarButton({ onClick, active, children, tooltip }: { onClick: () => void; active?: boolean; children: React.ReactNode; tooltip: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            "size-8 rounded-lg transition-colors",
            active ? "bg-primary/10 text-primary hover:bg-primary/20" : "hover:bg-muted"
          )}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">
        <p className="text-xs font-bold">{tooltip}</p>
      </TooltipContent>
    </Tooltip>
  );
}
