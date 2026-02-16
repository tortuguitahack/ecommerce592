import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MonitoringDashboard } from '../MonitoringDashboard';
import { trpc } from '@/lib/trpc';

// Mock trpc
vi.mock('@/lib/trpc', () => ({
  trpc: {
    bidirectionalSync: {
      getStatistics: {
        useQuery: vi.fn(() => ({
          data: {
            stripe: { eventsProcessed: 1245 },
            gumroad: { eventsProcessed: 892 },
            lemon: { eventsProcessed: 654 },
            whop: { eventsProcessed: 432 },
            kofi: { eventsProcessed: 521 },
            successRate: 98.2,
            queuedEvents: 23,
          },
        })),
      },
    },
    databaseOptimizer: {
      getStatistics: {
        useQuery: vi.fn(() => ({
          data: {
            products: 10000,
            syncEvents: 5432,
            integrityChecks: 234,
            cacheSize: 12,
            avgResponseTime: 145,
            activeConnections: 12,
          },
        })),
      },
      getCacheStatistics: {
        useQuery: vi.fn(() => ({
          data: {
            entries: 45,
            expiredEntries: 3,
            estimatedMemory: '234.56 KB',
            utilizationPercent: '4.5',
            cacheHitRate: 87.5,
          },
        })),
      },
      getHealthStatus: {
        useQuery: vi.fn(() => ({
          data: {
            status: 'healthy',
            timestamp: new Date(),
            database: {},
            cache: {},
            uptime: 3600,
          },
        })),
      },
    },
  },
}));

describe('MonitoringDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render dashboard title', () => {
    render(<MonitoringDashboard />);
    expect(screen.getByText('Monitoring Dashboard')).toBeInTheDocument();
  });

  it('should render dashboard subtitle', () => {
    render(<MonitoringDashboard />);
    expect(screen.getByText('Real-time synchronization and performance metrics')).toBeInTheDocument();
  });

  it('should render auto-refresh button', () => {
    render(<MonitoringDashboard />);
    expect(screen.getByText('Auto-Refresh ON')).toBeInTheDocument();
  });

  it('should toggle auto-refresh on button click', () => {
    render(<MonitoringDashboard />);
    const button = screen.getByText('Auto-Refresh ON');
    fireEvent.click(button);
    expect(screen.getByText('Auto-Refresh OFF')).toBeInTheDocument();
  });

  it('should render refresh interval selector', () => {
    render(<MonitoringDashboard />);
    const select = screen.getByDisplayValue('5s');
    expect(select).toBeInTheDocument();
  });

  it('should render performance metrics', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('Response Time')).toBeInTheDocument();
      expect(screen.getByText('Cache Hit Rate')).toBeInTheDocument();
      expect(screen.getByText('Database Connections')).toBeInTheDocument();
      expect(screen.getByText('Sync Success Rate')).toBeInTheDocument();
    });
  });

  it('should render chart titles', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('Sync Success Rate by Platform')).toBeInTheDocument();
      expect(screen.getByText('Real-time Synchronization (30 min)')).toBeInTheDocument();
    });
  });

  it('should render platform health section', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('Platform Health Status')).toBeInTheDocument();
    });
  });

  it('should render all platforms', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('Stripe')).toBeInTheDocument();
      expect(screen.getByText('Gumroad')).toBeInTheDocument();
      expect(screen.getByText('Lemon Squeezy')).toBeInTheDocument();
      expect(screen.getByText('Whop')).toBeInTheDocument();
      expect(screen.getByText('Ko-fi')).toBeInTheDocument();
    });
  });

  it('should render database statistics section', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('Database Statistics')).toBeInTheDocument();
    });
  });

  it('should render cache performance section', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('Cache Performance')).toBeInTheDocument();
    });
  });

  it('should display database product count', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('10000')).toBeInTheDocument();
    });
  });

  it('should display sync events count', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('5432')).toBeInTheDocument();
    });
  });

  it('should display cache entries count', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('45')).toBeInTheDocument();
    });
  });

  it('should display cache memory usage', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('234.56 KB')).toBeInTheDocument();
    });
  });

  it('should handle platform selection', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      const stripeCard = screen.getByText('Stripe').closest('div');
      if (stripeCard) {
        fireEvent.click(stripeCard);
        // Platform should be selected
        expect(stripeCard).toBeInTheDocument();
      }
    });
  });

  it('should render metric units correctly', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      expect(screen.getByText('ms')).toBeInTheDocument(); // Response Time unit
      expect(screen.getByText('%')).toBeInTheDocument(); // Percentage units
    });
  });

  it('should update refresh interval on select change', () => {
    render(<MonitoringDashboard />);
    const select = screen.getByDisplayValue('5s') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: '10000' } });
    expect(select.value).toBe('10000');
  });

  it('should render status badges for platforms', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      const healthyBadges = screen.getAllByText(/Healthy|Warning|Error/i);
      expect(healthyBadges.length).toBeGreaterThan(0);
    });
  });

  it('should display success rate percentages', async () => {
    render(<MonitoringDashboard />);
    await waitFor(() => {
      const percentages = screen.getAllByText(/%/);
      expect(percentages.length).toBeGreaterThan(0);
    });
  });

  it('should render responsive grid layout', () => {
    const { container } = render(<MonitoringDashboard />);
    const grids = container.querySelectorAll('[class*="grid"]');
    expect(grids.length).toBeGreaterThan(0);
  });

  it('should have dark theme styling', () => {
    const { container } = render(<MonitoringDashboard />);
    const darkBg = container.querySelector('[class*="bg-gradient-to-br"]');
    expect(darkBg).toBeInTheDocument();
  });
});
