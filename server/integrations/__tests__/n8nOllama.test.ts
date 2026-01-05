import { describe, it, expect, beforeEach } from 'vitest';
import { N8nOllamaService } from '../n8nOllamaService';

describe('N8N + Ollama Service', () => {
  let service: N8nOllamaService;

  beforeEach(() => {
    const n8nUrl = process.env.N8N_API_URL || 'http://localhost:5678';
    const n8nApiKey = process.env.N8N_API_KEY || '';
    const ollamaUrl = process.env.OLLAMA_API_URL || 'http://localhost:8080';

    service = new N8nOllamaService(n8nUrl, n8nApiKey, ollamaUrl);
  });

  describe('Conexiones', () => {
    it('debe validar conexiones', async () => {
      const connections = await service.validateConnections();
      expect(connections).toHaveProperty('n8n');
      expect(connections).toHaveProperty('ollama');
      expect(connections).toHaveProperty('mode');
      expect(['real', 'simulated']).toContain(connections.mode);
    });
  });

  describe('Workflows', () => {
    it('debe obtener workflows', async () => {
      const workflows = await service.getWorkflows();
      expect(Array.isArray(workflows)).toBe(true);
      expect(workflows.length).toBeGreaterThan(0);
    });

    it('debe ejecutar workflow', async () => {
      const workflows = await service.getWorkflows();
      const firstWorkflow = workflows[0];

      const execution = await service.executeWorkflow(firstWorkflow.id, { test: true });
      expect(execution).toHaveProperty('id');
      expect(execution).toHaveProperty('workflowId');
      expect(execution).toHaveProperty('status');
    });

    it('debe obtener ejecuciones', async () => {
      const workflows = await service.getWorkflows();
      const firstWorkflow = workflows[0];

      const executions = await service.getExecutions(firstWorkflow.id, 5);
      expect(Array.isArray(executions)).toBe(true);
    });

    it('debe obtener estadísticas', async () => {
      const stats = await service.getStats();
      expect(stats).toHaveProperty('totalWorkflows');
      expect(stats).toHaveProperty('activeWorkflows');
      expect(stats).toHaveProperty('totalExecutions');
      expect(stats).toHaveProperty('successRate');
      expect(stats).toHaveProperty('mode');
    });
  });

  describe('Ollama', () => {
    it('debe obtener modelos de Ollama', async () => {
      const models = await service.getOllamaModels();
      expect(Array.isArray(models)).toBe(true);
    });

    it('debe generar respuesta con Ollama', async () => {
      const models = await service.getOllamaModels();
      if (models.length > 0) {
        const response = await service.generateWithOllama(models[0].name, 'Hola');
        expect(typeof response).toBe('string');
        expect(response.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Estado del Sistema', () => {
    it('debe obtener estado del sistema', async () => {
      const status = await service.getSystemStatus();
      expect(status).toHaveProperty('connections');
      expect(status).toHaveProperty('stats');
      expect(status).toHaveProperty('ollama');
      expect(status).toHaveProperty('timestamp');
    });
  });
});
