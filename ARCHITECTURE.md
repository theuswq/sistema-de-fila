# 🏗️ Arquitetura do Sistema de Filas

Documentação detalhada da arquitetura interna do sistema.

## 📐 Visão Geral

O sistema de filas foi projetado seguindo os princípios SOLID e arquitetura limpa, permitindo extensibilidade e manutenção fácil.

## 🧩 Componentes Principais

### 1. Queue (Fila)

A classe `Queue` é o ponto de entrada principal do sistema. Ela coordena todos os outros componentes.

**Responsabilidades:**
- Aceitar novos jobs
- Gerenciar configuração da fila
- Criar e controlar Workers
- Expor API pública
- Gerenciar eventos

**Diagrama:**
```
┌─────────────────────────────────────┐
│            Queue                    │
│                                     │
│  - config: QueueConfig              │
│  - storage: IQueueStorage           │
│  - worker: Worker                   │
│  - events: QueueEvents              │
│                                     │
│  + add(payload, options)            │
│  + process(processor)               │
│  + stop()                           │
│  + pause() / resume()               │
│  + getStats()                       │
└─────────────────────────────────────┘
```

### 2. Worker (Processador)

O `Worker` é responsável por pegar jobs da fila e processá-los.

**Responsabilidades:**
- Polling de jobs do storage
- Executar processor function
- Gerenciar concorrência
- Implementar retry logic
- Disparar eventos

**Fluxo de Processamento:**
```
┌──────────┐
│  Start   │
└────┬─────┘
     │
     ▼
┌─────────────────┐
│  Process Loop   │◀──────┐
└────┬────────────┘       │
     │                    │
     ▼                    │
┌─────────────────┐       │
│ Dequeue Job     │       │
└────┬────────────┘       │
     │                    │
     ├─ No Job ─────┐     │
     │              │     │
     │         ┌────▼─────┴┐
     │         │   Delay   │
     │         └───────────┘
     │
     ▼
┌─────────────────┐
│  Execute Job    │
└────┬────────────┘
     │
     ├─ Success ──▶ onCompleted
     │
     └─ Error ────▶ Retry Logic
                      │
                      ├─ Can Retry ──▶ Requeue
                      │
                      └─ Max Attempts ──▶ DLQ
```

### 3. Job (Tarefa)

Representa uma unidade de trabalho na fila.

**Propriedades:**
- `id`: Identificador único
- `payload`: Dados do job
- `status`: Estado atual
- `attempts`: Número de tentativas
- `priority`: Prioridade de processamento

**Estados do Job:**
```
   ┌──────────┐
   │ PENDING  │
   └────┬─────┘
        │
        ▼
   ┌──────────┐
   │PROCESSING│
   └────┬─────┘
        │
   ┌────┴────┐
   │         │
   ▼         ▼
SUCCESS   FAILURE
   │         │
   ▼         │
┌──────┐    │
│COMPL │    │
│ETED  │    │
└──────┘    │
            ▼
       ┌─────────┐
       │Can Retry│
       └────┬────┘
            │
       ┌────┴────┐
       │         │
       ▼         ▼
      YES       NO
       │         │
       ▼         ▼
   ┌────────┐ ┌────┐
   │RETRYING│ │DEAD│
   └────┬───┘ └────┘
        │
        └──▶ PENDING
```

### 4. Storage (Armazenamento)

Interface que define como jobs são armazenados e recuperados.

**Interface:**
```typescript
interface IQueueStorage {
  enqueue(job: JobData): Promise<void>;
  dequeue(queueName: string): Promise<JobData | null>;
  updateJob(job: JobData): Promise<void>;
  getJob(jobId: string): Promise<JobData | null>;
  // ... outros métodos
}
```

**Implementações:**
- `InMemoryQueue`: Armazenamento em memória (atual)
- `RedisQueue`: Redis (futuro)
- `PostgreSQLQueue`: PostgreSQL (futuro)

### 5. RetryPolicy (Política de Retry)

Gerencia a lógica de retry com diferentes estratégias de backoff.

**Estratégias:**

**Fixed Backoff:**
```
Tentativa 1: delay = 1000ms
Tentativa 2: delay = 1000ms
Tentativa 3: delay = 1000ms
```

**Exponential Backoff:**
```
Tentativa 1: delay = 1000ms
Tentativa 2: delay = 2000ms
Tentativa 3: delay = 4000ms
Tentativa 4: delay = 8000ms
```

## 🔄 Fluxos de Dados

### Fluxo 1: Adicionar Job

```
Usuario
  │
  ▼
Queue.add()
  │
  ├─ Cria Job
  │
  ├─ Aplica Options
  │
  └─ Storage.enqueue()
       │
       └─ Adiciona à fila
```

### Fluxo 2: Processar Job (Sucesso)

