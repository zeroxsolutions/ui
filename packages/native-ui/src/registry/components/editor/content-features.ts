/**
 * The app's own editor features and email blocks, which the editors' content loads beside the standard ones.
 * A feature holds functions, so it cannot cross into the content as a prop: add it here. This file is the app's
 * from the first install; a later install offers to overwrite it, and the answer is no.
 */
import type { Block, BlockPreset } from '@zeroxsolutions/editor-core/blocks/index';
import type { EditorFeature } from '@zeroxsolutions/editor-core/document/core/index';
import type { EmailBlockDefinition } from '@zeroxsolutions/editor-core/template/email/index';

/** Added after the standard features a document names, and given to an email as its `features`. */
export const contentFeatures: EditorFeature[] = [];

/** An email's own blocks, from `defineEmailBlock` or `defineBlock` with an email side; the content adds each to the profile. */
export const contentBlocks: (EmailBlockDefinition | Block)[] = [];

/**
 * The app's own presets, from `definePreset`, which a document offers beside the library's it names by `presets`, in
 * its slash menu and its presets panel. A preset's icon does not cross to the panel, which draws the library's own
 * by id and the same icon for every other.
 */
export const contentPresets: BlockPreset[] = [];
