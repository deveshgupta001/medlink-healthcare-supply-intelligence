import {fireEvent, render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {axe} from 'jest-axe';
import {describe, expect, it, vi} from 'vitest';
import App from '../App';

describe('MedLink Application Integration & WCAG Accessibility', () => {
  it('renders benchmark Facility A/B/C Medicine X scenario and executes transfer proposal approval cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Verify critical stockout indicator for Medicine X at Facility A
    expect(screen.getAllByText(/Medicine X · Amoxicillin 500mg/i).length).toBeGreaterThanOrEqual(1);

    // Navigate to Redistribution Hub tab
    const redistributionTab = screen.getByRole('tab', {name: /Redistribution Hub/i});
    await user.click(redistributionTab);

    // Find the Medicine X proposal card and click Generate & Approve Transfer Proposal
    const approveButtons = screen.getAllByRole('button', {
      name: /Generate & Approve Transfer Proposal/i,
    });
    expect(approveButtons.length).toBeGreaterThan(0);

    // Medicine X Fac B -> Fac A has highest priority score and appears first
    await user.click(approveButtons[0]);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Approve Stock Redistribution Proposal/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Medicine X · Amoxicillin 500mg/i)).toBeInTheDocument();

    const confirmBtn = within(dialog).getByRole('button', {
      name: /Confirm & Execute Transfer/i,
    });
    await user.click(confirmBtn);

    // Verify polite live banner confirms transfer execution and audit log records it
    expect(screen.getByText(/Transfer approved by Chief Pharmacist/i)).toBeInTheDocument();
    const auditRows = screen.getAllByRole('row');
    expect(
      auditRows.some(
        (r) =>
          r.textContent?.includes('Medicine X') && r.textContent?.includes('Facility B → Facility A'),
      ),
    ).toBe(true);

    // Return to Overview & Inventory and verify Facility A Medicine X stock increased above 5 units
    await user.click(screen.getByRole('tab', {name: /Overview & Inventory/i}));
    const rows = screen.getAllByRole('row');
    const medXFacARow = rows.find(
      (row) =>
        row.textContent?.includes('AMX-2026-041') && row.textContent?.includes('Facility A'),
    );
    expect(medXFacARow).toBeDefined();
    expect(medXFacARow?.textContent).not.toContain('4.0d');

    // Reset simulation restores Facility A Medicine X back to 5 units (4.0d)
    await user.click(screen.getByRole('button', {name: /Reset Simulation/i}));
    const resetRows = screen.getAllByRole('row');
    const resetMedXRow = resetRows.find(
      (row) =>
        row.textContent?.includes('AMX-2026-041') && row.textContent?.includes('Facility A'),
    );
    expect(resetMedXRow?.textContent).toContain('4.0d');
  });

  it('recalculates burn rates on demand surge simulation and supports keyboard tab navigation', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Trigger +100% demand surge -> Facility A Medicine X drops from 4.0d to 2.0d
    const surgeSlider = screen.getByLabelText(/Demand Surge/i);
    fireEvent.change(surgeSlider, {target: {value: '100'}});

    const rows = screen.getAllByRole('row');
    const medXRow = rows.find(
      (row) =>
        row.textContent?.includes('AMX-2026-041') && row.textContent?.includes('Facility A'),
    );
    expect(medXRow?.textContent).toContain('2.0d');

    // Keyboard ArrowRight / End / Home navigation on tabs
    const overviewTab = screen.getByRole('tab', {name: /Overview & Inventory/i});
    overviewTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', {name: /Expiry Intelligence/i})).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', {name: /AI Decision Intelligence/i})).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.keyboard('{Home}');
    expect(overviewTab).toHaveAttribute('aria-selected', 'true');
  });

  it('validates invalid inventory submissions inside the accessible modal', async () => {
    const user = userEvent.setup();
    const {container} = render(<App />);

    await user.click(screen.getByRole('button', {name: /Add \/ Update Stock/i}));
    const dialog = screen.getByRole('dialog');

    // Verify modal passes automated axe checks
    expect(await axe(container)).toHaveNoViolations();

    const stockInput = within(dialog).getByLabelText(/Current Stock \(Units\)/i);
    await user.clear(stockInput);

    // Submitting blank numeric field must fail validation instead of coercing to 0
    await user.click(within(dialog).getByRole('button', {name: /Save Inventory Record/i}));
    expect(
      within(dialog).getByText(/Current stock must be between 0 and 100,000 units/i),
    ).toBeInTheDocument();

    await user.type(stockInput, '-10');
    await user.click(within(dialog).getByRole('button', {name: /Save Inventory Record/i}));
    expect(
      within(dialog).getByText(/Current stock must be between 0 and 100,000 units/i),
    ).toBeInTheDocument();

    // Escape key closes modal
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('passes automated axe accessibility checks across all primary operational tabs and transfer modal with zero violations', async () => {
    const user = userEvent.setup();
    const {container} = render(<App />);

    expect(await axe(container)).toHaveNoViolations();

    const tabNames = [
      /Expiry Intelligence/i,
      /Redistribution Hub/i,
      /Procurement Planner/i,
      /AI Decision Intelligence/i,
    ];

    for (const tabName of tabNames) {
      await user.click(screen.getByRole('tab', {name: tabName}));
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    }

    // Also audit the Transfer Approval modal
    await user.click(screen.getByRole('tab', {name: /Redistribution Hub/i}));
    const approveBtn = screen.getAllByRole('button', {
      name: /Generate & Approve Transfer Proposal/i,
    })[0];
    await user.click(approveBtn);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('auto-generates Executive AI Supply-Chain Briefing on load and gracefully falls back when backend API is unavailable', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, {status: 404}));

    try {
      render(<App />);
      await user.click(screen.getByRole('tab', {name: /AI Decision Intelligence/i}));

      // Immediate rich executive briefing appears without error state
      expect(screen.getByText(/Executive Summary/i)).toBeInTheDocument();
      expect(screen.getByText(/Top Priority Actions/i)).toBeInTheDocument();
      expect(screen.getByText(/Secondary Risk Watchout/i)).toBeInTheDocument();
      expect(screen.queryByText(/AI Briefing Unavailable/i)).not.toBeInTheDocument();

      // Clicking Regenerate Briefing remains error-free on static hosting
      await user.click(screen.getByRole('button', {name: /Regenerate Briefing/i}));
      expect(screen.queryByText(/AI Briefing Unavailable/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Executive Summary/i)).toBeInTheDocument();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
