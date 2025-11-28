import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';

vi.mock('axios');
vi.mock('../db');

import { N8nAdvancedIntegration } from '../n8nAdvanced';

describe('N8nAdvancedIntegration', () => {
  let n8nIntegration: N8nAdvancedIntegration;

  beforeEach(() => {
    vi.clearAllMocks();
    n8nIntegration = new N8nAdvancedIntegration();
  });

  describe('Constructor', () => {
    it('should initialize with correct base URL', () => {
      expect(n8nIntegration['baseUrl']).toBe('http://localhost:5678');
    });

    it('should have API key defined', () => {
      expect(n8nIntegration['apiKey']).toBeDefined();
    });

    it('should have webhook URL defined', () => {
      expect(n8nIntegration['webhookUrl']).toBeDefined();
    });
  });

  describe('validateConnection', () => {
    it('should validate connection to n8n', async () => {
      const mockClient = {
        get: vi.fn().mockResolvedValue({ data: { data: [] } }),
      };

      n8nIntegration['client'] = mockClient as any;

      const result = await n8nIntegration.validateConnection();
      expect(result).toBe(true);
    });

    it('should handle connection errors gracefully', async () => {
      const mockClient = {
        get: vi.fn().mockRejectedValue(new Error('Connection failed')),
      };

      n8nIntegration['client'] = mockClient as any;

      const result = await n8nIntegration.validateConnection();
      expect(result).toBe(false);
    });
  });

  describe('getWorkflows', () => {
    it('should retrieve workflows from n8n', async () => {
      const mockWorkflows = [
        {
          id: 'wf-1',
          name: 'Test Workflow',
          active: true,
          nodes: [],
          connections: {},
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        },
      ];

      const mockClient = {
        get: vi.fn().mockResolvedValue({ data: { data: mockWorkflows } }),
      };

      n8nIntegration['client'] = mockClient as any;

      const workflows = await n8nIntegration.getWorkflows();
      expect(workflows).toHaveLength(1);
      expect(workflows[0].name).toBe('Test Workflow');
    });

    it('should throw error on API failure', async () => {
      const mockClient = {
        get: vi.fn().mockRejectedValue(new Error('API Error')),
      };

      n8nIntegration['client'] = mockClient as any;

      await expect(n8nIntegration.getWorkflows()).rejects.toThrow('API Error');
    });
  });

  describe('getStatistics', () => {
    it('should return n8n statistics with correct counts', async () => {
      const mockWorkflows = [
        {
          id: 'wf-1',
          name: 'Active',
          active: true,
          nodes: [],
          connections: {},
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'wf-2',
          name: 'Inactive',
          active: false,
          nodes: [],
          connections: {},
          createdAt: '',
          updatedAt: '',
        },
      ];

      const mockClient = {
        get: vi.fn().mockResolvedValue({ data: { data: mockWorkflows } }),
      };

      n8nIntegration['client'] = mockClient as any;

      const stats = await n8nIntegration.getStatistics();
      expect(stats.totalWorkflows).toBe(2);
      expect(stats.activeWorkflows).toBe(1);
      expect(stats.inactiveWorkflows).toBe(1);
    });
  });
});
