/**
 * Exemplo: Processamento de Emails
 * Demonstra como usar o sistema de filas para processar envios de email
 */

import { Queue, QueueConfig, Logger, LogLevel } from '../src';

// Configuração do logger
const logger = new Logger('EmailExample', LogLevel.INFO);

// Interface do payload de email
interface EmailPayload {
  to: string;
  subject: string;
  body: string;
  from?: string;
}

// Simulação de envio de email
async function sendEmail(email: EmailPayload): Promise<void> {
  logger.info(`📧 Enviando email para ${email.to}`);
  logger.debug(`Assunto: ${email.subject}`);

  // Simula latência de rede
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Simula falha aleatória (10% de chance)
  if (Math.random() < 0.1) {
    throw new Error('Falha na conexão SMTP');
  }

  logger.info(`✅ Email enviado com sucesso para ${email.to}`);
}

async function main() {
  logger.info('🚀 Iniciando processador de emails');

  // Configuração da fila
  const queueConfig: QueueConfig = {
    name: 'email-queue',
    concurrency: 3, // Processa 3 emails simultaneamente
    defaultRetryConfig: {
      maxAttempts: 3,
      backoffType: 'exponential',
      backoffDelay: 1000,
      maxBackoffDelay: 10000
    },
    defaultTimeout: 10000 // 10 segundos de timeout
  };

  // Cria a fila
  const emailQueue = new Queue<EmailPayload>(queueConfig);

  // Registra handlers de eventos
  emailQueue
    .onCompleted((job) => {
      logger.info(`✔️ Job ${job.id} completado: ${job.payload.to}`);
    })
    .onFailed((job, error) => {
      logger.error(`❌ Job ${job.id} falhou definitivamente: ${error.message}`);
    })
    .onRetry((job, attempt) => {
      logger.warn(`🔄 Job ${job.id} tentativa ${attempt}/${job.maxAttempts}`);
    });

  // Define o processador
  emailQueue.process(async (payload) => {
    await sendEmail(payload);
  });

  // Adiciona emails para processar
  const emails: EmailPayload[] = [
    {
      to: 'joao@example.com',
      subject: 'Bem-vindo!',
      body: 'Obrigado por se cadastrar',
      from: 'noreply@app.com'
    },
    {
      to: 'maria@example.com',
      subject: 'Confirmação de Pedido',
      body: 'Seu pedido #123 foi confirmado',
      from: 'pedidos@app.com'
    },
    {
      to: 'pedro@example.com',
      subject: 'Newsletter Semanal',
      body: 'Confira as novidades desta semana',
      from: 'newsletter@app.com'
    },
    {
      to: 'ana@example.com',
      subject: 'Recuperação de Senha',
      body: 'Clique aqui para redefinir sua senha',
      from: 'security@app.com'
    },
    {
      to: 'carlos@example.com',
      subject: 'Promoção Especial',
      body: '50% de desconto em todos os produtos',
      from: 'marketing@app.com'
    }
  ];

  logger.info(`📥 Adicionando ${emails.length} emails à fila`);

  await emailQueue.addBulk(emails, {
    priority: 1,
    retryConfig: {
      maxAttempts: 5,
      backoffType: 'exponential',
      backoffDelay: 2000
    }
  });

  // Aguarda um tempo para processar
  await new Promise((resolve) => setTimeout(resolve, 20000));

  // Exibe estatísticas
  const stats = await emailQueue.getStats();
  logger.info('📊 Estatísticas da fila:');
  logger.info(`  - Pendentes: ${stats.pending}`);
  logger.info(`  - Processando: ${stats.processing}`);
  logger.info(`  - Completados: ${stats.completed}`);
  logger.info(`  - Falhados: ${stats.failed}`);
  logger.info(`  - DLQ: ${stats.dead}`);

  // Para o worker
  await emailQueue.stop();
  logger.info('👋 Processador de emails finalizado');
}

// Executa o exemplo
main().catch((error) => {
  logger.error('Erro fatal:', error);
  process.exit(1);
});

