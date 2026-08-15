import React from 'react';
import parse, { domToReact, HTMLReactParserOptions, Element } from 'html-react-parser';
import DOMPurify from 'isomorphic-dompurify';
import { cn } from '@/lib/utils';
import { Lightbulb, AlertCircle, ShieldAlert } from 'lucide-react';

interface MarkdownProps {
  source: string;
  className?: string;
}

/**
 * Enhanced content renderer for S.O.S Saber.
 * Supports legacy Markdown/Text with \n and new Rich Text HTML.
 */
export function Markdown({ source, className }: MarkdownProps) {
  if (!source) return null;

  // Handle both HTML (from new editor) and Markdown/Text (from old content)
  let html = source;
  
  // Basic heuristic: if it doesn't look like HTML, treat it as potential legacy text with \n
  if (!source.includes('<') || !source.includes('>')) {
    html = source
      .replace(/\\n/g, "\n")
      .split('\n\n')
      .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');
  }

  // Sanitize on both server (SSR) and client to prevent stored XSS.
  const cleanHtml = DOMPurify.sanitize(html, {
    ADD_TAGS: ['mark'],
    ADD_ATTR: ['style'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick'],
  });

  const options: HTMLReactParserOptions = {
    replace: (domNode) => {
      if (domNode instanceof Element && domNode.name === 'mark') {
        const style = domNode.attribs.style || '';
        const colorMatch = style.match(/background-color:\s*(#[a-fA-F0-9]+)/);
        const color = colorMatch ? colorMatch[1].toUpperCase() : '';
        
        let icon = null;
        let containerClass = "p-4 rounded-xl border my-4 flex gap-3";
        
        // Match highlights to custom S.O.S Saber blocks
        if (color === '#FEF3C7') { // Dica
          icon = <Lightbulb className="size-5 text-amber-500 shrink-0" />;
          containerClass = cn(containerClass, "bg-amber-50 border-amber-200 text-amber-900");
        } else if (color === '#FEE2E2') { // Atenção
          icon = <AlertCircle className="size-5 text-red-500 shrink-0" />;
          containerClass = cn(containerClass, "bg-red-50 border-red-200 text-red-900");
        } else if (color === '#DBEAFE') { // Emergência
          icon = <ShieldAlert className="size-5 text-blue-500 shrink-0" />;
          containerClass = cn(containerClass, "bg-blue-50 border-blue-200 text-blue-900");
        }

        if (icon) {
          return (
            <div className={containerClass}>
              {icon}
              <div className="flex-1">
                {domToReact(domNode.children as any, options)}
              </div>
            </div>
          );
        }
      }
    }
  };

  return (
    <div className={cn("prose prose-sm dark:prose-invert max-w-none prose-lesson", className)}>
      {parse(cleanHtml, options)}
    </div>
  );
}
