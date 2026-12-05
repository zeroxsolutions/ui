import { isHiddenFromAccessibility, render, screen } from '@testing-library/react-native';
import { Item, ItemActions, ItemContent, ItemDescription, ItemFooter, ItemTitle } from '../../ui/item';
import { Text } from '../../ui/text';
import { DetailCard, DetailCardIndicator, DetailCardSection } from './detail-card';

describe('DetailCard', () => {
  it('draws the composed identity header and its sections', async () => {
    await render(
      <DetailCard>
        <Item size="xs">
          <ItemContent>
            <ItemTitle>Ada Lovelace</ItemTitle>
            <ItemDescription>Analyst</ItemDescription>
          </ItemContent>
          <ItemFooter>
            <Text>ada@example.com</Text>
          </ItemFooter>
        </Item>
        <DetailCardSection>
          <Item size="xs">
            <ItemContent>
              <ItemTitle>Time zone</ItemTitle>
            </ItemContent>
            <ItemActions>
              <Text>UTC+1</Text>
            </ItemActions>
          </Item>
        </DetailCardSection>
      </DetailCard>,
    );

    for (const text of ['Ada Lovelace', 'Analyst', 'ada@example.com', 'Time zone', 'UTC+1']) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
  });
});

describe('DetailCardIndicator', () => {
  it('is hidden from a screen reader', async () => {
    await render(<DetailCardIndicator testID="bar" />);

    expect(isHiddenFromAccessibility(screen.getByTestId('bar', { includeHiddenElements: true }))).toBe(true);
  });
});
