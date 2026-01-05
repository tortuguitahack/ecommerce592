/**
 * N8N + OLLAMA UNIFIED SERVICE
 * Conecta a n8n e Ollama con soporte para modo simulado
 */

import axios, { AxiosInstance } from 'axios';

export class N8nOllamaService {
  private n8nClient: AxiosInstance | null = null;
  private ollamaClient: AxiosInstance | null = null;
  private n8nUrl: string;
  private n8nApiKey: string;
  private ollamaUrl: string;
  private n8nConnected = false;
  private ollamaConnected = false;

  // Datos simulados
  private simulatedWorkflows: any[] = [];
  private simulatedExecutions: Map<string, any[]> = new Map();

  constructor(n8nUrl: string, n8nApiKey: string, ollamaUrl: string) {
    this.n8nUrl = n8nUrl;
    this.n8nApiKey = n8nApiKey;
    this.ollamaUrl = ollamaUrl;

    this.initializeClients();
    this.initializeSimulatedData();
  }

  private initializeClients() {
    try {
      if (this.n8nUrl && this.n8nApiKey) {
        this.n8nClient = axios.create({
          baseURL: this.n8nUrl,
          headers: {
            'X-N8N-API-KEY': this.n8nApiKey,
            'Content-Type': 'application/json',
          },
          timeout: 5000,
        });
        console.log(`✅ N8N client initialized: ${this.n8nUrl}`);
      }
    } catch (error) {
      console.warn(`⚠️ Failed to initialize N8N client: ${error}`);
    }

    try {
      if (this.ollamaUrl) {
        this.ollamaClient = axios.create({
          baseURL: this.ollamaUrl,
          headers: { 'Content-Type': 'application/json' },
          timeout: 10000,
        });
        console.log(`✅ Ollama client initialized: ${this.ollamaUrl}`);
      }
    } catch (error) {
      console.warn(`⚠️ Failed to initialize Ollama client: ${error}`);
    }
  }

  private initializeSimulatedData() {
    this.simulatedWorkflows = [
      {
        id: 'wf-amazon',
        name: 'Amazon Tracking Automation',
        active: true,
        nodes: 5,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'wf-email',
        name: 'Email Campaign Manager',
        active: true,
        nodes: 8,
        createdAt: new Date(Date.now() - 172800000).toISOString(),
      },
      {
        id: 'wf-data',
        name: 'Data Aggregator',
        active: true,
        nodes: 12,
        createdAt: new Date(Date.now() - 259200000).toISOString(),
      },
      {
        id: 'wf-payment',
        name: 'Payment Processor',
        active: false,
        nodes: 6,
        createdAt: new Date(Date.now() - 345600000).toISOString(),
      },
      {
        id: 'wf-report',
        name: 'Report Generator',
        active: true,
        nodes: 9,
        createdAt: new Date(Date.now() - 432000000).toISOString(),
      },
    ];

    // Crear ejecuciones simuladas
    this.simulatedWorkflows.forEach((wf) => {
      const executions = [];
      for (let i = 0; i < 10; i++) {
        executions.push({
          id: `exec-${wf.id}-${i}`,
          workflowId: wf.id,
          status: Math.random() > 0.2 ? 'success' : 'error',
          startedAt: new Date(Date.now() - i * 3600000).toISOString(),
          stoppedAt: new Date(Date.now() - (i * 3600000 - 60000)).toISOString(),
          duration: Math.floor(Math.random() * 5000) + 1000,
        });
      }
      this.simulatedExecutions.set(wf.id, executions);
    });

    console.log(`✅ Simulated data initialized: ${this.simulatedWorkflows.length} workflows`);
  }

  /**
   * Validar conexiones
   */
  async validateConnections(): Promise<{
    n8n: boolean;
    ollama: boolean;
    mode: 'real' | 'simulated';
  }> {
    // Validar N8N
    if (this.n8nClient) {
      try {
        await this.n8nClient.get('/api/v1/workflows');
        this.n8nConnected = true;
        console.log(`✅ N8N connection validated`);
      } catch (error) {
        this.n8nConnected = false;
        console.warn(`⚠️ N8N connection failed: ${error}`);
      }
    }

    // Validar Ollama
    if (this.ollamaClient) {
      try {
        await this.ollamaClient.get('/api/tags');
        this.ollamaConnected = true;
        console.log(`✅ Ollama connection validated`);
      } catch (error) {
        this.ollamaConnected = false;
        console.warn(`⚠️ Ollama connection failed: ${error}`);
      }
    }

    const mode = this.n8nConnected || this.ollamaConnected ? 'real' : 'simulated';
    console.log(`📊 Connection mode: ${mode}`);

    return {
      n8n: this.n8nConnected,
      ollama: this.ollamaConnected,
      mode,
    };
  }

  /**
   * Obtener workflows
   */
  async getWorkflows(): Promise<any[]> {
    if (this.n8nConnected && this.n8nClient) {
      try {
        const response = await this.n8nClient.get('/api/v1/workflows');
        console.log(`✅ Workflows retrieved from N8N: ${response.data.data?.length || 0}`);
        return response.data.data || [];
      } catch (error) {
        console.warn(`⚠️ Failed to get workflows from N8N: ${error}`);
      }
    }

    console.log(`📋 Using simulated workflows: ${this.simulatedWorkflows.length}`);
    return this.simulatedWorkflows;
  }

