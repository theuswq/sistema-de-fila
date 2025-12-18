/**
 * Sistema de Filas - Worker
 * @author theuswq <https://github.com/theuswq>
 */

import {
  IWorker,
  IQueueStorage,
  JobProcessor,
  JobStatus,
  JobData,
  QueueEvents,
  JobContext
} from './Interfaces';
import { RetryPolicy } from './RetryPolicy';
import { Logger } from '../utils/Logger';
import { delay, withTimeout } from '../utils/Delay';

/**
 * Worker responsável por processar jobs de uma fila
 */
export class Worker implements IWorker {
  private storage: IQueueStorage;
  private queueName: string;
  private processor: JobProcessor;
  private concurrency: number;
  private events: QueueEvents;
  private logger: Logger;
  private running: boolean = false;
  private paused: boolean = false;
  private activeJobs: number = 0;
  private processingPromises: Set<Promise<void>> = new Set();

  constructor(
    queueName: string,
    storage: IQueueStorage,
    processor: JobProcessor,
    concurrency: number = 1,
    events: QueueEvents = {},
    logger?: Logger
  ) {
    this.queueName = queueName;
    this.storage = storage;
    this.processor = processor;
    this.concurrency = concurrency;
    this.events = events;
    this.logger = logger || new Logger(`Worker:${queueName}`);
  }

  /**
   * Inicia o worker
   */
  start(): void {
    if (this.running) {
      this.logger.warn('Worker já está rodando');
      return;
    }

    this.running = true;
    this.paused = false;
    this.logger.info(`Worker iniciado com concorrência ${this.concurrency}`);

    // Inicia múltiplos loops de processamento baseado na concorrência
    for (let i = 0; i < this.concurrency; i++) {
      this.processLoop();
    }
  }

  /**
   * Para o worker gracefully
   */
  async stop(): Promise<void> {
    if (!this.running) {
      return;
    }

    this.logger.info('Parando worker...');
    this.running = false;

    // Aguarda todos os jobs ativos terminarem
    if (this.processingPromises.size > 0) {
      this.logger.info(`Aguardando ${this.processingPromises.size} jobs ativos...`);
      await Promise.all(Array.from(this.processingPromises));
    }

    this.logger.info('Worker parado');
  }

  /**
   * Pausa o worker
   */
  pause(): void {
    if (this.paused) {
      return;
    }

    this.paused = true;
    this.logger.info('Worker pausado');
  }

  /**
   * Resume o worker
   */
  resume(): void {
    if (!this.paused) {
      return;
    }

    this.paused = false;
    this.logger.info('Worker resumido');

    // Reinicia o processamento
    for (let i = 0; i < this.concurrency; i++) {
      this.processLoop();
    }
  }

  /**
   * Verifica se o worker está rodando
   */
  isRunning(): boolean {
    return this.running;
  }

  /**
   * Verifica se o worker está pausado
   */
  isPaused(): boolean {
    return this.paused;
  }

  /**
   * Loop principal de processamento
   */
  private async processLoop(): Promise<void> {
    while (this.running && !this.paused) {
      try {
        // Tenta pegar o próximo job
        const jobData = await this.storage.dequeue(this.queueName);

        if (!jobData) {
          // Não há jobs, aguarda um pouco antes de tentar novamente
          await delay(1000);
          continue;
        }

        // Processa o job
        const processingPromise = this.processJob(jobData);
        this.processingPromises.add(processingPromise);

        processingPromise.finally(() => {
          this.processingPromises.delete(processingPromise);
        });

        // Aguarda o job terminar se estamos no limite de concorrência
        if (this.activeJobs >= this.concurrency) {
          await processingPromise;
        }
      } catch (error) {
        this.logger.error('Erro no loop de processamento:', error);
        await delay(5000);
      }
    }
  }

  /**
   * Processa um job individual
   */
  private async processJob(jobData: JobData): Promise<void> {
    this.activeJobs++;
    jobData.attempts++;
    jobData.status = JobStatus.PROCESSING;
    await this.storage.updateJob(jobData);

    this.logger.info(
      `Processando job ${jobData.id} (tentativa ${jobData.attempts}/${jobData.maxAttempts})`
    );

    const context: JobContext = {
      job: jobData,
      attempt: jobData.attempts
    };

    try {
      // Executa o processor com timeout se configurado
      if (jobData.timeout) {
        await withTimeout(
          this.processor(jobData.payload, context),
          jobData.timeout,
          `Job ${jobData.id} excedeu o timeout de ${jobData.timeout}ms`
        );
      } else {
        await this.processor(jobData.payload, context);
      }

      // Job completado com sucesso
      jobData.status = JobStatus.COMPLETED;
      jobData.completedAt = new Date();
      await this.storage.updateJob(jobData);

      this.logger.info(`Job ${jobData.id} completado com sucesso`);

      // Dispara evento de sucesso
      if (this.events.onCompleted) {
        try {
          await this.events.onCompleted(jobData);
        } catch (error) {
          this.logger.error('Erro no evento onCompleted:', error);
        }
      }
    } catch (error) {
      await this.handleJobFailure(jobData, error as Error);
    } finally {
      this.activeJobs--;
    }
  }

  /**
   * Trata a falha de um job
   */
  private async handleJobFailure(jobData: JobData, error: Error): Promise<void> {
    jobData.error = error.message;
    jobData.failedAt = new Date();

    const canRetry = jobData.attempts < jobData.maxAttempts;

    if (canRetry) {
      // Job será reprocessado
      jobData.status = JobStatus.RETRYING;
      this.logger.warn(
        `Job ${jobData.id} falhou (tentativa ${jobData.attempts}/${jobData.maxAttempts}), reprocessando...`
      );

      // Calcula delay de retry
      if (jobData.retryConfig) {
        const retryPolicy = new RetryPolicy(jobData.retryConfig);
        const retryDelay = retryPolicy.getDelay(jobData.attempts);

        this.logger.info(`Aguardando ${retryDelay}ms antes de reprocessar`);
        await delay(retryDelay);
      }

      // Retorna job para a fila
      jobData.status = JobStatus.PENDING;
      await this.storage.enqueue(jobData);

      // Dispara evento de retry
      if (this.events.onRetry) {
        try {
          await this.events.onRetry(jobData, jobData.attempts);
        } catch (err) {
          this.logger.error('Erro no evento onRetry:', err);
        }
      }
    } else {
      // Job falhou definitivamente (Dead Letter Queue)
      jobData.status = JobStatus.DEAD;
      await this.storage.updateJob(jobData);

      this.logger.error(
        `Job ${jobData.id} falhou definitivamente após ${jobData.attempts} tentativas`
      );

      // Dispara evento de falha
      if (this.events.onFailed) {
        try {
          await this.events.onFailed(jobData, error);
        } catch (err) {
          this.logger.error('Erro no evento onFailed:', err);
        }
      }
    }
  }
}

