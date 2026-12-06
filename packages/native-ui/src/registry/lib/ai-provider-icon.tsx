import { resolveAiProviderMark } from '@zeroxsolutions/icons/ai-provider-mappings';
import { Sparkle } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { BrandMark } from './brand-mark';
import { useChartTheme } from './chart-theme';

/** Which form of the provider's mark to draw. */
type AiProviderIconType = 'color' | 'mono' | 'avatar' | 'combine';

interface AiProviderIconProps {
  /** The provider key to resolve, case-insensitively, such as `openai`, `claude-code` or `bfl`. */
  provider: string;
  /** Size in pixels; defaults to 24. */
  size?: number;
  /** Defaults to `'color'`, which falls to `mono` where the mark ships no colour file. */
  type?: AiProviderIconType;
  /** The avatar's outline when `type` is `avatar`; defaults to `'circle'`. */
  shape?: 'circle' | 'square';
  /** The icon's name for a screen reader. Omit it where text beside the icon names the provider, which hides it. */
  label?: string;
}

/**
 * An AI provider's brand mark from its key, through {@link BrandMark}, which falls back along its own chain; a key
 * that resolves to no mark draws a neutral sparkle in the foreground colour.
 */
function AiProviderIcon({ provider, size = 24, type = 'color', shape, label }: AiProviderIconProps): ReactNode {
  const { themeColor } = useChartTheme();
  const mark = resolveAiProviderMark(provider);
  if (mark) return <BrandMark name={mark} variant={type} size={size} shape={shape} label={label} />;
  return (
    <View
      style={{ width: size, height: size }}
      {...(label ? { accessible: true, role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true })}
    >
      <Sparkle size={size} color={themeColor('--foreground')} />
    </View>
  );
}

export { AiProviderIcon };
export type { AiProviderIconProps, AiProviderIconType };
