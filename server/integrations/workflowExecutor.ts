/**
 * WORKFLOW EXECUTOR
 * Ejecución automática de workflows monetizables con triggers inteligentes
 */

interface WorkflowTrigger {
  type: 'data_available' | 'scheduled' | 'threshold' | 'error_recovery' | 'manual';
  condition?: string;
  lastTriggered?: Date;
  enabled: boolean;
}

interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startTime: Date;
  endTime?: Date;
  result?: Record<string, any>;
  error?: string;
  earnings?: number;
}

interface ExecutionSchedule {
  workflowId: string;
  frequency: 'hourly' | '4hourly' | '6hourly' | 'daily' | 'weekly';
  nextExecution: Date;
  enabled: boolean;
}

export class WorkflowExecutor {
  private executions: Map<string, WorkflowExecution> = new Map();
  private schedules: Map<string, ExecutionSchedule> = new Map();
  private triggers: Map<string, WorkflowTrigger> = new Map();
  private n8nApiUrl = process.env.N8N_API_URL || 'http://localhost:5678/api/v1';
  private n8nApiToken = process.env.N8N_API_TOKEN || '';

  /**
   * Inicializar ejecutor de workflows
   */
  async initialize(): Promise<void> {
    console.log('🚀 Inicializando Workflow Executor...');

    // Configurar triggers
    this.setupTriggers();

    // Configurar schedules
    this.setupSchedules();

    // Iniciar monitoreo
    this.startMonitoring();

    console.log('✅ Workflow Executor inicializado');
  }

  /**
   * Configurar triggers inteligentes
   */
  private setupTriggers(): void {
    // Trigger 1: Datos disponibles
    this.triggers.set('data_available', {
      type: 'data_available',
      enabled: true,
      condition: 'new_data_detected',
    });

    // Trigger 2: Tiempo programado
    this.triggers.set('scheduled', {
      type: 'scheduled',
      enabled: true,
      condition: 'cron_expression',
    });

    // Trigger 3: Umbral de ingresos
    this.triggers.set('threshold', {
      type: 'threshold',
      enabled: true,
      condition: 'daily_earnings > 100',
    });

    // Trigger 4: Recuperación de errores
    this.triggers.set('error_recovery', {
      type: 'error_recovery',
      enabled: true,
      condition: 'failed_executions > 2',
    });

    // Trigger 5: Manual
    this.triggers.set('manual', {
      type: 'manual',
      enabled: true,
    });

    console.log(`📋 ${this.triggers.size} triggers configurados`);
  }

  /**
   * Configurar schedules de ejecución
   */
  private setupSchedules(): void {
    const now = new Date();

    // Schedule 1: Recopilación cada 4 horas
    this.schedules.set('data-collection', {
      workflowId: 'data-collection',
      frequency: '4hourly',
      nextExecution: new Date(now.getTime() + 4 * 60 * 60 * 1000),
      enabled: true,
    });

    // Schedule 2: Procesamiento cada 6 horas
    this.schedules.set('data-processor', {
      workflowId: 'data-processor',
      frequency: '6hourly',
      nextExecution: new Date(now.getTime() + 6 * 60 * 60 * 1000),
      enabled: true,
    });

    // Schedule 3: Reporte diario
    this.schedules.set('daily-report', {
      workflowId: 'daily-report',
      frequency: 'daily',
      nextExecution: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      enabled: true,
    });

    // Schedule 4: Pago automático
    this.schedules.set('payment-processor', {
      workflowId: 'payment-processor',
      frequency: '6hourly',
      nextExecution: new Date(now.getTime() + 6 * 60 * 60 * 1000),
      enabled: true,
    });

    console.log(`📅 ${this.schedules.size} schedules configurados`);
  }

  /**
   * Iniciar monitoreo de triggers y schedules
   */
  private startMonitoring(): void {
    // Monitorear cada minuto
    setInterval(() => {
      this.checkTriggersAndSchedules();
    }, 60 * 1000);

    console.log('👁️ Monitoreo de triggers iniciado');
  }

  /**
   * Verificar triggers y schedules
   */
  private async checkTriggersAndSchedules(): Promise<void> {
    const now = new Date();

    // Verificar schedules
    for (const [key, schedule] of Array.from(this.schedules.entries())) {
      if (schedule.enabled && schedule.nextExecution <= now) {
        console.log(`⏰ Schedule activado: ${key}`);
        await this.executeWorkflow(schedule.workflowId);

        // Actualizar próxima ejecución
        schedule.nextExecution = this.calculateNextExecution(schedule.frequency, now);
      }
    }
  }

  /**
   * Calcular próxima ejecución basada en frecuencia
   */
  private calculateNextExecution(frequency: string, baseTime: Date): Date {
    const next = new Date(baseTime);

    switch (frequency) {
      case 'hourly':
        next.setHours(next.getHours() + 1);
        break;
      case '4hourly':
        next.setHours(next.getHours() + 4);
        break;
      case '6hourly':
        next.setHours(next.getHours() + 6);
        break;
      case 'daily':
        next.setDate(next.getDate() + 1);
        break;
      case 'weekly':
        next.setDate(next.getDate() + 7);
        break;
    }

    return next;
  }

