import { editorDemoNames } from '@styles/vega/examples';

import { EDITOR_DEMOS } from './editor-demos';

describe('EDITOR_DEMOS', () => {
  it.each(Object.entries(EDITOR_DEMOS))('holds every editor demo the list names, in %s', (_style, demos) => {
    expect(editorDemoNames.length).toBeGreaterThan(0);
    for (const name of editorDemoNames) expect(demos[name]).toEqual(expect.any(Function));
  });
});
