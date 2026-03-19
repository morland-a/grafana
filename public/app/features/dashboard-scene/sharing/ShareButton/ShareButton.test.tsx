import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { selectors as e2eSelectors } from '@grafana/e2e-selectors';
import { SceneTimeRange, VizPanel } from '@grafana/scenes';

import { DashboardScene } from '../../scene/DashboardScene';
import { DefaultGridLayoutManager } from '../../scene/layout-default/DefaultGridLayoutManager';

import ShareButton from './ShareButton';

const buildShareUrlMock = jest.fn();
jest.mock('./utils', () => ({
  ...jest.requireActual('./utils'),
  buildShareUrl: () => buildShareUrlMock(),
}));

const selector = e2eSelectors.pages.Dashboard.DashNav.newShareButton;
describe('ShareButton', () => {
  beforeEach(() => {
    buildShareUrlMock.mockReset();
  });

  it('should render share link button and menu', async () => {
    setup();

    expect(await screen.findByTestId(selector.shareLink)).toBeInTheDocument();
    expect(await screen.findByTestId(selector.arrowMenu)).toBeInTheDocument();
  });

  it('should render menu when arrow button clicked', async () => {
    setup();

    const arrowMenu = await screen.findByTestId(selector.arrowMenu);
    await userEvent.click(arrowMenu);

    expect(await screen.findByTestId(selector.menu.container)).toBeInTheDocument();
  });

  it('should show loading state while share URL is being built', async () => {
    let resolveShare: () => void;
    buildShareUrlMock.mockReturnValue(new Promise<void>((resolve) => (resolveShare = resolve)));

    setup();

    const shareButton = await screen.findByTestId(selector.shareLink);

    await userEvent.click(shareButton);

    expect(shareButton).toHaveAttribute('aria-disabled', 'true');

    await act(async () => resolveShare!());

    expect(shareButton).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('should allow retry after share URL creation fails', async () => {
    buildShareUrlMock.mockRejectedValueOnce(new Error('Service unavailable'));
    buildShareUrlMock.mockResolvedValueOnce(undefined);

    setup();

    const shareButton = await screen.findByTestId(selector.shareLink);

    // First click — fails
    await userEvent.click(shareButton);

    // Button should be re-enabled after failure
    expect(shareButton).not.toHaveAttribute('aria-disabled', 'true');

    // Second click — succeeds (no error thrown)
    await userEvent.click(shareButton);

    expect(buildShareUrlMock).toHaveBeenCalledTimes(2);
  });
});

function setup() {
  const panel = new VizPanel({
    title: 'Panel A',
    pluginId: 'table',
    key: 'panel-12',
  });

  const dashboard = new DashboardScene({
    title: 'hello',
    uid: 'dash-1',
    $timeRange: new SceneTimeRange({}),
    body: DefaultGridLayoutManager.fromVizPanels([panel]),
  });

  render(<ShareButton dashboard={dashboard} />);
}
