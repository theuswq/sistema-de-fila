# ⚡ Quick Start - Sistema de Filas

Guia rápido para começar a usar o sistema de filas em 5 minutos.

## 📦 Instalação

```bash
# Clone o repositório
git clone https://github.com/theuswq/sistema-de-fila.git
cd sistema-de-fila

# Instale as dependências
npm install
```

## 🚀 Primeiro Uso

### 1. Exemplo Básico

Crie um arquivo `test.ts`:

```typescript
import { Queue } from './src';

const queue = new Queue({ name: 'my-first-queue' });

queue.process(async (payload) => {
  console.log('Processando:', payload);
});

await queue.add({ message: 'Hello World!' });

// Aguarda processar
setTimeout(async () => {
  await queue.stop();
}, 2000);
```

Execute:
```bash
npx ts-node test.ts
```

### 2. Rodar Exemplos Prontos

```bash
# Exemplo simples
npm run example:simple

# Exemplo de emails
npm run example:email

# Exemplo de pagamentos
npm run example:payment
```

## 📊 Monitorando a Fila

```typescript
// Ver estatísticas
const stats = await queue.getStats();
console.log(stats);
// { pending: 0, processing: 1, completed: 5, failed: 0, dead: 0 }

// Ver tamanho
const size = await queue.size();
console.log('Jobs na fila:', size);
```

## 🔄 Configurando Retry

```typescript
const queue = new Queue({
  name: 'my-queue',
  defaultRetryConfig: {
    maxAttempts: 5,           // Tenta 5 vezes
    backoffType: 'exponential', // Delay aumenta exponencialmente
    backoffDelay: 1000,       // Começa com 1 segundo
    maxBackoffDelay: 60000    // Máximo 60 segundos
  }
});
```

## ⚡ Aumentando Performance

```typescript
// Processar 10 jobs simultaneamente
const queue = new Queue({
  name: 'fast-queue',
  concurrency: 10
});
```

## 🎯 Usando Prioridades

```typescript
// Prioridade normal
await queue.add({ task: 'normal' }, { priority: 1 });

// Alta prioridade (processa primeiro)
await queue.add({ task: 'urgent' }, { priority: 10 });
```

## 🎪 Eventos

```typescript
queue
  .onCompleted((job) => {
    console.log('✅ Sucesso:', job.id);
  })
  .onFailed((job, error) => {
    console.error('❌ Falha:', error);
  })
  .onRetry((job, attempt) => {
    console.log(`🔄 Tentando novamente (${attempt})`);
  });
```

## ⏸️ Controlando o Fluxo

```typescript
// Pausar processamento
queue.pause();

// Resumir processamento
queue.resume();

// Parar completamente
await queue.stop();
```

## 💀 Dead Letter Queue (DLQ)

```typescript
// Ver jobs que falharam definitivamente
const deadJobs = await queue.getDeadLetterQueue();
console.log('Jobs mortos:', deadJobs.length);

// Reprocessar jobs da DLQ
await queue.retryDeadJobs();
```

## 🧪 Testando

```bash
# Rodar testes
npm test

# Ver cobertura
npm run test:coverage
```

## 📚 Próximos Passos

- Leia o [README completo](README.md)
- Veja os [exemplos avançados](examples/)
- Entenda a [arquitetura](README.md#arquitetura)
- Contribua no projeto [CONTRIBUTING.md](CONTRIBUTING.md)

## ❓ Troubleshooting

### Jobs não estão sendo processados

Verifique se você chamou `queue.process()`:

```typescript
queue.process(async (payload) => {
  // Sua lógica aqui
});
```

### Memory leak

Sempre pare o worker quando terminar:

```typescript
await queue.stop();
```

### Jobs falhando

Verifique os logs e a Dead Letter Queue:

```typescript
const deadJobs = await queue.getDeadLetterQueue();
deadJobs.forEach(job => {
  console.log('Job:', job.id, 'Error:', job.error);
});
```

## 💡 Dicas

1. **Use concorrência** para processar múltiplos jobs
2. **Configure timeout** para evitar jobs travados
3. **Use prioridades** para jobs urgentes
4. **Configure retry** apropriadamente
5. **Monitore a DLQ** regularmente
6. **Adicione logs** no seu processor

## 🆘 Precisa de Ajuda?

- 📖 [Documentação completa](README.md)
- 💬 [Abra uma issue](https://github.com/theuswq/sistema-de-fila/issues)
- 📧 Entre em contato

---

Desenvolvido por **[theuswq](https://github.com/theuswq)** | Feito com ❤️ para a comunidade open source

