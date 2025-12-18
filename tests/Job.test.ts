import { Job } from '../src/core/Job';
import { JobStatus } from '../src/core/Interfaces';

describe('Job', () => {
  describe('Criação de Job', () => {
    it('deve criar um job com valores padrão', () => {
      const payload = { message: 'test' };
      const job = new Job('test-queue', payload);

      expect(job.getId()).toBeDefined();
      expect(job.getPayload()).toEqual(payload);
      expect(job.getStatus()).toBe(JobStatus.PENDING);
      expect(job.getData().attempts).toBe(0);
      expect(job.getData().maxAttempts).toBe(3);
      expect(job.getData().priority).toBe(0);
    });

    it('deve criar um job com opções customizadas', () => {
      const payload = { message: 'test' };
      const options = {
        priority: 5,
        timeout: 10000,
        retryConfig: {
          maxAttempts: 5,
          backoffType: 'fixed' as const,
          backoffDelay: 2000
        }
      };

      const job = new Job('test-queue', payload, options);

      expect(job.getData().priority).toBe(5);
      expect(job.getData().timeout).toBe(10000);
      expect(job.getData().maxAttempts).toBe(5);
    });
  });

  describe('Status do Job', () => {
    it('deve atualizar status corretamente', () => {
      const job = new Job('test-queue', { test: true });

      job.setStatus(JobStatus.PROCESSING);
      expect(job.getStatus()).toBe(JobStatus.PROCESSING);
      expect(job.getData().processedAt).toBeDefined();

      job.setStatus(JobStatus.COMPLETED);
      expect(job.getStatus()).toBe(JobStatus.COMPLETED);
      expect(job.getData().completedAt).toBeDefined();
    });

    it('deve identificar job completado', () => {
      const job = new Job('test-queue', { test: true });

      expect(job.isCompleted()).toBe(false);

      job.setStatus(JobStatus.COMPLETED);
      expect(job.isCompleted()).toBe(true);
    });

    it('deve identificar job falho', () => {
      const job = new Job('test-queue', { test: true });

      expect(job.isFailed()).toBe(false);

      job.setStatus(JobStatus.FAILED);
      expect(job.isFailed()).toBe(true);

      job.setStatus(JobStatus.DEAD);
      expect(job.isFailed()).toBe(true);
    });
  });

  describe('Tentativas e Retry', () => {
    it('deve incrementar tentativas', () => {
      const job = new Job('test-queue', { test: true });

      expect(job.getData().attempts).toBe(0);

      job.incrementAttempts();
      expect(job.getData().attempts).toBe(1);

      job.incrementAttempts();
      expect(job.getData().attempts).toBe(2);
    });

    it('deve verificar se pode fazer retry', () => {
      const job = new Job('test-queue', { test: true }, {
        retryConfig: { maxAttempts: 3, backoffType: 'fixed', backoffDelay: 1000 }
      });

      expect(job.canRetry()).toBe(true);

      job.incrementAttempts();
      job.incrementAttempts();
      expect(job.canRetry()).toBe(true);

      job.incrementAttempts();
      expect(job.canRetry()).toBe(false);
    });
  });

  describe('Erro', () => {
    it('deve definir mensagem de erro', () => {
      const job = new Job('test-queue', { test: true });

      job.setError('Erro de teste');
      expect(job.getData().error).toBe('Erro de teste');
    });
  });

  describe('Serialização', () => {
    it('deve serializar e desserializar job', () => {
      const payload = { message: 'test', value: 123 };
      const job = new Job('test-queue', payload, { priority: 5 });

      const serialized = job.toJSON();
      const deserialized = Job.fromData(serialized);

      expect(deserialized.getId()).toBe(job.getId());
      expect(deserialized.getPayload()).toEqual(payload);
      expect(deserialized.getData().priority).toBe(5);
    });
  });
});

