import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShareEventButton } from '@/features/events/components/ShareEventButton';

const event = { id: 'festival-jazz-a7c2', name: 'Festival de Jazz' };
const expectedUrl = `${window.location.origin}/eventos/${event.id}`;

describe('ShareEventButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls navigator.share with the event title and url when it is available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });

    const user = userEvent.setup();
    render(<ShareEventButton event={event} />);
    await user.click(screen.getByRole('button', { name: 'Compartir' }));

    expect(share).toHaveBeenCalledWith({ title: event.name, url: expectedUrl });
  });

  it('copies the link and shows a confirmation when Web Share is not available', async () => {
    // user-event installs its own navigator.clipboard stub inside setup() — call
    // it first, then spy on the method it installs, instead of replacing
    // navigator.clipboard ourselves (setup() would just overwrite it again).
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    render(<ShareEventButton event={event} />);
    await user.click(screen.getByRole('button', { name: 'Compartir' }));

    expect(writeText).toHaveBeenCalledWith(expectedUrl);
    expect(await screen.findByText('Link copiado')).toBeInTheDocument();
  });

  it('does nothing when the person cancels the native share sheet', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError'));
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });

    const user = userEvent.setup();
    render(<ShareEventButton event={event} />);
    await user.click(screen.getByRole('button', { name: 'Compartir' }));

    expect(await screen.findByText('Compartir')).toBeInTheDocument();
  });
});
