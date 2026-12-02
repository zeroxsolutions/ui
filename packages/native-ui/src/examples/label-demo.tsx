import { useRef, type ComponentRef, type ReactNode } from 'react';
import { View, type TextInput } from 'react-native';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function LabelDemo(): ReactNode {
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <View className="gap-2">
      <Label nativeID="label-demo-email" onPress={() => input.current?.focus()}>
        Email
      </Label>
      <Input ref={input} placeholder="you@example.com" aria-label="Email" aria-labelledby="label-demo-email" />
    </View>
  );
}

export { LabelDemo };
