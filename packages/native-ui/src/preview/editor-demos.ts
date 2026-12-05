import type { ComponentType } from 'react';

import { editorDemos as lumaEditorDemos } from '@styles/luma/examples/editor-demos';
import { editorDemos as lyraEditorDemos } from '@styles/lyra/examples/editor-demos';
import { editorDemos as maiaEditorDemos } from '@styles/maia/examples/editor-demos';
import { editorDemos as miraEditorDemos } from '@styles/mira/examples/editor-demos';
import { editorDemos as novaEditorDemos } from '@styles/nova/examples/editor-demos';
import { editorDemos as rheaEditorDemos } from '@styles/rhea/examples/editor-demos';
import { editorDemos as seraEditorDemos } from '@styles/sera/examples/editor-demos';
import { editorDemos as vegaEditorDemos } from '@styles/vega/examples/editor-demos';

import type { PreviewStyle } from './preview-url';

/**
 * Each style's editor demos. `findDemo` imports this module on the first draw of one, and only there: the web export
 * moves a module that two of its lazily loaded chunks share into a chunk every page loads, so every style's editor,
 * and the packages they share, sit behind this one import.
 */
const EDITOR_DEMOS: Readonly<Record<PreviewStyle, Readonly<Record<string, ComponentType>>>> = {
  vega: vegaEditorDemos,
  luma: lumaEditorDemos,
  lyra: lyraEditorDemos,
  maia: maiaEditorDemos,
  mira: miraEditorDemos,
  nova: novaEditorDemos,
  rhea: rheaEditorDemos,
  sera: seraEditorDemos,
};

export { EDITOR_DEMOS };
