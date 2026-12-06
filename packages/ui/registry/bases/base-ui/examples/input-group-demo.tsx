import { ArrowUp, Search } from 'lucide-react';
import type { ReactNode } from 'react';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '@/registry/bases/base-ui/ui/input-group';

/** A website field between a prefix and a copy button, a search field, and a message box with a send button below. */
function InputGroupDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput placeholder="example.com" aria-label="Website" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton>Copy</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput placeholder="Search" aria-label="Search" />
      </InputGroup>
      <InputGroup>
        <InputGroupTextarea placeholder="Ask, search or chat..." aria-label="Message" />
        <InputGroupAddon align="block-end">
          <InputGroupText>52% used</InputGroupText>
          <span className="ms-auto">
            <InputGroupButton variant="default" size="icon-xs" aria-label="Send">
              <ArrowUp />
            </InputGroupButton>
          </span>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

export { InputGroupDemo };
