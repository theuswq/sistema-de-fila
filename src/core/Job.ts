/**
 * Sistema de Filas - Job
 * @author theuswq <https://github.com/theuswq>
 */

import { v4 as uuidv4 } from 'uuid';
import { JobData, JobOptions, JobStatus, RetryConfig } from './Interfaces';

/**
 * Classe que representa um Job (tarefa) na fila
 */
export class Job<T = any> {
  private data: JobData<T>;

  constructor(
    queueName: string,
    payload: T,
    options: JobOptions = {}
  ) {
    const defaultRetryConfig: RetryConfig = {
      maxAttempts: 3,
      backoffType: 'exponential',
      backoffDelay: 1000,
      maxBackoffDelay: 60000
    };

    this.data = {
      id: uuidv4(),
      queueName,
      payload,
      status: JobStatus.PENDING,
      attempts: 0,
      maxAttempts: options.retryConfig?.maxAttempts || defaultRetryConfig.maxAttempts,
      priority: options.priority || 0,
      timeout: options.timeout,
      retryConfig: options.retryConfig || defaultRetryConfig,
      createdAt: new Date()
    };
  }

  /**
   * Retorna os dados do Job
   */
  getData(): JobData<T> {
    return { ...this.data };
  }

  /**
   * Retorna o ID do Job
   */
  getId(): string {
    return this.data.id;
  }

  /**
   * Retorna o payload do Job
   */
  getPayload(): T {
    return this.data.payload;
  }

  /**
   * Retorna o status atual do Job
   */
  getStatus(): JobStatus {
    return this.data.status;
  }

  /**
   * Atualiza o status do Job
   */
  setStatus(status: JobStatus): void {
    this.data.status = status;

    if (status === JobStatus.PROCESSING) {
      this.data.processedAt = new Date();
    } else if (status === JobStatus.COMPLETED) {
      this.data.completedAt = new Date();
    } else if (status === JobStatus.FAILED || status === JobStatus.DEAD) {
      this.data.failedAt = new Date();
    }
  }

  /**
   * Incrementa o contador de tentativas
   */
  incrementAttempts(): void {
    this.data.attempts++;
  }

  /**
   * Define uma mensagem de erro
   */
  setError(error: string): void {
    this.data.error = error;
  }

  /**
   * Verifica se o Job pode ser reprocessado
   */
  canRetry(): boolean {
    return this.data.attempts < this.data.maxAttempts;
  }

  /**
   * Verifica se o Job está completo
   */
  isCompleted(): boolean {
    return this.data.status === JobStatus.COMPLETED;
  }

  /**
   * Verifica se o Job falhou definitivamente
   */
  isFailed(): boolean {
    return this.data.status === JobStatus.FAILED || this.data.status === JobStatus.DEAD;
  }

  /**
   * Cria um Job a partir de dados serializados
   */
  static fromData<T>(data: JobData<T>): Job<T> {
    const job = new Job<T>(data.queueName, data.payload, {
      priority: data.priority,
      timeout: data.timeout,
      retryConfig: data.retryConfig
    });
    job.data = { ...data };
    return job;
  }

  /**
   * Serializa o Job para armazenamento
   */
  toJSON(): JobData<T> {
    return this.getData();
  }
}

