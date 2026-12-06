import { render, screen } from '@testing-library/react-native';
import { Button } from '../../ui/button';
import { Text } from '../../ui/text';
import {
  ScrollableList,
  ScrollableListAction,
  ScrollableListContent,
  ScrollableListHeader,
  ScrollableListTitle,
} from './scrollable-list';

describe('ScrollableList', () => {
  it('announces its title as a heading, over the controls and the rows composed in it and no control of its own', async () => {
    await render(
      <ScrollableList>
        <ScrollableListHeader>
          <ScrollableListTitle>Invoices</ScrollableListTitle>
          <ScrollableListAction>
            <Button>
              <Text>Export</Text>
            </Button>
          </ScrollableListAction>
        </ScrollableListHeader>
        <ScrollableListContent>
          <Text>Invoice 1</Text>
          <Text>Invoice 2</Text>
        </ScrollableListContent>
      </ScrollableList>,
    );

    expect(screen.getByRole('heading', { name: 'Invoices' })).toBeOnTheScreen();
    expect(screen.getAllByText(/^Invoice \d$/).map((row) => row.props.children)).toEqual(['Invoice 1', 'Invoice 2']);
    expect(screen.getAllByRole('button')).toEqual([screen.getByRole('button', { name: 'Export' })]);
  });
});
