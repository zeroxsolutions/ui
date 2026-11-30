import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemMedia,
  ItemTitle,
} from '@/registry/bases/base-ui/ui/item';
import { DetailCard, DetailCardIndicator, DetailCardSection } from './detail-card';

afterEach(cleanup);

describe('DetailCard', () => {
  it('renders the composed identity header - media, name, line, id - over the body', () => {
    render(
      <DetailCard>
        <Item size="xs">
          <ItemMedia>
            <span data-testid="logo" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Ada Lovelace</ItemTitle>
            <ItemDescription>Analyst</ItemDescription>
          </ItemContent>
          <ItemFooter>ada@example.com</ItemFooter>
        </Item>
        <div data-testid="body" />
      </DetailCard>,
    );

    expect(screen.getByTestId('logo')).toBeTruthy();
    expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    expect(screen.getByText('Analyst')).toBeTruthy();
    expect(screen.getByText('ada@example.com')).toBeTruthy();
    expect(screen.getByTestId('body')).toBeTruthy();
  });
});

describe('DetailCardSection', () => {
  it('renders the title, value and children it composes', () => {
    render(
      <DetailCardSection>
        <Item size="xs">
          <ItemMedia>
            <DetailCardIndicator />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Time zone</ItemTitle>
          </ItemContent>
          <ItemActions>UTC+1</ItemActions>
        </Item>
        <div data-testid="line" />
      </DetailCardSection>,
    );

    expect(screen.getByText('Time zone')).toBeTruthy();
    expect(screen.getByText('UTC+1')).toBeTruthy();
    expect(screen.getByTestId('line')).toBeTruthy();
  });
});
