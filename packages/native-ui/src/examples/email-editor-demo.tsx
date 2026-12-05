import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import {
  emailPreset,
  emailProfile,
  type EditorEmailBlock,
  type ProblemKind,
} from '@zeroxsolutions/editor-core/profiles/index';
import { createEmailRenderer } from '@zeroxsolutions/editor-core/template/email/index';
import { DEFAULT_PROFILE_MESSAGES, type ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import { DEFAULT_UPLOAD_MESSAGES } from '@/components/editor/web/editor/document/uploads/upload';
import { DEFAULT_IMAGE_WORDS } from '@/components/editor/web/editor/document/features/image/image-words';

import { EmailEditor, type EmailEditorPreviewInput, type EmailEditorRenderer } from '@/components/editor/email-editor';
import type { NativeUpload } from '@/lib/native-uploads';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Text } from '@/components/ui/text';

/** A shipping notice that greets the customer by name and links to their order and to unsubscribing. */
const EMAIL_PROFILE = emailProfile({
  variables: [
    { name: 'first_name', label: 'First name', type: 'string', sampleValue: 'Lan' },
    { name: 'order_url', label: 'Order link', type: 'url', sampleValue: 'https://example.com/order' },
    // Every send must carry it, and the email does not yet, so the editor lists the problem under it.
    {
      name: 'unsubscribe_url',
      label: 'Unsubscribe link',
      type: 'url',
      sampleValue: 'https://example.com/unsubscribe',
      required: true,
    },
  ],
});

/**
 * The renderer an app composes once, which renders the preview on the device. It is composed at the first render, so
 * a screen that never shows the preview never compiles its stylesheet.
 */
let composed: ReturnType<typeof createEmailRenderer> | null = null;
const EMAIL_RENDERER: EmailEditorRenderer = {
  render: (input) => {
    composed ??= createEmailRenderer();
    return composed.render(input);
  },
};

const LOGO = 'https://ui.zeroxsolutions.com/og/docs/editor/email-editor/image.png';

const PREVIEW_INPUT: EmailEditorPreviewInput = {
  subject: 'Your order has shipped',
  preheader: 'It arrives on Friday.',
  locale: 'en',
  layoutProps: { logo: { url: LOGO, alt: 'ZUI', width: 120 }, footer: ['ZUI'] },
};

const INITIAL: EditorEmailBlock[] = [
  {
    id: 'hero',
    key: 'hero',
    type: 'hero',
    attributes: { align: 'left' },
    content: {
      image: '',
      alt: 'Your parcel',
      heading: 'Your order is on its way',
      text: 'It left our warehouse today.',
      buttonLabel: '',
      buttonHref: '',
    },
  },
  {
    id: 'greeting',
    key: 'greeting',
    type: 'paragraph',
    attributes: {},
    content: { text: 'Hi {{first_name}}, track it from your account.' },
  },
];

/** A closing line the author inserts from the presets. */
const PRESETS = [
  emailPreset(EMAIL_PROFILE, {
    id: 'sign-off',
    label: 'Sign-off',
    description: 'Thanks, and who it is from',
    blocks: [
      { id: null, key: '', type: 'paragraph', attributes: {}, content: { text: 'Thanks for shopping with us,' } },
      { id: null, key: '', type: 'paragraph', attributes: {}, content: { text: 'The ZUI team' } },
    ],
  }),
];

/** What each problem the French host words says. */
const FRENCH_PROBLEMS: Partial<Record<ProblemKind, string>> = {
  'required-variable-not-printed': "Une variable obligatoire n'est pas utilisée",
  'text-empty': 'Ce bloc est vide',
  'link-invalid': 'Ce lien doit commencer par https://, http://, mailto: ou une variable de lien',
};

/** The words a French host hands the editor. */
const FRENCH: Partial<ProfileEditorMessages> = {
  formatting: 'Mise en forme',
  bold: 'Gras',
  italic: 'Italique',
  link: 'Lien',
  undo: 'Annuler',
  redo: 'Rétablir',
  slash: 'Insérer un bloc',
  variable: 'Variable',
  blockSettings: 'Réglages du bloc',
  editTab: 'Modifier',
  previewTab: 'Aperçu',
  emailPreview: "Aperçu de l'e-mail",
  applyLink: 'Appliquer',
  linkPlaceholder: 'Collez un lien',
  imageAddressPlaceholder: "Collez l'adresse d'une image",
  noVariables: 'Aucune variable',
  presets: 'Modèles',
  problem: (problem) => {
    const message = FRENCH_PROBLEMS[problem.kind] ?? DEFAULT_PROFILE_MESSAGES.problem({ ...problem, name: undefined });
    return problem.name === undefined ? message : `${message} : {{${problem.name}}}`;
  },
  imageInvalid: (secure) =>
    secure
      ? "L'image doit se charger en https:// ou par une variable de lien"
      : "L'image doit se charger en https://, http:// ou par une variable de lien",
  imageBlock: { ...DEFAULT_IMAGE_WORDS, edit: 'Modifier', empty: 'Image vide' },
  uploads: {
    ...DEFAULT_UPLOAD_MESSAGES,
    upload: 'Téléverser',
    link: 'Lien',
    chooseFile: 'Choisir un fichier',
    takePhoto: 'Prendre une photo',
    choosePhoto: 'Choisir une photo',
    uploading: (fileName) => `Envoi de ${fileName}`,
    cancel: "Annuler l'envoi",
    retry: 'Réessayer',
    failed: "L'envoi a échoué",
    notAccepted: "Ce type de fichier n'est pas accepté ici",
  },
};

/** Stores a file after a second, reporting ten steps of progress, and answers the address it is read from. */
const SIMULATED_UPLOAD: NativeUpload = (_file, { signal, onProgress }) =>
  new Promise((resolve, reject) => {
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      onProgress(step / 10);
      if (step < 10) return;
      clearInterval(timer);
      resolve({ url: LOGO });
    }, 100);
    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(new Error('The upload was cancelled'));
    });
  });

/**
 * An email editor whose host keeps the blocks in its state and hands back each change `onChange` reports, with a
 * preview rendered on the device, uploads up to 1 MB, and a choice of the host's language.
 */
function EmailEditorDemo(): ReactNode {
  const [blocks, setBlocks] = useState(INITIAL);
  const [language, setLanguage] = useState<'en' | 'fr'>('en');
  const french = language === 'fr';
  return (
    <View className="gap-4">
      <ToggleGroup
        type="single"
        value={language}
        onValueChange={(next) => {
          if (next === 'en' || next === 'fr') setLanguage(next);
        }}
      >
        <ToggleGroupItem value="en" aria-label="English">
          <Text>English</Text>
        </ToggleGroupItem>
        <ToggleGroupItem value="fr" aria-label="Français">
          <Text>Français</Text>
        </ToggleGroupItem>
      </ToggleGroup>
      <EmailEditor
        // The content reads the host's upload words once, so another language opens a new editor.
        key={language}
        profile={EMAIL_PROFILE}
        value={blocks}
        label={french ? "Corps de l'e-mail" : 'Email body'}
        messages={french ? FRENCH : DEFAULT_PROFILE_MESSAGES}
        sender="ZUI"
        renderer={EMAIL_RENDERER}
        previewInput={PREVIEW_INPUT}
        presets={PRESETS}
        upload={SIMULATED_UPLOAD}
        uploadLimits={{ maxBytes: 1_000_000 }}
        onChange={setBlocks}
      />
    </View>
  );
}

export { EmailEditorDemo };
