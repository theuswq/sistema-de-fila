/**
 * Sistema de Filas - Logger
 * @author theuswq <https://github.com/theuswq>
 */

/**
 * Níveis de log
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4
}

/**
 * Logger simples e configurável para o sistema de filas
 */
export class Logger {
  private level: LogLevel;
  private prefix: string;

  constructor(prefix: string = '', level: LogLevel = LogLevel.INFO) {
    this.prefix = prefix;
    this.level = level;
  }

  /**
   * Define o nível de log
   */
  setLevel(level: LogLevel): void {
    this.level = level;
  }

  /**
   * Log de debug
   */
  debug(message: string, ...args: any[]): void {
    if (this.level <= LogLevel.DEBUG) {
      console.log(this.formatMessage('DEBUG', message), ...args);
    }
  }

  /**
   * Log de informação
   */
  info(message: string, ...args: any[]): void {
    if (this.level <= LogLevel.INFO) {
      console.log(this.formatMessage('INFO', message), ...args);
    }
  }

  /**
   * Log de warning
   */
  warn(message: string, ...args: any[]): void {
    if (this.level <= LogLevel.WARN) {
      console.warn(this.formatMessage('WARN', message), ...args);
    }
  }

  /**
   * Log de erro
   */
  error(message: string, error?: Error | any, ...args: any[]): void {
    if (this.level <= LogLevel.ERROR) {
      console.error(this.formatMessage('ERROR', message), error, ...args);
    }
  }

  /**
   * Formata a mensagem com timestamp e prefix
   */
  private formatMessage(level: string, message: string): string {
    const timestamp = new Date().toISOString();
    const prefixStr = this.prefix ? `[${this.prefix}] ` : '';
    return `[${timestamp}] [${level}] ${prefixStr}${message}`;
  }

  /**
   * Cria um child logger com novo prefix
   */
  child(prefix: string): Logger {
    const childPrefix = this.prefix ? `${this.prefix}:${prefix}` : prefix;
    return new Logger(childPrefix, this.level);
  }
}

/**
 * Instância global do logger
 */
export const logger = new Logger('QueueSystem');

