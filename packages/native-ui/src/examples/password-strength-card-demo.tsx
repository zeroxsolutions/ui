import type { ReactNode } from 'react';

import {
  PasswordStrengthCard,
  PasswordStrengthCardMeter,
  PasswordStrengthCardRequirement,
  PasswordStrengthCardRequirements,
} from '@/components/feedback/password-strength-card';

function PasswordStrengthCardDemo(): ReactNode {
  return (
    <PasswordStrengthCard strength="fair">
      <PasswordStrengthCardMeter valueText="Fair">Password strength</PasswordStrengthCardMeter>
      <PasswordStrengthCardRequirements>
        <PasswordStrengthCardRequirement met>At least 15 characters</PasswordStrengthCardRequirement>
        <PasswordStrengthCardRequirement>Not your name or email</PasswordStrengthCardRequirement>
      </PasswordStrengthCardRequirements>
    </PasswordStrengthCard>
  );
}

export { PasswordStrengthCardDemo };
