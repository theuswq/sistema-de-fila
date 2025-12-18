# 🤝 Guia de Contribuição

Obrigado por considerar contribuir com o Queue System! Este documento fornece diretrizes para contribuições.

## 📋 Como Contribuir

### 1. Reportar Bugs

Se você encontrou um bug, por favor:

1. Verifique se o bug já não foi reportado nas [Issues](https://github.com/theuswq/sistema-de-fila/issues)
2. Abra uma nova issue com:
   - Descrição clara do problema
   - Passos para reproduzir
   - Comportamento esperado vs atual
   - Versão do Node.js e TypeScript
   - Stack trace se aplicável

### 2. Sugerir Melhorias

Para sugestões de features:

1. Abra uma issue com a tag `enhancement`
2. Descreva a funcionalidade desejada
3. Explique o caso de uso
4. Se possível, sugira uma implementação

### 3. Pull Requests

#### Antes de começar

1. Fork o repositório
2. Clone seu fork: `git clone https://github.com/seu-usuario/sistema-de-fila.git`
3. Crie uma branch: `git checkout -b feature/minha-feature`
4. Configure o upstream: `git remote add upstream https://github.com/theuswq/sistema-de-fila.git`

#### Durante o desenvolvimento

1. Instale as dependências: `npm install`
2. Faça suas alterações
3. Escreva/atualize testes
4. Execute os testes: `npm test`
5. Verifique a cobertura: `npm run test:coverage`
6. Build o projeto: `npm run build`

#### Padrões de Código

- Use TypeScript
- Siga os princípios SOLID
- Mantenha funções pequenas e focadas
- Use nomes descritivos
- Comente apenas o necessário
- Tipos explícitos, evite `any`

#### Testes

- Toda nova funcionalidade deve ter testes
- Mantenha cobertura > 70%
- Testes devem ser isolados
- Use mocks quando necessário

#### Commit Messages

Use Conventional Commits:

```
feat: adiciona suporte a Redis storage
fix: corrige memory leak no Worker
docs: atualiza README com exemplos
test: adiciona testes para RetryPolicy
refactor: melhora performance do dequeue
```

Tipos:
- `feat`: Nova funcionalidade
- `fix`: Correção de bug
- `docs`: Documentação
- `test`: Testes
- `refactor`: Refatoração
- `perf`: Melhoria de performance
- `chore`: Tarefas gerais

#### Enviando o PR

1. Commit suas mudanças: `git commit -m 'feat: adiciona nova feature'`
2. Push para seu fork: `git push origin feature/minha-feature`
3. Abra um Pull Request
4. Preencha o template do PR
5. Aguarde review

### 4. Code Review

Todo PR passa por code review:

- Mantenha PRs pequenos e focados
- Responda aos comentários
- Faça alterações solicitadas
- Seja respeitoso e construtivo

## 🏗️ Arquitetura

### Estrutura do Projeto

```
src/
├─ core/          # Lógica principal
├─ storage/       # Implementações de storage
└─ utils/         # Utilitários
```

### Adicionando um novo Storage

1. Implemente a interface `IQueueStorage`
2. Adicione testes completos
3. Adicione documentação
4. Crie exemplo de uso

Exemplo:

```typescript
export class RedisQueue implements IQueueStorage {
  async enqueue(job: JobData): Promise<void> {
    // Implementação
  }
  // ... outros métodos
}
```

## 🧪 Testes

```bash
# Todos os testes
npm test

# Watch mode
npm run test:watch

# Com coverage
npm run test:coverage
```

## 📝 Documentação

- README.md: Documentação principal
- JSDoc: Documentação inline no código
- Exemplos: Pasta `examples/`

## 🐛 Debug

Para debug, use:

```typescript
import { Logger, LogLevel } from './src';

const logger = new Logger('Debug', LogLevel.DEBUG);
```

## ❓ Dúvidas

Se tiver dúvidas:

1. Verifique a documentação
2. Procure nas issues existentes
3. Abra uma nova issue com a tag `question`

## 📜 Código de Conduta

- Seja respeitoso
- Seja construtivo
- Seja colaborativo
- Seja inclusivo

## 🙏 Agradecimentos

Obrigado por contribuir! Cada contribuição, por menor que seja, é valiosa.

---

**Projeto criado por [theuswq](https://github.com/theuswq)**