  /**
   * Ejecutar workflow
   */
  async executeWorkflow(workflowId: string): Promise<WorkflowExecution> {
    const executionId = `exec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const execution: WorkflowExecution = {
      id: executionId,
      workflowId,
      status: 'pending',
      startTime: new Date(),
    };

    try {
      console.log(`▶️ Ejecutando workflow: ${workflowId}`);
      execution.status = 'running';

      // Enviar a n8n
      const response = await fetch(
        `${this.n8nApiUrl}/workflows/${workflowId}/execute`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.n8nApiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            data: {
              timestamp: new Date().toISOString(),
              source: 'workflow-executor',
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`n8n API error: ${response.statusText}`);
      }

      const result = await response.json();

      execution.status = 'completed';
      execution.result = result;
      execution.endTime = new Date();
      execution.earnings = result.earnings || 0;

      console.log(`✅ Workflow completado: ${executionId}`);
    } catch (error) {
      execution.status = 'failed';
      execution.error = error instanceof Error ? error.message : 'Error desconocido';
      execution.endTime = new Date();

      console.error(`❌ Error ejecutando workflow: ${error}`);
    }

    // Guardar ejecución
    this.executions.set(executionId, execution);

    return execution;
  }

  /**
   * Ejecutar workflow manualmente
   */
  async executeManually(workflowId: string): Promise<WorkflowExecution> {
    console.log(`🔄 Ejecución manual: ${workflowId}`);
    return await this.executeWorkflow(workflowId);
  }

  /**
   * Ejecutar flujo completo (recopilación + procesamiento + pago)
   */
  async executeCompleteFlow(): Promise<WorkflowExecution[]> {
    console.log('🔄 Iniciando flujo completo...');

    const executions: WorkflowExecution[] = [];

    try {
      // Paso 1: Recopilación de datos
      console.log('📊 Paso 1: Recopilando datos...');
      const collectionExec = await this.executeWorkflow('data-collection');
      executions.push(collectionExec);

      if (collectionExec.status !== 'completed') {
        throw new Error('Error en recopilación de datos');
      }

      // Paso 2: Procesamiento de datos
      console.log('⚙️ Paso 2: Procesando datos...');
      const processingExec = await this.executeWorkflow('data-processor');
      executions.push(processingExec);

      if (processingExec.status !== 'completed') {
        throw new Error('Error en procesamiento de datos');
      }

      // Paso 3: Procesamiento de pago
      console.log('💳 Paso 3: Procesando pago...');
      const paymentExec = await this.executeWorkflow('payment-processor');
      executions.push(paymentExec);

      if (paymentExec.status !== 'completed') {
        throw new Error('Error en procesamiento de pago');
      }

      console.log('✅ Flujo completo ejecutado exitosamente');
    } catch (error) {
      console.error('❌ Error en flujo completo:', error);
    }

    return executions;
  }

  /**
   * Obtener historial de ejecuciones
   */
  getExecutionHistory(limit: number = 10): WorkflowExecution[] {
    return Array.from(Array.from(this.executions.values()))
      .sort((a, b) => b.startTime.getTime() - a.startTime.getTime())
      .slice(0, limit);
  }

  /**
   * Obtener estadísticas de ejecuciones
   */
  getExecutionStats() {
    const executions = Array.from(this.executions.values());
    const completed = executions.filter((e) => e.status === 'completed').length;
    const failed = executions.filter((e) => e.status === 'failed').length;
    const totalEarnings = executions.reduce((sum, e) => sum + (e.earnings || 0), 0);

    return {
      totalExecutions: executions.length,
      completedExecutions: completed,
      failedExecutions: failed,
      successRate: executions.length > 0 ? (completed / executions.length) * 100 : 0,
      totalEarnings,
      averageEarningsPerExecution: completed > 0 ? totalEarnings / completed : 0,
    };
  }

  /**
   * Obtener schedules activos
   */
  getActiveSchedules(): ExecutionSchedule[] {
    return Array.from(this.schedules.values()).filter((s) => s.enabled);
  }

  /**
   * Habilitar/deshabilitar schedule
   */
  setScheduleEnabled(workflowId: string, enabled: boolean): boolean {
    const schedule = this.schedules.get(workflowId);
    if (schedule) {
      schedule.enabled = enabled;
      console.log(`${enabled ? '✅' : '❌'} Schedule ${workflowId} ${enabled ? 'habilitado' : 'deshabilitado'}`);
      return true;
    }
    return false;
  }

  /**
   * Habilitar/deshabilitar trigger
   */
  setTriggerEnabled(triggerType: string, enabled: boolean): boolean {
    const trigger = this.triggers.get(triggerType);
    if (trigger) {
      trigger.enabled = enabled;
      console.log(`${enabled ? '✅' : '❌'} Trigger ${triggerType} ${enabled ? 'habilitado' : 'deshabilitado'}`);
      return true;
    }
    return false;
  }

  /**
   * Obtener triggers activos
   */
  getActiveTriggers(): WorkflowTrigger[] {
    return Array.from(this.triggers.values()).filter((t) => t.enabled);
  }

  /**
   * Limpiar ejecuciones antiguas
   */
  cleanupOldExecutions(daysOld: number = 7): number {
    const cutoffTime = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
    let deleted = 0;

    for (const [key, execution] of Array.from(this.executions.entries())) {
      if (execution.startTime < cutoffTime) {
        this.executions.delete(key);
        deleted++;
      }
    }

    console.log(`🧹 ${deleted} ejecuciones antiguas eliminadas`);
    return deleted;
  }
}

// Exportar instancia singleton
export const workflowExecutor = new WorkflowExecutor();
