import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { emailPreset, emailProfile, type ProblemKind } from '@zeroxsolutions/editor-core/profiles/index';
import { createEmailRenderer } from '@zeroxsolutions/editor-core/template/email/index';
import { DEFAULT_PROFILE_MESSAGES, type ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import { DEFAULT_UPLOAD_MESSAGES } from '@/components/editor/web/editor/document/uploads/upload';
import { DEFAULT_IMAGE_WORDS } from '@/components/editor/web/editor/document/features/image/image-words';
import type { EditorPresetsPanelMessages } from '@/components/editor/web/editor/document/features/presets/editor-presets-panel-messages';

import { EmailEditor, type EmailEditorPreviewInput, type EmailEditorRenderer } from '@/components/editor/email-editor';
import type { NativeUpload } from '@/lib/native-uploads';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Text } from '@/components/ui/text';
import {
  emailEditorDemoBlocks,
  emailEditorDemoCss,
  emailEditorDemoPreviewInput,
  emailEditorDemoTheme,
  emailEditorDemoVariables,
} from '@/examples/email-editor-demo.content';

/**
 * The welcome email's variables and blocks, as the web demo holds them, and one more required variable that no block
 * prints, so the editor lists the problem under it.
 */
const EMAIL_PROFILE = emailProfile({
  variables: [
    ...emailEditorDemoVariables,
    { name: 'promo_code', label: 'Promo code', type: 'string', sampleValue: 'WELCOME', required: true },
  ],
});

/**
 * The renderer an app composes once, which renders the preview on the device. It is composed at the first render, so
 * a screen that never shows the preview never compiles its stylesheet.
 */
let composed: ReturnType<typeof createEmailRenderer> | null = null;
const EMAIL_RENDERER: EmailEditorRenderer = {
  render: (input) => {
    composed ??= createEmailRenderer({ theme: emailEditorDemoTheme, css: emailEditorDemoCss });
    return composed.render(input);
  },
};

const LOGO = 'https://ui.zeroxsolutions.com/og/docs/editor/email-editor/image.png';

/** The web demo's preview input, with a logo the device loads from the site, which draws no `data:` address. */
const PREVIEW_INPUT: EmailEditorPreviewInput = {
  ...emailEditorDemoPreviewInput,
  layoutProps: { logo: { url: LOGO, alt: 'ZUI', width: 120 }, footer: ['ZUI'] },
};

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

/** The words a French host hands the presets panel the editor opens. */
const FRENCH_PRESETS_PANEL: EditorPresetsPanelMessages = {
  title: 'Modèles',
  search: 'Chercher un modèle',
  empty: 'Aucun modèle ne va ici',
  notAtCaret: 'Ne va pas où le toucher le pose ; glissez-le à un endroit qui le prend',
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
  const [blocks, setBlocks] = useState(emailEditorDemoBlocks);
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
      <Text>
        {french
          ? "Le profil exige un code promo qu'aucun bloc n'affiche encore : l'éditeur s'ouvre sur ce problème."
          : 'The profile requires a promo code that no block prints yet, so the editor opens on that problem.'}
      </Text>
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
        presetsPanelMessages={french ? FRENCH_PRESETS_PANEL : undefined}
        upload={SIMULATED_UPLOAD}
        uploadLimits={{ maxBytes: 1_000_000 }}
        onChange={setBlocks}
      />
    </View>
  );
}

export { EmailEditorDemo };
