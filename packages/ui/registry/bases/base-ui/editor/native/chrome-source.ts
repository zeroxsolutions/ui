import type { BlockMenuItem, SlashItem } from '@zeroxsolutions/editor-core/document/core/index';
import type { ProfileProblem, VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import type { JSONValue } from './protocol';

/**
 * What an editor drawn for a host holds besides its `IEditor`, which the content bridge reads as it takes a
 * snapshot. The editors hand it through `onChromeSource` once ready; each method reads the editor as it is at the
 * call, so one source serves the editor's whole life.
 */
export interface ChromeSource {
  /** The items the slash menu offers, in the editor's words and order. */
  slash(): readonly SlashItem[];
  /** The items the block menu offers. */
  blockMenu(): readonly BlockMenuItem[];
  /** The variables the profile declares; none in the Document Editor. */
  variables(): readonly VariableDeclaration[];
  /** The value the editor last reported through `onChange`: an email's blocks, an SMS body, null in the Document Editor. */
  value(): JSONValue | null;
  /** The profile's problems as last read; none in the Document Editor. */
  problems(): readonly ProfileProblem[];
}
