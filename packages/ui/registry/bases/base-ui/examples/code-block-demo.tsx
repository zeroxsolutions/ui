'use client';

import { Download, FileCode, TextWrap } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/registry/bases/base-ui/ui/code-block';

const code = `import { streamText } from "ai"

export async function POST(request: Request) {
  const { messages } = await request.json()

  const result = streamText({
    model: "anthropic/claude-sonnet-4.5",
    system: "You are a helpful assistant. Answer in one short paragraph.",
    messages,
  })

  return result.toUIMessageStreamResponse()
}`;

/** Saves `value` as a file named `filename`, through a link the browser downloads. */
function codeBlockDemoDownload(value: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** A route file with numbered lines, five of them highlighted, under a header that wraps, downloads and copies. */
function CodeBlockDemo(): ReactNode {
  const [wrap, setWrap] = useState(false);

  return (
    <div className="w-full max-w-lg">
      <CodeBlock>
        <CodeBlockHeader>
          <CodeBlockTitle>
            <FileCode />
            app/api/chat/route.ts
          </CodeBlockTitle>
          <CodeBlockActions>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Wrap lines"
              aria-pressed={wrap}
              onClick={() => setWrap(!wrap)}
            >
              <TextWrap />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Download"
              onClick={() => codeBlockDemoDownload(code, 'route.ts')}
            >
              <Download />
            </Button>
            <CodeBlockCopyButton value={code} />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent wrap={wrap} lineNumbers>
          {code.split('\n').map((line, index) => (
            <CodeBlockLine key={index} variant={index >= 5 && index <= 9 ? 'highlighted' : 'default'}>
              {line}
            </CodeBlockLine>
          ))}
        </CodeBlockContent>
      </CodeBlock>
    </div>
  );
}

export { CodeBlockDemo };
