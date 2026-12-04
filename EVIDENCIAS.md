# Registro de Evidências — Laboratório GraphQL sobre gRPC

**Aluno(a):** _[Preencha seu nome completo]_  
**Repositório:** _[Cole o link do repositório]_  
**Data:** _[DD/MM/2026]_

---

## Etapa 1 — Schema SDL, Resolvers e Problema N+1

### 1.1 Execução da Query `orders` (com subcampo `product`)
_Cole aqui a resposta JSON do Apollo Sandbox / Postman ou insira o print:_

```json
// Cole a resposta aqui
```

### 1.2 Evidência do Problema N+1 nos Logs do `servico-inventario`
_Cole aqui o trecho de terminal demonstrando múltiplas chamadas `CheckStock` para uma única query GraphQL:_

```text
// Cole os logs aqui
```

---

## Etapa 2 — DataLoader (`CheckStockBatch`), `@deprecated` e Depth Limiting

### 2.1 Logs Comprovando o Batching (Redução de N+1 para 1 chamada gRPC)
_Cole aqui os logs do `servico-pedidos` (`[DataLoader]`) e do `servico-inventario` (`CheckStockBatch`):_

```text
// Cole os logs aqui
```

### 2.2 Evolução de Schema (`@deprecated`) e Bloqueio de Profundidade (`depthLimit`)
_Evidencie o aviso de campo depreciado na introspecção e o erro retornado ao ultrapassar a profundidade máxima:_

```json
// Cole a resposta de erro do depthLimit aqui
```

---

## Etapa 3 — Orquestração com Docker Compose

### 3.1 Saída do Comando `docker compose ps`
```text
// Cole a saída do docker compose ps aqui
```

### 3.2 Validação Final via Contêineres (`http://localhost:3000/graphql`)
_Registre a validação da Mutation `createOrder` e da Query `orders` rodando em contêineres:_

```json
// Cole a resposta aqui
```

---

## Reflexão Arquitetural
_Em 1 parágrafo curto, explique em qual cenário do projeto o uso de GraphQL trouxe ganho real sobre o REST e por que o gRPC foi mantido na comunicação interna entre `servico-pedidos` e `servico-inventario`:_

> _[Escreva sua justificativa aqui]_
