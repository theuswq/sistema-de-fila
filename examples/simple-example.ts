/**
 * Exemplo Simples: Quick Start
 * Demonstração básica do uso do sistema de filas
 */

import { Queue, Logger, LogLevel } from '../src';

const logger = new Logger('SimpleExample', LogLevel.INFO);

async function main() {
  logger.info('🚀 Iniciando exemplo simples');

  // Cria uma fila
  const queue = new Queue({
    name: 'simple-queue',
    concurrency: 2
  });

  // Contador de jobs processados
  let processed = 0;

  // Registra eventos
  queue
    .onCompleted((job) => {
      processed++;
      logger.info(`✅ Job ${job.id} completado`);
    })
    .onFailed((job, error) => {
      logger.error(`❌ Job ${job.id} falhou: ${error.message}`);
    });

  // Define o processador
  queue.process(async (payload: { task: string; value: number }) => {
    logger.info(`⚙️ Processando tarefa: ${payload.task}`);

    // Simula processamento
    await new Promise((resolve) => setTimeout(resolve, 1000));

    logger.info(`✔️ Tarefa ${payload.task} concluída`);
  });

  // Adiciona alguns jobs
  logger.info('📥 Adicionando jobs à fila');

  await queue.add({ task: 'Enviar email', value: 1 });
  await queue.add({ task: 'Processar pagamento', value: 2 });
  await queue.add({ task: 'Gerar relatório', value: 3 });
  await queue.add({ task: 'Otimizar imagem', value: 4 });
  await queue.add({ task: 'Backup database', value: 5 });

  // Aguarda processamento
  logger.info('⏳ Aguardando processamento...');
  await new Promise((resolve) => setTimeout(resolve, 8000));

  // Exibe estatísticas
  const stats = await queue.getStats();
  logger.info('\n📊 Estatísticas:');
  logger.info(`  - Total processado: ${processed}`);
  logger.info(`  - Completados: ${stats.completed}`);
  logger.info(`  - Pendentes: ${stats.pending}`);
  logger.info(`  - Falhados: ${stats.failed}`);

  // Para o worker
  await queue.stop();
  logger.info('👋 Exemplo finalizado');
}

// Executa
main().catch((error) => {
  logger.error('Erro:', error);
  process.exit(1);
});

