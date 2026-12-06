import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import { hrefProblems } from '@zeroxsolutions/editor-core/template/index';
import type { ProfileEditorMessages } from '../messages';

/**
 * What an author typing `href` into an email's link is told, in `messages`' words: each variable it names that
 * `declarations` lacks, then why the address cannot open, worded for a button's link or a text's. None for an
 * empty address. The web's link popover and a native host's link panel both read it.
 */
export function emailLinkProblems(
  href: string,
  declarations: readonly VariableDeclaration[],
  target: 'button' | 'text',
  messages: Pick<ProfileEditorMessages, 'problem'>,
): string[] {
  const trimmed = href.trim();
  if (trimmed === '') return [];
  const typeOf = (name: string) => declarations.find((declaration) => declaration.name === name)?.type;
  return hrefProblems(trimmed, typeOf).map((problem) =>
    messages.problem(
      problem.kind === 'variable-undeclared'
        ? { kind: problem.kind, block: null, name: problem.name }
        : { kind: target === 'button' ? 'href-invalid' : 'link-invalid', block: null },
    ),
  );
}