  /**
   * Ejecutar workflow
   */
  async executeWorkflow(workflowId: string, data?: any): Promise<any> {
    if (this.n8nConnected && this.n8nClient) {
      try {
        const response = await this.n8nClient.post(`/api/v1/workflows/${workflowId}/execute`, {
          data: data || {},
        });
        console.log(`✅ Workflow executed on N8N: ${response.data.id}`);
        return response.data;
      } catch (error) {
        console.warn(`⚠️ Failed to execute workflow on N8N: ${error}`);
      }
    }

    // Simulated execution
    const execution = {
      id: `exec-${workflowId}-${Date.now()}`,
      workflowId,
      status: Math.random() > 0.1 ? 'success' : 'error',
      startedAt: new Date().toISOString(),
      stoppedAt: new Date().toISOString(),
      duration: Math.floor(Math.random() * 5000) + 1000,
      data: data || {},
    };

    console.log(`▶️ Workflow executed (simulated): ${execution.id}`);
    return execution;
  }

  /**
   * Obtener ejecuciones
   */
  async getExecutions(workflowId: string, limit: number = 10): Promise<any[]> {
    if (this.n8nConnected && this.n8nClient) {
      try {
        const response = await this.n8nClient.get(`/api/v1/workflows/${workflowId}/executions`, {
          params: { limit },
        });
        console.log(`✅ Executions retrieved from N8N: ${response.data.data?.length || 0}`);
        return response.data.data || [];
      } catch (error) {
        console.warn(`⚠️ Failed to get executions from N8N: ${error}`);
      }
    }

    const executions = this.simulatedExecutions.get(workflowId) || [];
    console.log(`📊 Using simulated executions: ${executions.length}`);
    return executions.slice(0, limit);
  }

  /**
   * Obtener estadísticas
   */
  async getStats(): Promise<any> {
    const workflows = await this.getWorkflows();
    let totalExecutions = 0;
    let successfulExecutions = 0;
    let failedExecutions = 0;
    let totalDuration = 0;

    for (const workflow of workflows) {
      const executions = await this.getExecutions(workflow.id, 100);
      totalExecutions += executions.length;
      successfulExecutions += executions.filter((e) => e.status === 'success').length;
      failedExecutions += executions.filter((e) => e.status === 'error').length;
      totalDuration += executions.reduce((sum, e) => sum + (e.duration || 0), 0);
    }

    const stats = {
      totalWorkflows: workflows.length,
      activeWorkflows: workflows.filter((w) => w.active).length,
      totalExecutions,
      successfulExecutions,
      failedExecutions,
      successRate:
        totalExecutions > 0 ? ((successfulExecutions / totalExecutions) * 100).toFixed(2) : '0',
      averageDuration: totalExecutions > 0 ? (totalDuration / totalExecutions).toFixed(0) : '0',
      mode: this.n8nConnected ? 'real' : 'simulated',
    };

    console.log(`📊 Stats calculated:`, stats);
    return stats;
  }

  /**
   * Generar con Ollama
   */
  async generateWithOllama(model: string, prompt: string): Promise<string> {
    if (this.ollamaConnected && this.ollamaClient) {
      try {
        const response = await this.ollamaClient.post('/api/generate', {
          model,
          prompt,
          stream: false,
        });
        const text = response.data.response || '';
        console.log(`✅ Generated with Ollama: ${text.substring(0, 50)}...`);
        return text;
      } catch (error) {
        console.warn(`⚠️ Failed to generate with Ollama: ${error}`);
      }
    }

    // Simulated response
    const simulatedResponse = `Respuesta simulada de ${model} para: "${prompt.substring(0, 50)}..."`;
    console.log(`🤖 Generated (simulated): ${simulatedResponse}`);
    return simulatedResponse;
  }

  /**
   * Obtener modelos de Ollama
   */
  async getOllamaModels(): Promise<any[]> {
    if (this.ollamaConnected && this.ollamaClient) {
      try {
        const response = await this.ollamaClient.get('/api/tags');
        const models = response.data.models || [];
        console.log(`✅ Ollama models retrieved: ${models.length}`);
        return models;
      } catch (error) {
        console.warn(`⚠️ Failed to get Ollama models: ${error}`);
      }
    }

    // Simulated models
    const simulatedModels = [
      { name: 'llama2', size: 3800000000 },
      { name: 'mistral', size: 4100000000 },
      { name: 'neural-chat', size: 3800000000 },
    ];

    console.log(`🤖 Using simulated models: ${simulatedModels.length}`);
    return simulatedModels;
  }

  /**
   * Obtener estado del sistema
   */
  async getSystemStatus(): Promise<any> {
    const connections = await this.validateConnections();
    const stats = await this.getStats();
    const ollamaModels = await this.getOllamaModels();

    return {
      connections,
      stats,
      ollama: {
        connected: this.ollamaConnected,
        models: ollamaModels.length,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

// Crear instancia global
const n8nUrl = process.env.N8N_API_URL || 'http://localhost:5678';
const n8nApiKey = process.env.N8N_API_KEY || '';
const ollamaUrl = process.env.OLLAMA_API_URL || 'http://localhost:8080';

export const n8nOllamaService = new N8nOllamaService(n8nUrl, n8nApiKey, ollamaUrl);
