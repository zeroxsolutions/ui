import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createDocumentEditor } from './create-document-editor.js';
import { defineFeature } from './define-feature.js';
import type { IEditor, NodeJSON, TriggerBoundary } from './types/index.js';

const mounted: IEditor[] = [];
afterEach(() => {
  for (const editor of mounted.splice(0)) editor.destroy();
});

/** The trigger query with the caret at the end of a paragraph reading `text`. */
function queryAtEnd(text: string, char: string, boundary?: TriggerBoundary) {
  return queryAtEndOf([{ type: 'text', text }], char, boundary);
}

/** The trigger query with the caret at the end of a paragraph holding `content`. */
function queryAtEndOf(content: NodeJSON[], char: string, boundary?: TriggerBoundary) {
  const element = document.createElement('div');
  document.body.append(element);
  const editor = createDocumentEditor({
    content: { type: 'doc', content: [{ type: 'paragraph', content }] },
    element,
    features: [
      defineFeature({
        id: 'line-break',
        nodes: [{ name: 'hardBreak', group: 'inline', atom: true, attrs: z.object({}) }],
      }),
    ],
  });
  mounted.push(editor);
  editor.focus('end');
  return editor.triggerQuery(char, boundary ? { boundary } : undefined);
}

describe('triggerQuery', () => {
  it('opens only after whitespace or at the block start by default', () => {
    expect(queryAtEnd('Hi @al', '@')).toEqual({ query: 'al', from: 4, to: 7 });
    expect(queryAtEnd('mail@al', '@')).toBeNull();
  });

  it('opens a two-character trigger after anything under the any boundary', () => {
    expect(queryAtEnd('Code:{{co', '{{', 'any')).toEqual({ query: 'co', from: 6, to: 10 });
    expect(queryAtEnd('Code:{{co', '{{')).toBeNull();
  });

  it('queries from the last occurrence of the char under the any boundary', () => {
    expect(queryAtEnd('{{a}}{{b', '{{', 'any')).toEqual({ query: 'b', from: 6, to: 9 });
  });

  it('ends a query at a line break', () => {
    const line = [{ type: 'text', text: 'Hi @al' }, { type: 'hardBreak' }];
    expect(queryAtEndOf(line, '@')).toBeNull();
    expect(queryAtEndOf([...line, { type: 'text', text: 'there' }], '@')).toBeNull();
    expect(queryAtEndOf([{ type: 'text', text: '{{co' }, { type: 'hardBreak' }], '{{', 'any')).toBeNull();
  });

  it('queries a char typed on the line after a break', () => {
    const content = [{ type: 'text', text: 'Hi' }, { type: 'hardBreak' }, { type: 'text', text: 'to @al' }];
    expect(queryAtEndOf(content, '@')).toEqual({ query: 'al', from: 7, to: 10 });
  });
});
