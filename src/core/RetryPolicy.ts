/**
 * Sistema de Filas - RetryPolicy
 * @author theuswq <https://github.com/theuswq>
 */

import { RetryConfig } from './Interfaces';

/**
 * Gerencia a política de retry com backoff
 */
export class RetryPolicy {
  private config: RetryConfig;

  constructor(config: RetryConfig) {
    this.config = config;
  }

  /**
   * Calcula o delay de retry baseado no número da tentativa
   */
  getDelay(attempt: number): number {
    if (this.config.backoffType === 'fixed') {
      return this.config.backoffDelay;
    }

    // Backoff exponencial: delay * (2 ^ attempt)
    const exponentialDelay = this.config.backoffDelay * Math.pow(2, attempt);

    // Limita ao delay máximo se configurado
    if (this.config.maxBackoffDelay) {
      return Math.min(exponentialDelay, this.config.maxBackoffDelay);
    }

    return exponentialDelay;
  }

  /**
   * Verifica se ainda há tentativas disponíveis
   */
  shouldRetry(currentAttempt: number): boolean {
    return currentAttempt < this.config.maxAttempts;
  }

  /**
   * Retorna a configuração de retry
   */
  getConfig(): RetryConfig {
    return { ...this.config };
  }

  /**
   * Cria uma política de retry padrão
   */
  static default(): RetryPolicy {
    return new RetryPolicy({
      maxAttempts: 3,
      backoffType: 'exponential',
      backoffDelay: 1000,
      maxBackoffDelay: 60000
    });
  }

  /**
   * Cria uma política de retry sem retry
   */
  static noRetry(): RetryPolicy {
    return new RetryPolicy({
      maxAttempts: 1,
      backoffType: 'fixed',
      backoffDelay: 0
    });
  }

  /**
   * Cria uma política de retry com backoff linear
   */
  static fixed(attempts: number, delay: number): RetryPolicy {
    return new RetryPolicy({
      maxAttempts: attempts,
      backoffType: 'fixed',
      backoffDelay: delay
    });
  }

  /**
   * Cria uma política de retry com backoff exponencial
   */
  static exponential(
    attempts: number,
    initialDelay: number,
    maxDelay?: number
  ): RetryPolicy {
    return new RetryPolicy({
      maxAttempts: attempts,
      backoffType: 'exponential',
      backoffDelay: initialDelay,
      maxBackoffDelay: maxDelay
    });
  }
}