```
Worker Loop
  │
  ▼
Storage.dequeue()
  │
  ├─ Marca PROCESSING
  │
  ▼
Execute Processor
  │
  ├─ Sucesso
  │
  ├─ Marca COMPLETED
  │
  ├─ Storage.updateJob()
  │
  └─ Dispara onCompleted
```

### Fluxo 3: Processar Job (Falha com Retry)

```
Worker Loop
  │
  ▼
Storage.dequeue()
  │
  ├─ Marca PROCESSING
  │
  ▼
Execute Processor
  │
  ├─ Error
  │
  ├─ Incrementa attempts
  │
  ├─ Calcula delay (RetryPolicy)
  │
  ├─ Marca RETRYING
  │
  ├─ Aguarda delay
  │
  ├─ Marca PENDING
  │
  ├─ Storage.enqueue()
  │
  └─ Dispara onRetry
```

### Fluxo 4: Job para DLQ

```
Worker Loop
  │
  ▼
Execute Processor
  │
  ├─ Error
  │
  ├─ attempts >= maxAttempts
  │
  ├─ Marca DEAD
  │
  ├─ Storage.updateJob()
  │
  └─ Dispara onFailed
```

## 🎯 Decisões de Design

### Por que InMemoryQueue?

**Vantagens:**
- Simples de implementar
- Rápido para desenvolvimento
- Não requer infraestrutura externa
- Ideal para testes

**Desvantagens:**
- Dados perdidos em restart
- Não escala entre processos
- Sem persistência

**Futuro:** Redis ou PostgreSQL para produção.

### Por que Polling em vez de Push?

O Worker usa polling (verifica periodicamente) em vez de push (notificação).

**Vantagens:**
- Simples de implementar
- Controle de concorrência fácil
- Funciona com qualquer storage

**Desvantagens:**
- Pequeno delay na detecção de novos jobs
- Usa CPU mesmo sem jobs

**Solução:** Delay adaptativo (1s quando vazio).

### Concorrência

Concorrência é implementada com múltiplos loops de processamento assíncronos:

```typescript
for (let i = 0; i < concurrency; i++) {
  this.processLoop(); // Não aguarda
}
```

Cada loop processa jobs independentemente.

## 🔌 Extensibilidade

### Adicionar novo Storage

1. Implemente `IQueueStorage`
2. Passe no constructor:

```typescript
const redisStorage = new RedisQueue();
const queue = new Queue(config, redisStorage);
```

### Adicionar novos eventos

1. Adicione em `QueueEvents`:

```typescript
interface QueueEvents {
  onProgress?: (job, progress) => void;
  // ...
}
```

2. Dispare no Worker:

```typescript
if (this.events.onProgress) {
  await this.events.onProgress(job, 50);
}
```

## 🧪 Testabilidade

### Inversão de Dependência

`Queue` depende de `IQueueStorage`, não de implementação concreta:

```typescript
// Teste
const mockStorage = new MockStorage();
const queue = new Queue(config, mockStorage);
```

### Separação de Responsabilidades

Cada classe tem uma responsabilidade única:
- `Queue`: API pública
- `Worker`: Processamento
- `Job`: Representação de dados
- `Storage`: Persistência

## 📊 Performance

### Complexidade

- `enqueue`: O(log n) - inserção ordenada por prioridade
- `dequeue`: O(n) - busca linear por job PENDING
- `getJob`: O(1) - busca em Map

### Otimizações Futuras

1. **Heap para prioridades**: O(log n) dequeue
2. **Index por status**: O(1) dequeue
3. **Batch processing**: Processar múltiplos jobs juntos
4. **Connection pooling**: Para Redis/PostgreSQL

## 🔒 Confiabilidade

### Tratamento de Erros

- Try/catch em todos os pontos críticos
- Logs estruturados
- Graceful shutdown
- Retry automático

### Garantias

- **At-least-once delivery**: Job pode ser processado múltiplas vezes
- **No garantia de ordem**: Exceto por prioridade
- **No distributed lock**: Ainda não implementado

## 🚀 Escalabilidade

### Horizontal (Futuro)

Com Redis/PostgreSQL, múltiplos workers podem processar a mesma fila:

```
Worker 1 ──┐
Worker 2 ──┼──▶ Redis Queue
Worker 3 ──┘
```

### Vertical

Aumente concorrência:

```typescript
const queue = new Queue({ concurrency: 100 });
```

## 📚 Referências

Design inspirado por:
- BullMQ: https://github.com/taskforcesh/bullmq
- RabbitMQ: https://www.rabbitmq.com/
- AWS SQS: https://aws.amazon.com/sqs/

Padrões aplicados:
- Strategy Pattern (RetryPolicy)
- Observer Pattern (Events)
- Dependency Injection (Storage)
- Factory Pattern (Job creation)

---

**Desenvolvido por [theuswq](https://github.com/theuswq)**

