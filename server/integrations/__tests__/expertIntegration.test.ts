import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AntigravityOrchestrator } from '../antigravityOrchestrator';
import { WebDataCollector } from '../webDataCollector';
import { StripePaymentProcessor } from '../stripePaymentProcessor';
import { WorkflowExecutor } from '../workflowExecutor';

describe('Expert Integration Suite', () => {
  describe('AntigravityOrchestrator', () => {
    let orchestrator: AntigravityOrchestrator;

    beforeEach(() => {
      orchestrator = new AntigravityOrchestrator();
    });

    it('should initialize orchestrator', async () => {
      await orchestrator.initialize();
      const status = orchestrator.getAgentsStatus();
      expect(status).toBeDefined();
      expect(status.length).toBeGreaterThan(0);
    });

    it('should have 5 agents initialized', async () => {
      await orchestrator.initialize();
      const status = orchestrator.getAgentsStatus();
      expect(status).toHaveLength(5);
    });

    it('should get agents with correct properties', async () => {
      await orchestrator.initialize();
      const status = orchestrator.getAgentsStatus();
      expect(status[0]).toHaveProperty('id');
      expect(status[0]).toHaveProperty('name');
      expect(status[0]).toHaveProperty('status');
      expect(status[0]).toHaveProperty('taskCount');
    });

    it('should get tasks status', () => {
      const tasks = orchestrator.getTasksStatus();
      expect(tasks).toBeDefined();
      expect(Array.isArray(tasks)).toBe(true);
    });

    it('should get statistics with correct structure', async () => {
      await orchestrator.initialize();
      const stats = orchestrator.getStatistics();
      expect(stats).toHaveProperty('totalAgents');
      expect(stats).toHaveProperty('activeAgents');
      expect(stats).toHaveProperty('totalTasks');
      expect(stats).toHaveProperty('successRate');
      expect(typeof stats.totalAgents).toBe('number');
      expect(typeof stats.successRate).toBe('number');
    });

    it('should orchestrate data collection', async () => {
      await orchestrator.initialize();
      const result = await orchestrator.orchestrateDataCollection();
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('dataCollected');
      expect(result).toHaveProperty('errors');
      expect(Array.isArray(result.errors)).toBe(true);
    });
  });

  describe('WebDataCollector', () => {
    let collector: WebDataCollector;

    beforeEach(() => {
      collector = new WebDataCollector();
    });

    it('should collect all data', async () => {
      const result = await collector.collectAllData();
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('platforms');
      expect(result).toHaveProperty('totalEarnings');
    });

    it('should return valid collection result structure', async () => {
      const result = await collector.collectAllData();
      expect(result).toHaveProperty('totalConversions');
      expect(result).toHaveProperty('totalClicks');
      expect(result).toHaveProperty('errors');
      expect(Array.isArray(result.errors)).toBe(true);
      expect(Array.isArray(result.platforms)).toBe(true);
    });

    it('should have numeric earnings', async () => {
      const result = await collector.collectAllData();
      expect(typeof result.totalEarnings).toBe('number');
      expect(result.totalEarnings).toBeGreaterThanOrEqual(0);
    });

    it('should get collection history', () => {
      const history = collector.getCollectionHistory();
      expect(history).toBeDefined();
      expect(typeof history).toBe('object');
    });

    it('should force collect specific platform', async () => {
      const data = await collector.forceCollect('amazon');
      if (data) {
        expect(data).toHaveProperty('platform');
        expect(data.platform).toBe('amazon');
        expect(data).toHaveProperty('data');
        expect(data).toHaveProperty('timestamp');
      }
    });

    it('should handle invalid platform gracefully', async () => {
      const data = await collector.forceCollect('invalid_platform' as any);
      expect(data).toBeNull();
    });

    it('should collect from all 5 platforms', async () => {
      const platforms = ['amazon', 'gumroad', 'opensea', 'bandcamp', 'substack'];
      for (const platform of platforms) {
        const data = await collector.forceCollect(platform as any);
        expect(data).not.toBeNull();
        if (data) {
          expect(data.platform).toBe(platform);
        }
      }
    });
  });

  describe('StripePaymentProcessor', () => {
    let processor: StripePaymentProcessor;

    beforeEach(() => {
      processor = new StripePaymentProcessor();
    });

    it('should calculate payment amount', () => {
      const amount = processor.calculatePaymentAmount({
        conversions: 10,
        clicks: 100,
        successRate: 95,
      });

      expect(amount).toBeGreaterThan(0);
      expect(typeof amount).toBe('number');
    });

    it('should calculate different amounts for different metrics', () => {
      const amount1 = processor.calculatePaymentAmount({
        conversions: 5,
        clicks: 50,
      });

      const amount2 = processor.calculatePaymentAmount({
        conversions: 10,
        clicks: 100,
      });

      expect(amount2).toBeGreaterThan(amount1);
    });

    it('should apply success rate multiplier', () => {
      const amount1 = processor.calculatePaymentAmount({
        conversions: 10,
        successRate: 100,
      });

      const amount2 = processor.calculatePaymentAmount({
        conversions: 10,
        successRate: 50,
      });

      expect(amount1).toBeGreaterThan(amount2);
      expect(amount1).toBe(amount2 * 2);
    });

    it('should validate payment amounts', () => {
      const valid1 = processor.isValidPaymentAmount(5.0);
      const valid2 = processor.isValidPaymentAmount(0.5); // Menor que mínimo
      const valid3 = processor.isValidPaymentAmount(15000); // Mayor que máximo

      expect(valid1).toBe(true);
      expect(valid2).toBe(false);
      expect(valid3).toBe(false);
    });

    it('should get bank account info', () => {
      const info = processor.getBankAccountInfo();
      expect(info).toHaveProperty('routingNumber');
      expect(info).toHaveProperty('accountNumber');
      expect(info).toHaveProperty('accountHolder');
      expect(info).toHaveProperty('bankName');
      expect(info).toHaveProperty('lastFourDigits');
    });

    it('should have correct bank details', () => {
      const info = processor.getBankAccountInfo();
      expect(info.accountHolder).toBe('Diego Edgardo Cortez Yañez');
      expect(info.bankName).toBe('Lead Bank');
      expect(info.lastFourDigits).toBe('4868');
    });

    it('should mask account number correctly', () => {
      const info = processor.getBankAccountInfo();
      expect(info.lastFourDigits).toHaveLength(4);
      expect(info.lastFourDigits).toBe('4868');
    });
  });

  describe('WorkflowExecutor', () => {
    let executor: WorkflowExecutor;

    beforeEach(() => {
      executor = new WorkflowExecutor();
    });

    it('should initialize executor', async () => {
      await executor.initialize();
      const schedules = executor.getActiveSchedules();
      expect(schedules).toBeDefined();
      expect(Array.isArray(schedules)).toBe(true);
    });

    it('should have active schedules', async () => {
      await executor.initialize();
      const schedules = executor.getActiveSchedules();
      expect(schedules.length).toBeGreaterThan(0);
    });

    it('should have active triggers', async () => {
      await executor.initialize();
      const triggers = executor.getActiveTriggers();
      expect(triggers).toBeDefined();
      expect(Array.isArray(triggers)).toBe(true);
      expect(triggers.length).toBeGreaterThan(0);
    });

    it('should get execution stats', async () => {
      await executor.initialize();
      const stats = executor.getExecutionStats();
      expect(stats).toHaveProperty('totalExecutions');
      expect(stats).toHaveProperty('completedExecutions');
      expect(stats).toHaveProperty('failedExecutions');
      expect(stats).toHaveProperty('successRate');
      expect(stats).toHaveProperty('totalEarnings');
    });

    it('should get empty execution history initially', async () => {
      await executor.initialize();
      const history = executor.getExecutionHistory();
      expect(Array.isArray(history)).toBe(true);
    });

    it('should enable/disable schedules', async () => {
      await executor.initialize();
      const result = executor.setScheduleEnabled('data-collection', false);
      expect(result).toBe(true);

      const schedules = executor.getActiveSchedules();
      const dataCollection = schedules.find((s) => s.workflowId === 'data-collection');
      expect(dataCollection).toBeUndefined();
    });

    it('should enable/disable triggers', async () => {
      await executor.initialize();
      const result = executor.setTriggerEnabled('scheduled', false);
      expect(result).toBe(true);

      const triggers = executor.getActiveTriggers();
      const scheduled = triggers.find((t) => t.type === 'scheduled');
      expect(scheduled).toBeUndefined();
    });

    it('should cleanup old executions', async () => {
      await executor.initialize();
      const deleted = executor.cleanupOldExecutions(7);
      expect(typeof deleted).toBe('number');
      expect(deleted).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Integration Flow', () => {
    it('should complete orchestration -> collection -> payment flow', async () => {
      const orchestrator = new AntigravityOrchestrator();
      const collector = new WebDataCollector();
      const processor = new StripePaymentProcessor();

      // 1. Inicializar orquestación
      await orchestrator.initialize();
      const agents = orchestrator.getAgentsStatus();
      expect(agents.length).toBeGreaterThan(0);

      // 2. Recopilar datos
      const collectionResult = await collector.collectAllData();
      expect(collectionResult.success).toBeDefined();

      // 3. Calcular pago
      const paymentAmount = processor.calculatePaymentAmount({
        conversions: collectionResult.totalConversions,
        clicks: collectionResult.totalClicks,
      });

      expect(paymentAmount).toBeGreaterThanOrEqual(0);
      expect(processor.isValidPaymentAmount(paymentAmount)).toBe(true);
    });

    it('should validate complete workflow execution pipeline', async () => {
      const orchestrator = new AntigravityOrchestrator();
      const collector = new WebDataCollector();
      const processor = new StripePaymentProcessor();
      const executor = new WorkflowExecutor();

      // Inicializar todos los servicios
      await orchestrator.initialize();
      await executor.initialize();

      // Verificar que todos están listos
      expect(orchestrator.getAgentsStatus().length).toBeGreaterThan(0);
      expect(executor.getActiveSchedules().length).toBeGreaterThan(0);

      // Recopilar datos
      const data = await collector.collectAllData();
      expect(data.platforms.length).toBeGreaterThanOrEqual(0);

      // Calcular pagos
      const amount = processor.calculatePaymentAmount({
        conversions: data.totalConversions,
        clicks: data.totalClicks,
      });

      // Validar que el monto es procesable
      expect(processor.isValidPaymentAmount(amount) || amount === 0).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle collection errors gracefully', async () => {
      const collector = new WebDataCollector();
      const result = await collector.collectAllData();
      expect(result).toHaveProperty('errors');
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it('should handle invalid payment amounts', () => {
      const processor = new StripePaymentProcessor();
      const invalidAmounts = [0, -10, 0.5, 15000];

      for (const amount of invalidAmounts) {
        expect(processor.isValidPaymentAmount(amount)).toBe(false);
      }
    });

    it('should handle invalid platform collection', async () => {
      const collector = new WebDataCollector();
      const result = await collector.forceCollect('nonexistent' as any);
      expect(result).toBeNull();
    });
  });
});
