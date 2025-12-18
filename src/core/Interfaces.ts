/**
 * Sistema de Filas - Interfaces e Tipos
 * @author theuswq <https://github.com/theuswq>
 */

/**
 * Estados possíveis de um Job
 */
export enum JobStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  RETRYING = 'retrying',
  DEAD = 'dead'
}

/**
 * Configuração de política de retry
 */
export interface RetryConfig {
  maxAttempts: number;
  backoffType: 'fixed' | 'exponential';
  backoffDelay: number; // em milissegundos
  maxBackoffDelay?: number;
}

/**
 * Opções para criação de um Job
 */
export interface JobOptions {
  priority?: number; // Maior = mais prioritário
  timeout?: number; // Tempo máximo de execução em ms
  retryConfig?: RetryConfig;
  delay?: number; // Delay antes de processar em ms
}

/**
 * Dados de um Job
 */
export interface JobData<T = any> {
  id: string;
  queueName: string;
  payload: T;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  priority: number;
  timeout?: number;
  retryConfig?: RetryConfig;
  error?: string;
  createdAt: Date;
  processedAt?: Date;
  completedAt?: Date;
  failedAt?: Date;
}

/**
 * Contexto de processamento do Job
 */
export interface JobContext<T = any> {
  job: JobData<T>;
  attempt: number;
}

/**
 * Função de processamento de Job
 */
export type JobProcessor<T = any> = (
  payload: T,
  context: JobContext<T>
) => Promise<void> | void;

/**
 * Eventos da fila
 */
export interface QueueEvents<T = any> {
  onCompleted?: (job: JobData<T>) => void | Promise<void>;
  onFailed?: (job: JobData<T>, error: Error) => void | Promise<void>;
  onRetry?: (job: JobData<T>, attempt: number) => void | Promise<void>;
  onProgress?: (job: JobData<T>, progress: number) => void | Promise<void>;
}

/**
 * Configuração da fila
 */
export interface QueueConfig {
  name: string;
  concurrency?: number; // Número de jobs processados simultaneamente
  defaultRetryConfig?: RetryConfig;
  defaultTimeout?: number;
}

/**
 * Interface de armazenamento de filas
 */
export interface IQueueStorage {
  enqueue(job: JobData): Promise<void>;
  dequeue(queueName: string): Promise<JobData | null>;
  peek(queueName: string): Promise<JobData | null>;
  updateJob(job: JobData): Promise<void>;
  getJob(jobId: string): Promise<JobData | null>;
  getJobsByStatus(queueName: string, status: JobStatus): Promise<JobData[]>;
  removeJob(jobId: string): Promise<void>;
  getQueueSize(queueName: string): Promise<number>;
  clear(queueName: string): Promise<void>;
}

/**
 * Interface do Worker
 */
export interface IWorker {
  start(): void;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  isRunning(): boolean;
  isPaused(): boolean;
}

/**
 * Estatísticas da fila
 */
export interface QueueStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  dead: number;
}

