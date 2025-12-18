# 🚀 Sistema de Filas (Queue System)

Sistema de filas profissional implementado do zero em TypeScript para processamento assíncrono de tarefas, com suporte a retry, concorrência, priorização e Dead Letter Queue.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green)](https://nodejs.org/)
[![Jest](https://img.shields.io/badge/Jest-29-red)](https://jestjs.io/)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

## 📋 Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Arquitetura](#arquitetura)
- [Funcionalidades](#funcionalidades)
- [Instalação](#instalação)
- [Uso Básico](#uso-básico)
- [Exemplos Avançados](#exemplos-avançados)
- [API Reference](#api-reference)
- [Testes](#testes)
- [Casos de Uso](#casos-de-uso)
- [Roadmap](#roadmap)
- [Contribuindo](#contribuindo)
- [Licença](#licença)

## 📖 Sobre o Projeto

Este é um sistema de filas genérico e reutilizável para processamento assíncrono de tarefas, inspirado em soluções como **BullMQ**, **RabbitMQ** e **AWS SQS**, porém **implementado do zero** para fins educacionais e de portfólio.

### Por que este projeto?

- 🎓 **Educacional**: Entenda como sistemas de filas funcionam internamente
- 🏗️ **Arquitetura Limpa**: Código bem estruturado seguindo princípios SOLID
- 🔧 **Extensível**: Fácil de adicionar novos storage adapters (Redis, PostgreSQL, etc)
- 🚀 **Pronto para Produção**: Com testes, logs, retry policies e error handling
- 📦 **Zero Dependências**: Implementado do zero (exceto utilitários básicos)

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                        Queue System                          │
│                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────────────────┐  │
│  │  Queue   │───▶│  Worker  │───▶│  Job Processor       │  │
│  │          │    │          │    │  (User Function)     │  │
│  └────┬─────┘    └────┬─────┘    └──────────────────────┘  │
│       │               │                                      │
│       │               │                                      │
│       ▼               ▼                                      │
│  ┌─────────────────────────────┐                            │
│  │     IQueueStorage           │                            │
│  │  (InMemoryQueue / Redis)    │                            │
│  └─────────────────────────────┘                            │
│                                                              │
│  ┌──────────┐    ┌──────────────┐    ┌─────────────────┐   │
│  │   Job    │    │ RetryPolicy  │    │  Logger/Utils   │   │
│  └──────────┘    └──────────────┘    └─────────────────┘   │
└─────────────────────────────────────────────────────────────┘

                    Fluxo de Processamento

    ┌─────────────┐
    │   Add Job   │
    └──────┬──────┘
           │
           ▼
    ┌─────────────┐
    │   PENDING   │◀─────┐
    └──────┬──────┘      │
           │             │ Retry
           ▼             │
    ┌─────────────┐      │
    │ PROCESSING  │      │
    └──────┬──────┘      │
           │             │
      ┌────┴────┐        │
      │         │        │
      ▼         ▼        │
  SUCCESS    FAILURE     │
      │         │        │
      ▼         └────────┘
┌──────────┐   (max attempts)
│COMPLETED │        │
└──────────┘        ▼
              ┌──────────┐
              │   DEAD   │
              │  (DLQ)   │
              └──────────┘
```

### Estrutura de Pastas

```
/src
 ├─ core/
 │   ├─ Interfaces.ts      # Tipos e interfaces
 │   ├─ Job.ts             # Classe Job
 │   ├─ Queue.ts           # Classe Queue principal
 │   ├─ Worker.ts          # Processador de jobs
 │   └─ RetryPolicy.ts     # Política de retry
 ├─ storage/
 │   └─ InMemoryQueue.ts   # Storage em memória
 ├─ utils/
 │   ├─ Logger.ts          # Sistema de logs
 │   └─ Delay.ts           # Utilitários de delay
 └─ index.ts               # Export principal

/examples
 ├─ email-processor.ts     # Exemplo: processamento de emails
 └─ payment-processor.ts   # Exemplo: processamento de pagamentos

/tests
 ├─ Job.test.ts
 ├─ Queue.test.ts
 ├─ RetryPolicy.test.ts
 └─ InMemoryQueue.test.ts
```

## ✨ Funcionalidades

### Core Features

- ✅ **Múltiplas Filas**: Crie quantas filas precisar
- ✅ **Payload Genérico**: Suporte a qualquer tipo de dado com TypeScript
- ✅ **Processamento Assíncrono**: Workers independentes
- ✅ **Controle de Concorrência**: Defina quantos jobs processar simultaneamente
- ✅ **Priorização**: Jobs com maior prioridade são processados primeiro
- ✅ **Timeout**: Limite de tempo por job
- ✅ **Pause/Resume**: Controle de fluxo da fila

### Reliability Features

- 🔄 **Retry Automático**: Com backoff exponencial ou fixo
- 💀 **Dead Letter Queue (DLQ)**: Jobs que falham definitivamente
- 🔁 **Reprocessamento**: Reprocesse jobs da DLQ
- 📊 **Estatísticas**: Monitore o estado da fila
- 🎯 **Estados do Job**: `pending`, `processing`, `completed`, `failed`, `dead`

### Developer Experience

- 🎪 **Event Handlers**: `onCompleted`, `onFailed`, `onRetry`
- 📝 **Logger Integrado**: Logs estruturados e configuráveis
- 🧪 **100% Testado**: Cobertura completa com Jest
- 🎨 **TypeScript**: Totalmente tipado
- 📖 **Documentação**: Código bem documentado

## 📦 Instalação

```bash
# Clone o repositório
git clone https://github.com/theuswq/sistema-de-fila.git

# Entre na pasta
cd queue-system

# Instale as dependências
npm install

# Build do projeto
npm run build
```

## 🚀 Uso Básico

### Exemplo Simples

```typescript
import { Queue } from './src';

// Cria uma fila
const queue = new Queue({
  name: 'my-queue',
  concurrency: 3 // Processa 3 jobs simultaneamente
});

// Define o processador
queue.process(async (payload) => {
  console.log('Processando:', payload);
  // Sua lógica aqui
});

// Adiciona jobs
await queue.add({ userId: 123, action: 'send-email' });
await queue.add({ userId: 456, action: 'generate-report' });

// Para o worker quando terminar
await queue.stop();
```

### Com Eventos

```typescript
const queue = new Queue({ name: 'notification-queue' });

queue
  .onCompleted((job) => {
    console.log('✅ Job completado:', job.id);
  })
  .onFailed((job, error) => {
    console.error('❌ Job falhou:', job.id, error);
  })
  .onRetry((job, attempt) => {
    console.log(`🔄 Tentativa ${attempt}/${job.maxAttempts}`);
  });

queue.process(async (payload) => {
  // Processar...
});
```

### Com Retry Policy

```typescript
const queue = new Queue({
  name: 'payment-queue',
  defaultRetryConfig: {
    maxAttempts: 5,
    backoffType: 'exponential',
    backoffDelay: 1000,
    maxBackoffDelay: 30000
  }
});

// Ou por job individual
await queue.add(
  { paymentId: '123' },
  {
    retryConfig: {
      maxAttempts: 3,
      backoffType: 'fixed',
      backoffDelay: 5000
    }
  }
);
```

### Com Prioridade e Timeout

```typescript
// Job de alta prioridade com timeout de 10 segundos
await queue.add(
  { urgent: true },
  {
    priority: 10, // Maior = mais prioritário
    timeout: 10000 // 10 segundos
  }
);
```

## 📚 Exemplos Avançados

### Processamento de Emails

```typescript
interface EmailPayload {
  to: string;
  subject: string;
  body: string;
}

const emailQueue = new Queue<EmailPayload>({
  name: 'email-queue',
  concurrency: 5
});

emailQueue.process(async (email) => {
  await sendEmail(email);
});

await emailQueue.add({
  to: 'user@example.com',
  subject: 'Welcome!',
  body: 'Thanks for signing up'
});
```

### Processamento de Pagamentos

```typescript
interface PaymentPayload {
  orderId: string;
  amount: number;
  customerId: string;
}

const paymentQueue = new Queue<PaymentPayload>({
  name: 'payment-queue',
  concurrency: 3,
  defaultTimeout: 15000
});

paymentQueue
  .onCompleted((job) => {
    console.log(`💳 Pagamento ${job.payload.orderId} processado`);
  })
  .onFailed((job, error) => {
    // Notificar cliente, enviar email, etc.
    console.error(`❌ Pagamento falhou: ${error.message}`);
  });

paymentQueue.process(async (payment) => {
  return await processPayment(payment);
});
```

Para exemplos completos, veja:
- [examples/email-processor.ts](examples/email-processor.ts)
- [examples/payment-processor.ts](examples/payment-processor.ts)

## 📖 API Reference

### Queue

#### Constructor

```typescript
new Queue<T>(config: QueueConfig, storage?: IQueueStorage)
```

#### Métodos

| Método | Descrição |
|--------|-----------|
| `add(payload, options?)` | Adiciona um job à fila |
| `addBulk(payloads, options?)` | Adiciona múltiplos jobs |
| `process(processor)` | Inicia o processamento |
| `stop()` | Para o worker gracefully |
| `pause()` | Pausa o processamento |
| `resume()` | Resume o processamento |
| `size()` | Retorna tamanho da fila |
| `getStats()` | Retorna estatísticas |
| `getJob(jobId)` | Busca um job pelo ID |
| `getDeadLetterQueue()` | Retorna jobs da DLQ |
| `retryJob(jobId)` | Reprocessa um job |
| `retryDeadJobs()` | Reprocessa todos jobs da DLQ |
| `clear()` | Limpa a fila |
| `onCompleted(handler)` | Registra evento de sucesso |
| `onFailed(handler)` | Registra evento de falha |
| `onRetry(handler)` | Registra evento de retry |

### Job Options

```typescript
interface JobOptions {
  priority?: number;        // Prioridade (maior = mais importante)
  timeout?: number;         // Timeout em ms
  delay?: number;           // Delay antes de processar
  retryConfig?: RetryConfig;
}
```

### Queue Config

```typescript
interface QueueConfig {
  name: string;
  concurrency?: number;           // Padrão: 1
  defaultRetryConfig?: RetryConfig;
  defaultTimeout?: number;
}
```

### Retry Config

```typescript
interface RetryConfig {
  maxAttempts: number;
  backoffType: 'fixed' | 'exponential';
  backoffDelay: number;           // Em milissegundos
  maxBackoffDelay?: number;
}
```

### Job Status

```typescript
enum JobStatus {
  PENDING = 'pending',      // Aguardando processamento
  PROCESSING = 'processing', // Sendo processado
  COMPLETED = 'completed',   // Completado com sucesso
  FAILED = 'failed',         // Falhou (mas pode retry)
  RETRYING = 'retrying',     // Aguardando retry
  DEAD = 'dead'              // Falhou definitivamente (DLQ)
}
```

## 🧪 Testes

```bash
# Rodar todos os testes
npm test

# Rodar com watch mode
npm run test:watch

# Rodar com coverage
npm run test:coverage
```

### Cobertura de Testes

- ✅ Job creation e lifecycle
- ✅ Retry policies (fixed e exponential backoff)
- ✅ Queue storage (enqueue, dequeue, priorização)
- ✅ Worker processamento e concorrência
- ✅ Timeout handling
- ✅ Dead Letter Queue
- ✅ Event handlers

## 💡 Casos de Uso

### 1. Envio de Emails em Massa

```typescript
const emailQueue = new Queue({ name: 'emails', concurrency: 10 });
emailQueue.process(async (email) => await sendEmail(email));

// Adiciona milhares de emails
await emailQueue.addBulk(subscriberEmails);
```

### 2. Processamento de Imagens

```typescript
const imageQueue = new Queue({ name: 'images', concurrency: 3 });
imageQueue.process(async (image) => {
  await resizeImage(image);
  await optimizeImage(image);
  await uploadToS3(image);
});
```

### 3. Web Scraping

```typescript
const scrapeQueue = new Queue({
  name: 'scraper',
  concurrency: 5,
  defaultRetryConfig: {
    maxAttempts: 5,
    backoffType: 'exponential',
    backoffDelay: 2000
  }
});

scrapeQueue.process(async (url) => await scrapeWebsite(url));
```

### 4. Notificações Push

```typescript
const notificationQueue = new Queue({ name: 'notifications', concurrency: 20 });
notificationQueue.process(async (notification) => {
  await sendPushNotification(notification);
});
```

### 5. Relatórios e Analytics

```typescript
const reportQueue = new Queue({
  name: 'reports',
  concurrency: 2,
  defaultTimeout: 60000 // 1 minuto
});

reportQueue.process(async (report) => {
  await generatePDFReport(report);
  await sendReportByEmail(report);
});
```

## 🛠️ Desenvolvimento

```bash
# Rodar exemplo de emails
npm run example:email

# Rodar exemplo de pagamentos
npm run example:payment

# Build do projeto
npm run build

# Desenvolvimento com watch
npm run dev
```

## 🗺️ Roadmap

### v1.0 (Atual)
- [x] Sistema de filas básico
- [x] Retry com backoff
- [x] Concorrência
- [x] Dead Letter Queue
- [x] Testes completos

### v2.0 (Futuro)
- [ ] **Redis Storage**: Persistência com Redis
- [ ] **PostgreSQL Storage**: Persistência com banco de dados
- [ ] **Rate Limiting**: Limite de jobs por segundo
- [ ] **Scheduled Jobs**: Jobs agendados (cron-like)
- [ ] **Job Progress**: Tracking de progresso em tempo real
- [ ] **Metrics**: Prometheus/Grafana integration
- [ ] **Dashboard Web**: Interface visual para monitoramento
- [ ] **Clustering**: Múltiplos workers distribuídos
- [ ] **Job Dependencies**: Jobs que dependem de outros
- [ ] **Webhooks**: Notificações via webhook

### v3.0 (Ideias)
- [ ] GraphQL API
- [ ] REST API para controle remoto
- [ ] CLI tool
- [ ] Docker images
- [ ] Kubernetes operators

## 🤝 Contribuindo

Contribuições são bem-vindas! Siga estes passos:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

### Padrões de Código

- Use TypeScript
- Siga os princípios SOLID
- Escreva testes para novas features
- Mantenha cobertura de testes > 70%
- Use ESLint e Prettier

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👨‍💻 Autor

Desenvolvido por **[theuswq](https://github.com/theuswq)** como projeto educacional e de portfólio.

## 🙏 Agradecimentos

Inspirado por:
- [BullMQ](https://github.com/taskforcesh/bullmq)
- [RabbitMQ](https://www.rabbitmq.com/)
- [AWS SQS](https://aws.amazon.com/sqs/)
- [Bee-Queue](https://github.com/bee-queue/bee-queue)

---

⭐ Se este projeto foi útil, considere dar uma estrela!

📧 Dúvidas? Abra uma [issue](https://github.com/theuswq/sistema-de-fila/issues)

