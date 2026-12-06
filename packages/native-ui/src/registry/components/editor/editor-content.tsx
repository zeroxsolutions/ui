'use dom';

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useDOMImperativeHandle } from 'expo/dom';
import { setFluentEmojiBase } from '@zeroxsolutions/fluent-emoji';
import type { DocJSON, EditorFeature, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  emailProfile,
  smsProfile,
  type EditorEmailBlock,
  type EditorProfile,
} from '@zeroxsolutions/editor-core/profiles/index';
import {
  bridgedUpload,
  hostUploadMessages,
  uploadFileOf,
  type BridgedUpload,
} from '@/components/editor/web/editor/document/uploads/bridged-upload';
import { createContentBridge, type ContentBridge } from '@/components/editor/web/editor/native/content-bridge';
import type { ChromeSource } from '@/components/editor/web/editor/native/chrome-source';
import { profileMessagesOfHost } from '@/components/editor/web/editor/native/host-words';
import type { JSONValue } from '@/components/editor/web/editor/native/protocol';
import { DocumentEditor, DocumentEditorContent } from '@/components/editor/web/editor/document/react/document-editor';
import { DocumentViewer } from '@/components/editor/web/editor/document/react/document-viewer';
import {
  bookmark,
  button,
  callout,
  codeBlock,
  columns,
  embed,
  file,
  image,
  link,
  math,
  media,
  mention,
  mermaid,
  standardKit,
  table,
  tableOfContents,
  toggle,
  toggleHeading,
} from '@/components/editor/web/editor/document/features/index';
import { documentPresets, presetsFeature } from '@/components/editor/web/editor/document/features/presets/index';
import type { BlockUploadOptions } from '@/components/editor/web/editor/document/uploads/upload';
import { EmailEditor, EmailEditorContent } from '@/components/editor/web/editor/profiles/email/email-editor';
import { SmsEditor, SmsEditorContent } from '@/components/editor/web/editor/profiles/sms/sms-editor';
import '@/components/editor/web/content.css';
import type {
  ContentValue,
  EditorContentHandle,
  EditorContentProps,
  StandardFeatureName,
} from '../../lib/editor-bridge';
import { EditorPortalContainerContext } from '../../lib/editor-portal-container';
import { FLUENT_EMOJI_BASE } from '../../lib/fluent-emoji-base';
import { contentBlocks, contentFeatures, contentPresets } from './content-features';

// The web package's default base is an `assets/` folder beside its own module, which a native app's bundle
// does not carry, so a callout's emoji would 404 against the bundle's address.
setFluentEmojiBase(FLUENT_EMOJI_BASE);

/**
 * Each standard feature a host names, built with its default options; a feature whose blocks upload takes the
 * content's upload options, which are empty where the host gave no `upload`.
 */
const STANDARD_FEATURES = {
  standard: () => standardKit(),
  callout: () => callout(),
  toggle: () => toggle(),
  link: () => link(),
  image: (uploads) => image(uploads),
  table: () => table(),
  codeBlock: () => codeBlock(),
  mermaid: () => mermaid(),
  math: () => math(),
  mention: () => mention(),
  embed: () => embed(),
  toggleHeading: () => toggleHeading(),
  button: () => button(),
  columns: () => columns(),
  bookmark: () => bookmark(),
  file: (uploads) => file(uploads),
  media: (uploads) => media(uploads),
  tableOfContents: () => tableOfContents(),
  presets: () => presetsFeature([...documentPresets(), ...contentPresets]),
} as const satisfies Record<StandardFeatureName, (uploads: BlockUploadOptions) => EditorFeature>;

/**
 * The features of the standard names a document holds and the app's own, with the app's presets offered even where
 * the document names no `presets`.
 */
function documentFeatures(names: readonly StandardFeatureName[], uploads: BlockUploadOptions): EditorFeature[] {
  const ownPresets = !names.includes('presets') && contentPresets.length > 0 ? [presetsFeature(contentPresets)] : [];
  return [...names.map((name) => STANDARD_FEATURES[name](uploads)), ...ownPresets, ...contentFeatures];
}

/** `profile` with the app's own blocks added, which `EmailEditor` refuses unless its profile holds each one. */
function withContentBlocks(profile: EditorProfile): EditorProfile {
  const added = contentBlocks.map((definition) => definition.editor);
  if (added.length === 0) return profile;
  return {
    ...profile,
    kinds: [...profile.kinds, ...added.map(({ type }) => type).filter((type) => !profile.kinds.includes(type))],
    blocks: [...(profile.blocks ?? []), ...added],
  };
}

/** The value an email or an SMS shows, and the ready call it was taken at. */
interface AppliedValue {
  value: ContentValue;
  epoch: number;
}

/**
 * The web editor of `kind`, drawn in a DOM component for a native host that draws its chrome. It draws nothing
 * until the host has answered its first ready call, since a WebView starts from the props it was first given.
 * A document opens with `value`; an email or an SMS shows the last `value` that is not an echo, and a viewer
 * shows `value` as it is.
 */
