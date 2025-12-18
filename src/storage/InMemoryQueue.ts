/**
 * Sistema de Filas - InMemoryQueue Storage
 * @author theuswq <https://github.com/theuswq>
 */

import { IQueueStorage, JobData, JobStatus } from '../core/Interfaces';

/**
 * Implementação de armazenamento em memória para filas
 * Ideal para desenvolvimento e testes
 */
export class InMemoryQueue implements IQueueStorage {
  private jobs: Map<string, JobData> = new Map();
  private queues: Map<string, string[]> = new Map(); // queueName -> jobIds ordenados por prioridade

  /**
   * Adiciona um job na fila
   */
  async enqueue(job: JobData): Promise<void> {
    this.jobs.set(job.id, { ...job });

    if (!this.queues.has(job.queueName)) {
      this.queues.set(job.queueName, []);
    }

    const queue = this.queues.get(job.queueName)!;
    
    // Insere o job mantendo ordem de prioridade (maior prioridade primeiro)
    const insertIndex = queue.findIndex((jobId) => {
      const existingJob = this.jobs.get(jobId);
      return existingJob && existingJob.priority < job.priority;
    });

    if (insertIndex === -1) {
      queue.push(job.id);
    } else {
      queue.splice(insertIndex, 0, job.id);
    }
  }

  /**
   * Remove e retorna o próximo job da fila
   */
  async dequeue(queueName: string): Promise<JobData | null> {
    const queue = this.queues.get(queueName);
    if (!queue || queue.length === 0) {
      return null;
    }

    // Procura o primeiro job com status PENDING
    for (let i = 0; i < queue.length; i++) {
      const jobId = queue[i];
      const job = this.jobs.get(jobId);

      if (job && job.status === JobStatus.PENDING) {
        queue.splice(i, 1);
        return { ...job };
      }
    }

    return null;
  }

  /**
   * Visualiza o próximo job sem removê-lo
   */
  async peek(queueName: string): Promise<JobData | null> {
    const queue = this.queues.get(queueName);
    if (!queue || queue.length === 0) {
      return null;
    }

    for (const jobId of queue) {
      const job = this.jobs.get(jobId);
      if (job && job.status === JobStatus.PENDING) {
        return { ...job };
      }
    }

    return null;
  }

  /**
   * Atualiza os dados de um job
   */
  async updateJob(job: JobData): Promise<void> {
    if (this.jobs.has(job.id)) {
      this.jobs.set(job.id, { ...job });
    }
  }

  /**
   * Busca um job pelo ID
   */
  async getJob(jobId: string): Promise<JobData | null> {
    const job = this.jobs.get(jobId);
    return job ? { ...job } : null;
  }

  /**
   * Busca todos os jobs de uma fila com determinado status
   */
  async getJobsByStatus(queueName: string, status: JobStatus): Promise<JobData[]> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      return [];
    }

    const result: JobData[] = [];
    for (const jobId of queue) {
      const job = this.jobs.get(jobId);
      if (job && job.status === status) {
        result.push({ ...job });
      }
    }

    return result;
  }

  /**
   * Remove um job permanentemente
   */
  async removeJob(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) {
      return;
    }

    this.jobs.delete(jobId);

    const queue = this.queues.get(job.queueName);
    if (queue) {
      const index = queue.indexOf(jobId);
      if (index > -1) {
        queue.splice(index, 1);
      }
    }
  }

  /**
   * Retorna o tamanho da fila
   */
  async getQueueSize(queueName: string): Promise<number> {
    const queue = this.queues.get(queueName);
    return queue ? queue.length : 0;
  }

  /**
   * Limpa todos os jobs de uma fila
   */
  async clear(queueName: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      return;
    }

    for (const jobId of queue) {
      this.jobs.delete(jobId);
    }

    this.queues.delete(queueName);
  }

  /**
   * Retorna todos os jobs (útil para debug)
   */
  getAllJobs(): JobData[] {
    return Array.from(this.jobs.values()).map((job) => ({ ...job }));
  }

  /**
   * Retorna o número total de jobs em todas as filas
   */
  getTotalSize(): number {
    return this.jobs.size;
  }
}

