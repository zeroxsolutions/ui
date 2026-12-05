import { render } from '@testing-library/react-native';
import { Linking } from 'react-native';
import type { DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import type { EditorContentProps } from '../../lib/editor-bridge';
import { DocumentViewer } from './document-viewer';

/** What the fake content was last given. */
const mockContent: { props: EditorContentProps | null } = { props: null };

// Jest draws a DOM component as a WebView with no page in it; the fake stands where the content's page would.
jest.mock('./editor-content', () => ({
  __esModule: true,
  default: function FakeEditorContent(props: EditorContentProps): null {
    mockContent.props = props;
    return null;
  },
}));

const DOC: DocJSON = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }],
};

let openURL: jest.SpyInstance;

beforeEach(() => {
  mockContent.props = null;
  openURL = jest.spyOn(Linking, 'openURL').mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('DocumentViewer', () => {
  it('draws the document through the content as a viewer', async () => {
    await render(<DocumentViewer doc={DOC} features={['standard']} forcedMode="dark" />);

    expect(mockContent.props?.kind).toBe('viewer');
    expect(mockContent.props?.value).toBe(DOC);
    expect(mockContent.props?.config.features).toEqual(['standard']);
    expect(mockContent.props?.theme).toBe('dark');
  });

  // The content's own catch of a tap is drawn in a DOM component; native-preview-e2e taps a link on the export.
  it('a link the content reports tapped opens through Linking', async () => {
    await render(<DocumentViewer doc={DOC} />);

    await mockContent.props?.onOpenLink?.('https://example.com/page');

    expect(openURL).toHaveBeenCalledWith('https://example.com/page');
  });

  it.each(['javascript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,hi', '/relative', 'file:///etc/passwd'])(
    'does not open %j, which is not an http, https, mailto or tel address',
    async (href) => {
      await render(<DocumentViewer doc={DOC} />);

      await mockContent.props?.onOpenLink?.(href);

      expect(openURL).not.toHaveBeenCalled();
    },
  );

  it.each(['mailto:a@example.com', 'tel:+123456', 'http://example.com'])('opens %j', async (href) => {
    await render(<DocumentViewer doc={DOC} />);

    await mockContent.props?.onOpenLink?.(href);

    expect(openURL).toHaveBeenCalledWith(href);
  });
});
