/**
 * Exemplo: Processamento de Pagamentos
 * Demonstra processamento de pagamentos com prioridades e retry
 */

import { Queue, QueueConfig, Logger, LogLevel, JobStatus } from '../src';

// Configuração do logger
const logger = new Logger('PaymentExample', LogLevel.INFO);

// Interface do payload de pagamento
interface PaymentPayload {
  orderId: string;
  amount: number;
  currency: string;
  customerId: string;
  paymentMethod: 'credit_card' | 'pix' | 'boleto';
}

// Resultado do processamento
interface PaymentResult {
  success: boolean;
  transactionId?: string;
  error?: string;
}

// Simulação de processamento de pagamento
async function processPayment(payment: PaymentPayload): Promise<PaymentResult> {
  logger.info(
    `💳 Processando pagamento ${payment.orderId} - ${payment.currency} ${payment.amount}`
  );

  // Simula tempo de processamento variável
  const processingTime = Math.random() * 3000 + 1000;
  await new Promise((resolve) => setTimeout(resolve, processingTime));

  // Simula falhas em 15% dos casos
  if (Math.random() < 0.15) {
    throw new Error('Gateway de pagamento indisponível');
  }

  // Simula rejeição de pagamento em 5% dos casos
  if (Math.random() < 0.05) {
    throw new Error('Pagamento recusado pelo banco');
  }

  const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  logger.info(`✅ Pagamento ${payment.orderId} aprovado: ${transactionId}`);

  return {
    success: true,
    transactionId
  };
}

async function main() {
  logger.info('🚀 Iniciando processador de pagamentos');

  // Configuração da fila
  const queueConfig: QueueConfig = {
    name: 'payment-queue',
    concurrency: 5, // Processa 5 pagamentos simultaneamente
    defaultRetryConfig: {
      maxAttempts: 5,
      backoffType: 'exponential',
      backoffDelay: 2000,
      maxBackoffDelay: 30000
    },
    defaultTimeout: 15000 // 15 segundos de timeout
  };

  // Cria a fila
  const paymentQueue = new Queue<PaymentPayload>(queueConfig);

  // Registra handlers de eventos
  paymentQueue
    .onCompleted((job) => {
      logger.info(
        `✔️ Pagamento ${job.payload.orderId} completado após ${job.attempts} tentativa(s)`
      );
    })
    .onFailed((job, error) => {
      logger.error(
        `❌ Pagamento ${job.payload.orderId} falhou definitivamente: ${error.message}`
      );
      // Aqui você poderia enviar notificação, email, etc.
    })
    .onRetry((job, attempt) => {
      logger.warn(
        `🔄 Reprocessando pagamento ${job.payload.orderId} - Tentativa ${attempt}/${job.maxAttempts}`
      );
    });

  // Define o processador
  paymentQueue.process(async (payload) => {
    await processPayment(payload);
  });

  // Cria pagamentos de exemplo
  const payments: Array<{ payload: PaymentPayload; priority: number }> = [
    {
      payload: {
        orderId: 'ORD-001',
        amount: 199.99,
        currency: 'BRL',
        customerId: 'CUST-123',
        paymentMethod: 'credit_card'
      },
      priority: 1 // Prioridade normal
    },
    {
      payload: {
        orderId: 'ORD-002',
        amount: 49.90,
        currency: 'BRL',
        customerId: 'CUST-456',
        paymentMethod: 'pix'
      },
      priority: 2 // Alta prioridade (PIX é mais rápido)
    },
    {
      payload: {
        orderId: 'ORD-003',
        amount: 1500.00,
        currency: 'BRL',
        customerId: 'CUST-789',
        paymentMethod: 'credit_card'
      },
      priority: 3 // Prioridade máxima (valor alto)
    },
    {
      payload: {
        orderId: 'ORD-004',
        amount: 89.90,
        currency: 'BRL',
        customerId: 'CUST-321',
        paymentMethod: 'boleto'
      },
      priority: 1
    },
    {
      payload: {
        orderId: 'ORD-005',
        amount: 299.90,
        currency: 'BRL',
        customerId: 'CUST-654',
        paymentMethod: 'credit_card'
      },
      priority: 1
    },
    {
      payload: {
        orderId: 'ORD-006',
        amount: 2500.00,
        currency: 'BRL',
        customerId: 'CUST-987',
        paymentMethod: 'pix'
      },
      priority: 3 // Valor alto + PIX
    }
  ];

  logger.info(`📥 Adicionando ${payments.length} pagamentos à fila`);

  // Adiciona os pagamentos com suas prioridades
  for (const { payload, priority } of payments) {
    await paymentQueue.add(payload, {
      priority,
      timeout: 15000,
      retryConfig: {
        maxAttempts: 5,
        backoffType: 'exponential',
        backoffDelay: 3000,
        maxBackoffDelay: 60000
      }
    });
  }

  // Aguarda processamento
  logger.info('⏳ Aguardando processamento...');
  await new Promise((resolve) => setTimeout(resolve, 30000));

  // Exibe estatísticas
  const stats = await paymentQueue.getStats();
  logger.info('\n📊 Estatísticas da fila:');
  logger.info(`  - Pendentes: ${stats.pending}`);
  logger.info(`  - Processando: ${stats.processing}`);
  logger.info(`  - Completados: ${stats.completed}`);
  logger.info(`  - Falhados: ${stats.failed}`);
  logger.info(`  - DLQ (Dead Letter Queue): ${stats.dead}`);

  // Verifica Dead Letter Queue
  if (stats.dead > 0) {
    logger.warn('\n⚠️ Há pagamentos na Dead Letter Queue');
    const deadJobs = await paymentQueue.getDeadLetterQueue();

    for (const job of deadJobs) {
      logger.error(
        `  - ${job.payload.orderId}: ${job.error} (${job.attempts} tentativas)`
      );
    }

    // Opção de reprocessar jobs mortos
    logger.info('\n🔄 Reprocessando jobs da DLQ...');
    const retriedCount = await paymentQueue.retryDeadJobs();
    logger.info(`  - ${retriedCount} jobs reenfileirados`);

    // Aguarda mais um pouco para reprocessar
    await new Promise((resolve) => setTimeout(resolve, 20000));

    // Estatísticas finais
    const finalStats = await paymentQueue.getStats();
    logger.info('\n📊 Estatísticas finais:');
    logger.info(`  - Completados: ${finalStats.completed}`);
    logger.info(`  - DLQ: ${finalStats.dead}`);
  }

  // Para o worker
  await paymentQueue.stop();
  logger.info('\n👋 Processador de pagamentos finalizado');
}

// Executa o exemplo
main().catch((error) => {
  logger.error('Erro fatal:', error);
  process.exit(1);
});