function EditorContent({
  kind,
  value,
  echoOf,
  epoch,
  config,
  style,
  theme,
  onSnapshot,
  onRequest,
  onContentReady,
  onUploadBegin,
  onUploadCancel,
  onOpenLink,
  ref,
}: EditorContentProps): ReactNode {
  const [editor, setEditor] = useState<IEditor | null>(null);
  const [source, setSource] = useState<ChromeSource | null>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null);
  const bridge = useRef<ContentBridge | null>(null);
  const emit = useRef(onSnapshot);
  emit.current = onSnapshot;
  const editorRef = useRef<IEditor | null>(null);
  editorRef.current = editor;
  const uploadCalls = useRef({ onUploadBegin, onUploadCancel });
  uploadCalls.current = { onUploadBegin, onUploadCancel };
  // The host's upload, run on the native side and answered through the handle; none where the host gave no `upload`.
  const [upload] = useState<BridgedUpload | null>(() => {
    if (config.uploads === undefined) return null;
    const bridged = bridgedUpload({
      begin: (id, source) => {
        uploadFileOf(source).then(
          (file) => uploadCalls.current.onUploadBegin?.(id, file),
          () => bridged.settled(id, { error: 'The file could not be read' }),
        );
      },
      cancel: (id) => uploadCalls.current.onUploadCancel?.(id),
    });
    return bridged;
  });
  const [features] = useState(() =>
    documentFeatures(
      config.features ?? [],
      upload === null
        ? {}
        : {
            ...config.uploads,
            upload,
            messages: () => hostUploadMessages(editorRef.current, config.messages?.uploads),
          },
    ),
  );
  // The host's words, its upload status a pasted file's included, which an email reads from its messages.
  const [emailMessages] = useState(() => ({
    ...profileMessagesOfHost(config.messages),
    uploads: hostUploadMessages(() => editorRef.current, config.messages?.uploads),
  }));
  const [smsMessages] = useState(() => profileMessagesOfHost(config.messages));
  const [profile] = useState(() =>
    kind === 'sms' ? (config.profile ?? smsProfile()) : withContentBlocks(config.profile ?? emailProfile()),
  );
  const [applied, setApplied] = useState<AppliedValue>({ value, epoch });
  // Each prop update crosses as new JSON, so only a change of content is a new value.
  if (epoch !== applied.epoch || (echoOf === null && JSON.stringify(value) !== JSON.stringify(applied.value))) {
    setApplied({ value, epoch });
  }

  useDOMImperativeHandle<EditorContentHandle>(
    ref ?? null,
    () => ({
      run: (name: JSONValue, args: JSONValue) => {
        if (typeof name === 'string') bridge.current?.run({ name, args: args ?? undefined });
      },
      uploadProgress: (id: JSONValue, fraction: JSONValue) => {
        upload?.progress(id, fraction);
      },
      uploadSettled: (id: JSONValue, result: JSONValue) => {
        upload?.settled(id, result);
      },
    }),
    [upload],
  );

  useEffect(() => {
    onContentReady();
  }, []);

  useEffect(() => {
    if (editor === null || source === null) return;
    const started = createContentBridge(editor, { source, emit: (snapshot) => emit.current(snapshot) });
    bridge.current = started;
    return () => {
      started.dispose();
      bridge.current = null;
    };
  }, [editor, source]);

  if (epoch === 0) return null;
  const host = { chrome: 'host', onReady: setEditor, onChromeSource: setSource, onChromeRequest: onRequest } as const;
  const styled = theme === 'dark' ? `style-${style} dark` : `style-${style}`;
  // A link of a document nobody edits opens on the device, so the page never navigates away from the content.
  const opensLinks =
    kind === 'viewer' ||
    (kind === 'document' && config.editable === false) ||
    ((kind === 'email' || kind === 'sms') && config.readOnly === true);
  const openLinkTapped = (event: MouseEvent<HTMLDivElement>) => {
    const href = (event.target as Element).closest('a[href]')?.getAttribute('href');
    if (!opensLinks || href === null || href === undefined) return;
    event.preventDefault();
    void onOpenLink?.(href);
  };
  return (
    <div className={styled} onClick={openLinkTapped}>
      <EditorPortalContainerContext value={portalContainer}>
        {kind === 'document' && (
          <DocumentEditor
            key={epoch}
            {...host}
            features={features}
            content={applied.value as DocJSON}
            editable={config.editable}
            blockMenuLabel={config.blockMenuLabel}
            gripLabel={config.gripLabel}
            label={config.label}
          >
            <DocumentEditorContent />
          </DocumentEditor>
        )}
        {kind === 'viewer' && <DocumentViewer doc={value as DocJSON} features={features} />}
        {kind === 'email' && (
          <EmailEditor
            key={epoch}
            {...host}
            profile={profile}
            blocks={contentBlocks}
            features={contentFeatures}
            value={applied.value as EditorEmailBlock[]}
            label={config.label ?? ''}
            readOnly={config.readOnly}
            required={config.required}
            structure={config.structure}
            presets={config.presets}
            messages={emailMessages}
            {...(upload === null ? {} : { upload, uploadLimits: config.uploads })}
          >
            <EmailEditorContent />
          </EmailEditor>
        )}
        {kind === 'sms' && (
          <SmsEditor
            key={epoch}
            {...host}
            profile={profile}
            value={applied.value as string}
            label={config.label ?? ''}
            readOnly={config.readOnly}
            messages={smsMessages}
          >
            <SmsEditorContent />
          </SmsEditor>
        )}
      </EditorPortalContainerContext>
      <div ref={setPortalContainer} className={styled} />
    </div>
  );
}

export default EditorContent;
