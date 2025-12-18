/**
 * Sistema de Filas - Queue
 * @author theuswq <https://github.com/theuswq>
 */

import {
  QueueConfig,
  JobOptions,
  IQueueStorage,
  QueueEvents,
  JobStatus,
  QueueStats,
  JobData
} from './Interfaces';
import { Job } from './Job';
import { Worker } from './Worker';
import { InMemoryQueue } from '../storage/InMemoryQueue';
import { Logger } from '../utils/Logger';

/**
 * Classe principal que gerencia uma fila de processamento
 */
export class Queue<T = any> {
  private config: QueueConfig;
  private storage: IQueueStorage;
  private worker: Worker | null = null;
  private events: QueueEvents<T> = {};
  private logger: Logger;

  constructor(
    config: QueueConfig,
    storage?: IQueueStorage
  ) {
    this.config = {
      concurrency: 1,
      ...config
    };

    this.storage = storage || new InMemoryQueue();
    this.logger = new Logger(`Queue:${this.config.name}`);

    this.logger.info('Fila criada');
  }

  /**
   * Adiciona um job na fila
   */
  async add(payload: T, options: JobOptions = {}): Promise<Job<T>> {
    const jobOptions: JobOptions = {
      ...options,
      retryConfig: options.retryConfig || this.config.defaultRetryConfig,
      timeout: options.timeout || this.config.defaultTimeout
    };

    const job = new Job<T>(this.config.name, payload, jobOptions);
    const jobData = job.getData();

    await this.storage.enqueue(jobData);

    this.logger.debug(`Job ${job.getId()} adicionado à fila`);

    return job;
  }

  /**
   * Adiciona múltiplos jobs de uma vez
   */
  async addBulk(
    payloads: T[],
    options: JobOptions = {}
  ): Promise<Job<T>[]> {
    const jobs: Job<T>[] = [];

    for (const payload of payloads) {
      const job = await this.add(payload, options);
      jobs.push(job);
    }

    this.logger.info(`${jobs.length} jobs adicionados em bulk`);

    return jobs;
  }

  /**
   * Inicia o processamento da fila
   */
  process(
    processor: (payload: T) => Promise<void> | void
  ): void {
    if (this.worker) {
      this.logger.warn('Worker já está rodando');
      return;
    }

    this.worker = new Worker(
      this.config.name,
      this.storage,
      processor,
      this.config.concurrency,
      this.events,
      this.logger.child('Worker')
    );

    this.worker.start();
  }

  /**
   * Para o processamento da fila
   */
  async stop(): Promise<void> {
    if (this.worker) {
      await this.worker.stop();
      this.worker = null;
    }
  }

  /**
   * Pausa o processamento
   */
  pause(): void {
    if (this.worker) {
      this.worker.pause();
    }
  }

  /**
   * Resume o processamento
   */
  resume(): void {
    if (this.worker) {
      this.worker.resume();
    }
  }

  /**
   * Retorna o tamanho da fila
   */
  async size(): Promise<number> {
    return this.storage.getQueueSize(this.config.name);
  }

  /**
   * Busca um job pelo ID
   */
  async getJob(jobId: string): Promise<JobData<T> | null> {
    return this.storage.getJob(jobId) as Promise<JobData<T> | null>;
  }

  /**
   * Retorna estatísticas da fila
   */
  async getStats(): Promise<QueueStats> {
    const [pending, processing, completed, failed, dead] = await Promise.all([
      this.storage.getJobsByStatus(this.config.name, JobStatus.PENDING),
      this.storage.getJobsByStatus(this.config.name, JobStatus.PROCESSING),
      this.storage.getJobsByStatus(this.config.name, JobStatus.COMPLETED),
      this.storage.getJobsByStatus(this.config.name, JobStatus.FAILED),
      this.storage.getJobsByStatus(this.config.name, JobStatus.DEAD)
    ]);

    return {
      pending: pending.length,
      processing: processing.length,
      completed: completed.length,
      failed: failed.length,
      dead: dead.length
    };
  }

  /**
   * Retorna jobs de um determinado status
   */
  async getJobsByStatus(status: JobStatus): Promise<JobData<T>[]> {
    return this.storage.getJobsByStatus(
      this.config.name,
      status
    ) as Promise<JobData<T>[]>;
  }

  /**
   * Retorna todos os jobs da Dead Letter Queue
   */
  async getDeadLetterQueue(): Promise<JobData<T>[]> {
    return this.getJobsByStatus(JobStatus.DEAD);
  }

  /**
   * Limpa todos os jobs da fila
   */
  async clear(): Promise<void> {
    await this.storage.clear(this.config.name);
    this.logger.info('Fila limpa');
  }

  /**
   * Remove um job específico
   */
  async removeJob(jobId: string): Promise<void> {
    await this.storage.removeJob(jobId);
    this.logger.debug(`Job ${jobId} removido`);
  }

  /**
   * Reprocessa um job que falhou
   */
  async retryJob(jobId: string): Promise<void> {
    const job = await this.storage.getJob(jobId);

    if (!job) {
      throw new Error(`Job ${jobId} não encontrado`);
    }

    if (job.status !== JobStatus.DEAD && job.status !== JobStatus.FAILED) {
      throw new Error(`Job ${jobId} não está em estado de falha`);
    }

    // Reseta o job para reprocessamento
    job.status = JobStatus.PENDING;
    job.attempts = 0;
    job.error = undefined;
    job.failedAt = undefined;

    await this.storage.enqueue(job);
    this.logger.info(`Job ${jobId} reenfileirado para reprocessamento`);
  }

  /**
   * Reprocessa todos os jobs da Dead Letter Queue
   */
  async retryDeadJobs(): Promise<number> {
    const deadJobs = await this.getDeadLetterQueue();

    for (const job of deadJobs) {
      await this.retryJob(job.id);
    }

    this.logger.info(`${deadJobs.length} jobs reprocessados da DLQ`);

    return deadJobs.length;
  }

  /**
   * Registra evento de job completado
   */
  onCompleted(handler: (job: JobData<T>) => void | Promise<void>): this {
    this.events.onCompleted = handler;
    return this;
  }

  /**
   * Registra evento de job falhou
   */
  onFailed(
    handler: (job: JobData<T>, error: Error) => void | Promise<void>
  ): this {
    this.events.onFailed = handler;
    return this;
  }

  /**
   * Registra evento de retry de job
   */
  onRetry(
    handler: (job: JobData<T>, attempt: number) => void | Promise<void>
  ): this {
    this.events.onRetry = handler;
    return this;
  }

  /**
   * Verifica se o worker está rodando
   */
  isRunning(): boolean {
    return this.worker?.isRunning() || false;
  }

  /**
   * Verifica se o worker está pausado
   */
  isPaused(): boolean {
    return this.worker?.isPaused() || false;
  }

  /**
   * Retorna o nome da fila
   */
  getName(): string {
    return this.config.name;
  }

  /**
   * Retorna a configuração da fila
   */
  getConfig(): QueueConfig {
    return { ...this.config };
  }
}

