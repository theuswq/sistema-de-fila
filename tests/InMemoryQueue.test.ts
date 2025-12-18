import { InMemoryQueue } from '../src/storage/InMemoryQueue';
import { Job } from '../src/core/Job';
import { JobStatus } from '../src/core/Interfaces';

describe('InMemoryQueue', () => {
  let storage: InMemoryQueue;

  beforeEach(() => {
    storage = new InMemoryQueue();
  });

  describe('Enqueue e Dequeue', () => {
    it('deve adicionar e remover job da fila', async () => {
      const job = new Job('test-queue', { test: true });
      const jobData = job.getData();

      await storage.enqueue(jobData);
      const size = await storage.getQueueSize('test-queue');
      expect(size).toBe(1);

      const dequeued = await storage.dequeue('test-queue');
      expect(dequeued?.id).toBe(job.getId());

      const sizeAfter = await storage.getQueueSize('test-queue');
      expect(sizeAfter).toBe(0);
    });

    it('deve retornar null quando fila está vazia', async () => {
      const dequeued = await storage.dequeue('empty-queue');
      expect(dequeued).toBeNull();
    });

    it('deve respeitar prioridades', async () => {
      const job1 = new Job('test-queue', { id: 1 }, { priority: 1 });
      const job2 = new Job('test-queue', { id: 2 }, { priority: 5 });
      const job3 = new Job('test-queue', { id: 3 }, { priority: 3 });

      await storage.enqueue(job1.getData());
      await storage.enqueue(job2.getData());
      await storage.enqueue(job3.getData());

      const first = await storage.dequeue('test-queue');
      expect(first?.payload.id).toBe(2); // Maior prioridade

      const second = await storage.dequeue('test-queue');
      expect(second?.payload.id).toBe(3);

      const third = await storage.dequeue('test-queue');
      expect(third?.payload.id).toBe(1);
    });
  });

  describe('Peek', () => {
    it('deve visualizar próximo job sem removê-lo', async () => {
      const job = new Job('test-queue', { test: true });
      await storage.enqueue(job.getData());

      const peeked = await storage.peek('test-queue');
      expect(peeked?.id).toBe(job.getId());

      const size = await storage.getQueueSize('test-queue');
      expect(size).toBe(1); // Job ainda está na fila
    });
  });

  describe('Atualização de Jobs', () => {
    it('deve atualizar job existente', async () => {
      const job = new Job('test-queue', { test: true });
      await storage.enqueue(job.getData());

      const jobData = (await storage.getJob(job.getId()))!;
      jobData.status = JobStatus.COMPLETED;
      await storage.updateJob(jobData);

      const updated = await storage.getJob(job.getId());
      expect(updated?.status).toBe(JobStatus.COMPLETED);
    });
  });

  describe('Busca por Status', () => {
    it('deve buscar jobs por status', async () => {
      const job1 = new Job('test-queue', { id: 1 });
      const job2 = new Job('test-queue', { id: 2 });
      const job3 = new Job('test-queue', { id: 3 });

      await storage.enqueue(job1.getData());

      const job2Data = job2.getData();
      job2Data.status = JobStatus.COMPLETED;
      await storage.enqueue(job2Data);

      const job3Data = job3.getData();
      job3Data.status = JobStatus.FAILED;
      await storage.enqueue(job3Data);

      const pending = await storage.getJobsByStatus('test-queue', JobStatus.PENDING);
      expect(pending.length).toBe(1);
      expect(pending[0].payload.id).toBe(1);

      const completed = await storage.getJobsByStatus('test-queue', JobStatus.COMPLETED);
      expect(completed.length).toBe(1);
      expect(completed[0].payload.id).toBe(2);

      const failed = await storage.getJobsByStatus('test-queue', JobStatus.FAILED);
      expect(failed.length).toBe(1);
      expect(failed[0].payload.id).toBe(3);
    });
  });

  describe('Remoção', () => {
    it('deve remover job', async () => {
      const job = new Job('test-queue', { test: true });
      await storage.enqueue(job.getData());

      await storage.removeJob(job.getId());

      const removed = await storage.getJob(job.getId());
      expect(removed).toBeNull();
    });

    it('deve limpar toda a fila', async () => {
      const job1 = new Job('test-queue', { id: 1 });
      const job2 = new Job('test-queue', { id: 2 });

      await storage.enqueue(job1.getData());
      await storage.enqueue(job2.getData());

      await storage.clear('test-queue');

      const size = await storage.getQueueSize('test-queue');
      expect(size).toBe(0);
    });
  });

  describe('Múltiplas Filas', () => {
    it('deve gerenciar múltiplas filas independentes', async () => {
      const job1 = new Job('queue-1', { id: 1 });
      const job2 = new Job('queue-2', { id: 2 });

      await storage.enqueue(job1.getData());
      await storage.enqueue(job2.getData());

      const size1 = await storage.getQueueSize('queue-1');
      const size2 = await storage.getQueueSize('queue-2');

      expect(size1).toBe(1);
      expect(size2).toBe(1);

      await storage.clear('queue-1');

      const size1After = await storage.getQueueSize('queue-1');
      const size2After = await storage.getQueueSize('queue-2');

      expect(size1After).toBe(0);
      expect(size2After).toBe(1);
    });
  });
});

