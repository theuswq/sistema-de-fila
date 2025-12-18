import { Queue } from '../src/core/Queue';
import { JobStatus } from '../src/core/Interfaces';
import { delay } from '../src/utils/Delay';

describe('Queue', () => {
  describe('Criação de Fila', () => {
    it('deve criar fila com configuração', () => {
      const queue = new Queue({
        name: 'test-queue',
        concurrency: 2
      });

      expect(queue.getName()).toBe('test-queue');
      expect(queue.getConfig().concurrency).toBe(2);
    });
  });

  describe('Adição de Jobs', () => {
    it('deve adicionar job à fila', async () => {
      const queue = new Queue({ name: 'test-queue' });
      const payload = { message: 'test' };

      const job = await queue.add(payload);

      expect(job.getId()).toBeDefined();
      expect(job.getPayload()).toEqual(payload);

      const size = await queue.size();
      expect(size).toBe(1);
    });

    it('deve adicionar múltiplos jobs em bulk', async () => {
      const queue = new Queue({ name: 'test-queue' });
      const payloads = [{ id: 1 }, { id: 2 }, { id: 3 }];

      const jobs = await queue.addBulk(payloads);

      expect(jobs.length).toBe(3);

      const size = await queue.size();
      expect(size).toBe(3);
    });

    it('deve adicionar job com opções', async () => {
      const queue = new Queue({ name: 'test-queue' });

      await queue.add({ test: true }, {
        priority: 5,
        timeout: 5000
      });

      const stats = await queue.getStats();
      expect(stats.pending).toBe(1);
    });
  });

  describe('Processamento', () => {
    it('deve processar jobs com sucesso', async () => {
      const queue = new Queue({ name: 'test-queue', concurrency: 1 });
      const processed: number[] = [];

      queue.process(async (payload: { id: number }) => {
        processed.push(payload.id);
      });

      await queue.add({ id: 1 });
      await queue.add({ id: 2 });

      await delay(2000);

      expect(processed.length).toBe(2);
      expect(processed).toContain(1);
      expect(processed).toContain(2);

      await queue.stop();
    });

    it('deve processar com concorrência', async () => {
      const queue = new Queue({ name: 'test-queue', concurrency: 3 });
      let concurrent = 0;
      let maxConcurrent = 0;

      queue.process(async () => {
        concurrent++;
        maxConcurrent = Math.max(maxConcurrent, concurrent);
        await delay(500);
        concurrent--;
      });

      await queue.addBulk([{}, {}, {}, {}, {}]);

      await delay(2000);

      expect(maxConcurrent).toBeGreaterThan(1);
      expect(maxConcurrent).toBeLessThanOrEqual(3);

      await queue.stop();
    });

    it('deve fazer retry em caso de falha', async () => {
      const queue = new Queue({
        name: 'test-queue',
        defaultRetryConfig: {
          maxAttempts: 3,
          backoffType: 'fixed',
          backoffDelay: 100
        }
      });

      let attempts = 0;

      queue.process(async () => {
        attempts++;
        if (attempts < 3) {
          throw new Error('Falha temporária');
        }
      });

      await queue.add({ test: true });

      await delay(2000);

      expect(attempts).toBe(3);

      await queue.stop();
    });

    it('deve mover para DLQ após max attempts', async () => {
      const queue = new Queue({
        name: 'test-queue',
        defaultRetryConfig: {
          maxAttempts: 2,
          backoffType: 'fixed',
          backoffDelay: 100
        }
      });

      queue.process(async () => {
        throw new Error('Sempre falha');
      });

      await queue.add({ test: true });

      await delay(2000);

      const stats = await queue.getStats();
      expect(stats.dead).toBe(1);

      await queue.stop();
    });
  });

  describe('Eventos', () => {
    it('deve disparar evento onCompleted', async () => {
      const queue = new Queue({ name: 'test-queue' });
      let completed = false;

      queue.onCompleted(() => {
        completed = true;
      });

      queue.process(async () => {
        // Success
      });

      await queue.add({ test: true });

      await delay(1000);

      expect(completed).toBe(true);

      await queue.stop();
    });

    it('deve disparar evento onFailed', async () => {
      const queue = new Queue({
        name: 'test-queue',
        defaultRetryConfig: { maxAttempts: 1, backoffType: 'fixed', backoffDelay: 0 }
      });

      let failed = false;

      queue.onFailed(() => {
        failed = true;
      });

      queue.process(async () => {
        throw new Error('Falha');
      });

      await queue.add({ test: true });

      await delay(1000);

      expect(failed).toBe(true);

      await queue.stop();
    });

    it('deve disparar evento onRetry', async () => {
      const queue = new Queue({
        name: 'test-queue',
        defaultRetryConfig: {
          maxAttempts: 2,
          backoffType: 'fixed',
          backoffDelay: 100
        }
      });

      let retries = 0;

      queue.onRetry(() => {
        retries++;
      });

      queue.process(async () => {
        throw new Error('Falha');
      });

      await queue.add({ test: true });

      await delay(2000);

      expect(retries).toBeGreaterThan(0);

      await queue.stop();
    });
  });

  describe('Dead Letter Queue', () => {
    it('deve listar jobs na DLQ', async () => {
      const queue = new Queue({
        name: 'test-queue',
        defaultRetryConfig: { maxAttempts: 1, backoffType: 'fixed', backoffDelay: 0 }
      });

      queue.process(async () => {
        throw new Error('Falha');
      });

      await queue.add({ id: 1 });
      await queue.add({ id: 2 });

      await delay(1000);

      const dlq = await queue.getDeadLetterQueue();
      expect(dlq.length).toBe(2);

      await queue.stop();
    });

    it('deve reprocessar job da DLQ', async () => {
      const queue = new Queue({
        name: 'test-queue',
        defaultRetryConfig: { maxAttempts: 1, backoffType: 'fixed', backoffDelay: 0 }
      });

      let attempts = 0;

      queue.process(async () => {
        attempts++;
        if (attempts === 1) {
          throw new Error('Falha inicial');
        }
      });

      const job = await queue.add({ test: true });

      await delay(1000);

      const stats = await queue.getStats();
      expect(stats.dead).toBe(1);

      await queue.retryJob(job.getId());

      await delay(1000);

      const finalStats = await queue.getStats();
      expect(finalStats.completed).toBe(1);

      await queue.stop();
    });
  });

  describe('Controle de Fluxo', () => {
    it('deve pausar e resumir processamento', async () => {
      const queue = new Queue({ name: 'test-queue' });
      let processed = 0;

      queue.process(async () => {
        processed++;
        await delay(100);
      });

      await queue.addBulk([{}, {}, {}, {}]);

      await delay(300);

      queue.pause();
      const processedBeforePause = processed;

      await delay(500);

      expect(processed).toBe(processedBeforePause);

      queue.resume();

      await delay(500);

      expect(processed).toBeGreaterThan(processedBeforePause);

      await queue.stop();
    });
  });

  describe('Estatísticas', () => {
    it('deve retornar estatísticas da fila', async () => {
      const queue = new Queue({ name: 'test-queue' });

      await queue.addBulk([{}, {}, {}]);

      const stats = await queue.getStats();

      expect(stats.pending).toBe(3);
      expect(stats.processing).toBe(0);
      expect(stats.completed).toBe(0);
      expect(stats.failed).toBe(0);
      expect(stats.dead).toBe(0);
    });
  });

  describe('Limpeza', () => {
    it('deve limpar toda a fila', async () => {
      const queue = new Queue({ name: 'test-queue' });

      await queue.addBulk([{}, {}, {}]);

      await queue.clear();

      const size = await queue.size();
      expect(size).toBe(0);
    });
  });
});

