import { RetryPolicy } from '../src/core/RetryPolicy';

describe('RetryPolicy', () => {
  describe('Backoff Fixo', () => {
    it('deve retornar delay fixo', () => {
      const policy = RetryPolicy.fixed(3, 1000);

      expect(policy.getDelay(0)).toBe(1000);
      expect(policy.getDelay(1)).toBe(1000);
      expect(policy.getDelay(2)).toBe(1000);
    });
  });

  describe('Backoff Exponencial', () => {
    it('deve retornar delay exponencial', () => {
      const policy = RetryPolicy.exponential(5, 1000);

      expect(policy.getDelay(0)).toBe(1000); // 1000 * 2^0
      expect(policy.getDelay(1)).toBe(2000); // 1000 * 2^1
      expect(policy.getDelay(2)).toBe(4000); // 1000 * 2^2
      expect(policy.getDelay(3)).toBe(8000); // 1000 * 2^3
    });

    it('deve respeitar delay máximo', () => {
      const policy = RetryPolicy.exponential(5, 1000, 5000);

      expect(policy.getDelay(0)).toBe(1000);
      expect(policy.getDelay(1)).toBe(2000);
      expect(policy.getDelay(2)).toBe(4000);
      expect(policy.getDelay(3)).toBe(5000); // Limitado a 5000
      expect(policy.getDelay(4)).toBe(5000); // Limitado a 5000
    });
  });

  describe('Validação de Retry', () => {
    it('deve validar se pode fazer retry', () => {
      const policy = new RetryPolicy({
        maxAttempts: 3,
        backoffType: 'fixed',
        backoffDelay: 1000
      });

      expect(policy.shouldRetry(0)).toBe(true);
      expect(policy.shouldRetry(1)).toBe(true);
      expect(policy.shouldRetry(2)).toBe(true);
      expect(policy.shouldRetry(3)).toBe(false);
    });
  });

  describe('Políticas Predefinidas', () => {
    it('deve criar política padrão', () => {
      const policy = RetryPolicy.default();
      const config = policy.getConfig();

      expect(config.maxAttempts).toBe(3);
      expect(config.backoffType).toBe('exponential');
      expect(config.backoffDelay).toBe(1000);
    });

    it('deve criar política sem retry', () => {
      const policy = RetryPolicy.noRetry();
      const config = policy.getConfig();

      expect(config.maxAttempts).toBe(1);
      expect(policy.shouldRetry(1)).toBe(false);
    });
  });
});

