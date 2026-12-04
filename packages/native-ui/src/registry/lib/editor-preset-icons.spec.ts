import { emailProfile } from '@zeroxsolutions/editor-core/profiles/index';
import {
  documentPresets,
  emailPresets,
} from '@/components/editor/web/editor/document/features/presets/library-presets';
import { EDITOR_PRESET_ICONS } from './editor-preset-icons';

describe('EDITOR_PRESET_ICONS', () => {
  it("draws an icon of its own for every preset of the web's library", () => {
    const ids = [...documentPresets(), ...emailPresets(emailProfile({ variables: [] }))].map(({ id }) => id);

    expect(ids).toEqual(expect.arrayContaining(['two-columns', 'hero']));
    expect(ids.filter((id) => !Object.hasOwn(EDITOR_PRESET_ICONS, id))).toEqual([]);
  });
});
