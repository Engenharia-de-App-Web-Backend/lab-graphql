# Laboratório: BFF com GraphQL sobre Microsserviços gRPC

Template base da atividade prática de **Engenharia de Aplicações Web Backend**, com foco exclusivo na camada **GraphQL** atuando como *Backend for Frontend (BFF)* sobre os microsserviços gRPC já implementados.

Toda a infraestrutura gRPC (incluindo os 4 padrões oficiais e o RPC em lote `CheckStockBatch` no servidor e no cliente), as rotas REST legadas, os `Dockerfiles` e o `docker-compose.yml` já estão prontos. O seu trabalho concentra-se integralmente na modelagem do **Schema SDL**, na implementação dos **Resolvers** e na mitigação do problema **N+1** com **DataLoader**.

## Estrutura do Repositório

```text
template-lab-graphql-grpc/
├── README.md
├── EVIDENCIAS.md
├── docker-compose.yml                       # [PRONTO] Orquestração multi-container
├── protos/
│   └── inventory.proto                      # [PRONTO] Contrato Protobuf (com CheckStockBatch)
├── servico-inventario/                      # [PRONTO] Microsserviço gRPC completo
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       └── server.js
└── servico-pedidos/
    ├── Dockerfile                           # [PRONTO]
    ├── .env.example
    ├── package.json
    ├── scripts/
    │   └── generate-batch.js
    └── src/
        ├── server.js                        # [PRONTO] Express (REST + Apollo Server + depthLimit)
        ├── services/
        │   ├── InventoryIntegrationService.js # [PRONTO] Cliente gRPC (com checkStockBatch)
        │   └── OrderService.js                # [PRONTO] Repositório em memória com 5 pedidos
        └── interfaces/
            ├── controllers/
            │   └── OrderController.js         # [PRONTO] Rotas REST mantidas
            └── graphql/
                ├── typeDefs.js                # [IMPLEMENTAR] Schema SDL
                ├── resolvers.js               # [IMPLEMENTAR] Resolvers (Query, Mutation, Order.product)
                └── dataloaders.js             # [IMPLEMENTAR] Batching por requisição (Etapa 2)
```

## O que Você Deve Implementar

### Etapa 1 — Schema SDL, Resolvers e Evidência do Problema N+1
1. Instale as dependências em `servico-inventario` e `servico-pedidos` (`npm install`).
2. **`servico-pedidos/src/interfaces/graphql/typeDefs.js`**: Modele o contrato SDL completo contendo:
   - Enum `OrderStatus` (`CONFIRMED`, `REJECTED`, `PENDING`);
   - Tipos de saída: `Product`, `Order` (com subcampo `product: Product`), `ProductUpdate`, `BatchUpdateSummary` e `LiveOrderResult`;
   - Tipos de entrada: `CreateOrderInput` e `LiveOrderInput`;
   - Operações em `Query` (`orders`, `order(id: ID!)`, `productUpdates(category: String)`) e `Mutation` (`createOrder`, `processBatchUpdate`, `processLiveOrders`).
3. **`servico-pedidos/src/interfaces/graphql/resolvers.js`**: Implemente o corpo das assinaturas já fornecidas:
   - `Query`: `orders`, `order`, `productUpdates`;
   - `Mutation`: `createOrder`, `processBatchUpdate`, `processLiveOrders`;
   - `Order.product`: inicialmente realizando a chamada gRPC individual (`inventoryService.checkStock(...)`) para evidenciar o problema **N+1**.
4. Inicie os dois serviços (`npm start`), acesse `http://localhost:3000/graphql`, execute a query abaixo e capture nos logs do `servico-inventario` as múltiplas chamadas `CheckStock`:
   ```graphql
   query ListarPedidosComProduto {
     orders {
       id
       productId
       quantity
       status
       product {
         productId
         available
         stockQuantity
       }
     }
   }
   ```

### Etapa 2 — Resolução do N+1 com DataLoader, `@deprecated` e Segurança
1. **`servico-pedidos/src/interfaces/graphql/dataloaders.js`**: Implemente a função `createProductLoader(inventoryService)` usando `DataLoader`, chamando `inventoryService.checkStockBatch(productIds)` e garantindo que o array retornado preserve exatamente a mesma ordem de `productIds` (dica: indexe o resultado em um `Map`).
2. **`servico-pedidos/src/interfaces/graphql/resolvers.js`**: Atualize `Order.product` para usar `loaders.productLoader.load(parentOrder.productId)` no lugar da chamada individual.
3. **`servico-pedidos/src/interfaces/graphql/typeDefs.js`** e **`resolvers.js`**: Adicione um campo legado com `@deprecated(reason: "...")` mantendo compatibilidade retroativa sem versionar a URL.
4. Reexecute `ListarPedidosComProduto` e comprove nos logs que as N chamadas `CheckStock` foram reduzidas para **1 única chamada `CheckStockBatch`**.
5. Teste a regra `depthLimit(4)` (já configurada em `server.js`) enviando uma query com profundidade maior que 4 níveis e registre o erro de validação.

### Etapa 3 — Validação em Contêineres com Docker Compose
1. Na raiz da atividade, execute:
   ```bash
   docker compose up --build
   ```
2. Verifique os contêineres ativos com `docker compose ps`.
3. Revalide suas Queries e Mutations em `http://localhost:3000/graphql` e preencha o arquivo `EVIDENCIAS.md`.
