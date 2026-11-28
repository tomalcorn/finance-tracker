import { render, screen } from '@testing-library/react-native';

import { LoadStatus } from '@/components/LoadStatus';

describe('LoadStatus', () => {
  it('says it is loading while the read is under way', async () => {
    await render(<LoadStatus load={{ status: 'pending', error: null }} what="your summary" />);

    expect(screen.getByText('Loading…')).toBeOnTheScreen();
  });

  it('says what could not be loaded, and why', async () => {
    await render(
      <LoadStatus
        load={{ status: 'error', error: new Error('Network down') }}
        what="your summary"
      />,
    );

    expect(screen.getByText('Could not load your summary: Network down')).toBeOnTheScreen();
  });

  it('shows nothing once the rows are in', async () => {
    await render(<LoadStatus load={{ status: 'success', error: null }} what="your summary" />);

    expect(screen.toJSON()).toBeNull();
  });
});
