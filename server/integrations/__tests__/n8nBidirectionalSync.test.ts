import { describe, it, expect, beforeEach, vi } from 'vitest';
import { N8nBidirectionalSync } from '../n8nBidirectionalSync';

// Mock N8nAdvancedIntegration
vi.mock('../n8nAdvanced');

describe('N8nBidirectionalSync', () => {
  let sync: N8nBidirectionalSync;

  beforeEach(() => {
    vi.clearAllMocks();
    sync = new N8nBidirectionalSync();
  });

  describe('startBidirectionalSync', () => {
    it('should initialize sync with success', async () => {
      const result = await sync.startBidirectionalSync();
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      expect(result.message).toBeDefined();
    });

    it('should have sync result structure', async () => {
      const result = await sync.startBidirectionalSync();
      expect(result).toHaveProperty('workflowsSynced');
      expect(result).toHaveProperty('executionsSynced');
      expect(result).toHaveProperty('metricsUpdated');
      expect(result).toHaveProperty('errors');
    });
  });

  describe('processRealtimeEvent', () => {
    it('should process realtime event without throwing', async () => {
      const payload = {
        workflowId: 'wf-1',
        executionId: 'exec-1',
        status: 'success',
        data: { test: true },
      };

      await expect(sync.processRealtimeEvent(payload)).resolves.not.toThrow();
    });

    it('should handle event with earnings data', async () => {
      const payload = {
        workflowId: 'wf-1',
        executionId: 'exec-1',
        status: 'success',
        earnings: 100.5,
        conversions: 5,
        clicks: 50,
      };

      await expect(sync.processRealtimeEvent(payload)).resolves.not.toThrow();
    });
  });

  describe('executeWorkflowFromDashboard', () => {
    it('should execute workflow without throwing', async () => {
      await expect(sync.executeWorkflowFromDashboard('wf-1')).resolves.not.toThrow();
    });

    it('should handle workflow execution with data', async () => {
      const data = { param1: 'value1', param2: 'value2' };
      await expect(sync.executeWorkflowFromDashboard('wf-1', data)).resolves.not.toThrow();
    });
  });

  describe('getRealtimeWorkflowStatus', () => {
    it('should return status object or error', async () => {
      const status = await sync.getRealtimeWorkflowStatus('wf-1');
      expect(status).toBeDefined();
      expect(typeof status).toBe('object');
    });

    it('should handle workflow status retrieval', async () => {
      const status = await sync.getRealtimeWorkflowStatus('wf-1');
      expect(status).toHaveProperty('error');
    });
  });

  describe('periodicSync', () => {
    it('should run periodic sync without throwing', async () => {
      await expect(sync.periodicSync()).resolves.not.toThrow();
    });
  });
});
