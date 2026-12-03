import { render, screen } from '@testing-library/react-native';
import { createElement } from 'react';
import { demos as novaDemos, editorDemoNames } from '@styles/nova/examples';

import { DemoBoundary } from './demo-boundary';
import { DEMO_NAMES, findDemo } from './find-demo';

/** How many times the editors' chunk has been asked for; the first load fails, as a dropped connection would. */
let mockEditorLoads = 0;

jest.mock('./editor-demos', () => {
  mockEditorLoads += 1;
  if (mockEditorLoads === 1) throw new Error('The editor chunk failed to load');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const { createElement: create } = jest.requireActual<typeof import('react')>('react');
  const EditorDemo = (): ReturnType<typeof create> => create(Text, null, 'The editor demo');
  return { EDITOR_DEMOS: { vega: { 'document-editor-demo': EditorDemo } } };
});

/** The demo `name` of vega, drawn as the preview draws it. */
function drawDemo(name: string): ReturnType<typeof render> {
  const Demo = findDemo('vega', name);
  if (Demo === undefined) throw new Error(`No demo is named ${name}`);
  return render(createElement(DemoBoundary, { name, children: createElement(Demo) }));
}

describe('findDemo', () => {
  it.each(['vega', 'luma', 'lyra', 'maia', 'mira', 'nova', 'rhea', 'sera'] as const)(
    'finds each demo by its name in %s',
    (style) => {
      for (const name of DEMO_NAMES) expect(findDemo(style, name)).toBeDefined();
    },
  );

  it("draws each style's own copy of a demo", () => {
    expect(findDemo('nova', 'button-demo')).toBe(novaDemos['button-demo']);
    expect(findDemo('vega', 'button-demo')).not.toBe(novaDemos['button-demo']);
  });

  it('finds nothing for a name the list lacks', () => {
    expect(findDemo('vega', 'no-such-demo')).toBeUndefined();
  });

  it('finds nothing for a name every object inherits, so a link to it shows the missing demo', () => {
    expect(findDemo('nova', 'constructor')).toBeUndefined();
    expect(findDemo('nova', 'toString')).toBeUndefined();
  });
});

describe('DEMO_NAMES', () => {
  it("lists the demos every style draws, the editors' last", () => {
    expect(DEMO_NAMES).toEqual([...Object.keys(novaDemos), ...editorDemoNames]);
  });
});

describe("an editor's demo", () => {
  it('loads its chunk again on the next draw after a load failed', async () => {
    const first = await drawDemo('document-editor-demo');
    expect(await screen.findByText('The editor chunk failed to load')).toBeOnTheScreen();
    first.unmount();

    await drawDemo('document-editor-demo');
    expect(await screen.findByText('The editor demo')).toBeOnTheScreen();
  });
});
