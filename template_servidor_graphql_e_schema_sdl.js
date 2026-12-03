/**
 * ============================================================================
 * TEMPLATE BASE — BFF GRAPHQL (servico-pedidos)
 * Disciplina: Engenharia de Aplicações Web Backend
 * ============================================================================
 *
 * Este arquivo consolida o ponto de partida executável para o laboratório:
 *   1. Schema SDL (pode ser extraído para src/graphql/schema.graphql)
 *   2. Serviço de Pedidos em Memória (pode ser extraído para src/services/OrderService.js)
 *   3. Fábrica de DataLoader (Etapa 2 — mitigação do problema N+1)
 *   4. Resolvers Finos (pode ser extraído para src/graphql/resolvers.js)
 *   5. Servidor Express + Apollo Server 4 + Depth Limit
 *
 * Dependências esperadas no package.json do servico-pedidos:
 *   npm install express cors @apollo/server graphql
 *   npm install dataloader graphql-depth-limit   (necessários na Etapa 2)
 */

const express = require('express');
const cors = require('cors');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');

// Carregamento opcional dos pacotes da Etapa 2 para permitir execução já na Etapa 1
let DataLoader = null;
let depthLimit = null;
try {
  DataLoader = require('dataloader');
} catch (_) {
  console.warn('[Aviso] Pacote "dataloader" ainda não instalado (requerido na Etapa 2).');
}
try {
  depthLimit = require('graphql-depth-limit');
} catch (_) {
  console.warn('[Aviso] Pacote "graphql-depth-limit" ainda não instalado (requerido na Etapa 2).');
}

// ============================================================================
// 1. SCHEMA DEFINITION LANGUAGE (SDL)
// Dica: Em produção e na estrutura final do lab, mova este conteúdo para
//       src/graphql/schema.graphql e carregue com fs.readFileSync().
// ============================================================================
const typeDefs = `#graphql
  """
  Status possíveis de um pedido processado pelo BFF.
  """
  enum OrderStatus {
    CONFIRMED
    REJECTED
    PENDING
  }

  """
  Representa os dados de estoque de um produto obtidos via gRPC no servico-inventario.
  """
  type Product {
    id: ID!
    name: String
    """
    TODO (Etapa 2): Marcar este campo como @deprecated(reason: "Utilize o campo stockQuantity.")
    e expor o novo campo stockQuantity: Int! mantendo compatibilidade retroativa.
    """
    availableQuantity: Int!
    inStock: Boolean!
  }

  """
  Entidade principal de Pedido mantida pelo servico-pedidos.
  """
  type Order {
    id: ID!
    quantity: Int!
    status: OrderStatus!
    createdAt: String!
    """
    Campo relacional resolvido sob demanda via gRPC (Order.product).
    Se o cliente não solicitar este campo na query, nenhuma chamada gRPC é disparada.
    """
    product: Product
  }

  """
  Payload de entrada validado para criação de novos pedidos.
  """
  input CreateOrderInput {
    productId: ID!
    quantity: Int!
  }

  """
  Resumo retornado após o processamento em lote via Client Streaming gRPC.
  """
  type BatchUpdateSummary {
    totalProcessed: Int!
    message: String!
  }

  type Query {
    """
    Lista todos os pedidos cadastrados em memória.
    """
    orders: [Order!]!

    """
    Busca um pedido específico pelo seu identificador.
    """
    order(id: ID!): Order
  }

  type Mutation {
    """
    Valida estoque via Unary RPC (CheckStock) e registra o pedido.
    """
    createOrder(input: CreateOrderInput!): Order!

    """
    Dispara a atualização de estoque em lote via Client Streaming (UpdateStockBatch).
    """
    updateStockBatch: BatchUpdateSummary!
  }
`;

// ============================================================================
// 2. CAMADA DE DOMÍNIO — OrderService (Persistência em Memória)
// Dica: Extraia para src/services/OrderService.js
// ============================================================================
class OrderService {
  constructor() {
    // Pré-populado com 5 pedidos de diferentes produtos para facilitar a
    // observação do problema N+1 na Etapa 2.
    this.orders = [
      { id: 'ORD-1001', productId: 'PROD-01', quantity: 2, status: 'CONFIRMED', createdAt: new Date().toISOString() },
      { id: 'ORD-1002', productId: 'PROD-02', quantity: 1, status: 'CONFIRMED', createdAt: new Date().toISOString() },
      { id: 'ORD-1003', productId: 'PROD-03', quantity: 5, status: 'PENDING',   createdAt: new Date().toISOString() },
      { id: 'ORD-1004', productId: 'PROD-04', quantity: 3, status: 'CONFIRMED', createdAt: new Date().toISOString() },
      { id: 'ORD-1005', productId: 'PROD-05', quantity: 1, status: 'REJECTED',  createdAt: new Date().toISOString() },
    ];
    this.sequence = 1006;
  }

  findAll() {
    return this.orders;
  }

  findById(id) {
    return this.orders.find((order) => order.id === id) || null;
  }

  create({ productId, quantity, status }) {
    const newOrder = {
      id: `ORD-${this.sequence++}`,
      productId,
      quantity,
      status,
      createdAt: new Date().toISOString(),
    };
    this.orders.push(newOrder);
    return newOrder;
  }
}

// ============================================================================
// 3. INTEGRAÇÃO COM O MICROSSERVIÇO DE INVENTÁRIO (gRPC)
// Tenta importar o InventoryIntegrationService.js do lab anterior de gRPC.
// Caso o arquivo ainda não exista no diretório, utiliza um stub local para
// manter este template 100% executável de imediato.
// ============================================================================
function loadInventoryService() {
  try {
    const InventoryIntegrationService = require('./services/InventoryIntegrationService');
    return new InventoryIntegrationService();
  } catch (_) {
    console.warn('[Aviso] ./services/InventoryIntegrationService não encontrado. Usando stub local de simulação gRPC.');
    return {
      async checkStock(productId, requestedQuantity = 1) {
        console.log(`[gRPC STUB] CheckStock chamado para product_id=${productId}`);
        const available = productId === 'PROD-05' ? 0 : 25;
        return {
          product_id: productId,
          name: `Produto ${productId}`,
          available_quantity: available,
          in_stock: available >= requestedQuantity,
        };
      },
      async checkStockBatch(productIds) {
        console.log(`[gRPC STUB] CheckStockBatch chamado em LOTE para [${productIds.join(', ')}]`);
        return productIds.map((id) => ({
          product_id: id,
          name: `Produto ${id}`,
          available_quantity: id === 'PROD-05' ? 0 : 25,
          in_stock: id !== 'PROD-05',
        }));
      },
      async updateStockBatch() {
        console.log('[gRPC STUB] UpdateStockBatch (Client Streaming) executado.');
        return {
          total_processed: 1000,
          message: 'Lote simulado processado com sucesso.',
        };
      },
    };
  }
}

// ============================================================================
// 4. FÁBRICA DE DATALOADER (ETAPA 2 — OTIMIZAÇÃO N+1)
// IMPORTANTE: Deve ser instanciado a CADA requisição dentro do context()
//             para evitar vazamento de cache entre requisições distintas.
// ============================================================================
function createProductLoader(inventoryService) {
  if (!DataLoader) return null;

  return new DataLoader(async (productIds) => {
    /**
     * TODO (Etapa 2):
     * 1. Invocar inventoryService.checkStockBatch(productIds) via gRPC.
     * 2. Garantir que o array retornado tenha o MESMO tamanho e a MESMA ordem
     *    do array de entrada `productIds` (contrato obrigatório do DataLoader).
     */
    const products = await inventoryService.checkStockBatch(productIds);
    const productMap = new Map(products.map((p) => [p.product_id, p]));

    return productIds.map((id) => {
      const item = productMap.get(id);
      if (!item) return null;
      return {
        id: item.product_id,
        name: item.name || `Produto ${item.product_id}`,
        availableQuantity: item.available_quantity ?? 0,
        inStock: Boolean(item.in_stock),
      };
    });
  });
}

// ============================================================================
// 5. RESOLVERS FINOS (Adaptadores de Entrada)
// Regra arquitetural: Nunca instanciar clientes gRPC ou regras de negócio aqui.
//                     Utilize sempre os serviços injetados via `context`.
// ============================================================================
const resolvers = {
  Query: {
    orders: (_, __, { orderService }) => {
      return orderService.findAll();
    },

    order: (_, { id }, { orderService }) => {
      return orderService.findById(id);
    },
  },

  Mutation: {
    createOrder: async (_, { input }, { orderService, inventoryService }) => {
      const { productId, quantity } = input;

      if (quantity <= 0) {
        throw new Error('A quantidade do pedido deve ser maior que zero.');
      }

      // Consulta síncrona (Unary RPC) ao servico-inventario
      const stockResponse = await inventoryService.checkStock(productId, quantity);
      const isAvailable = Boolean(stockResponse.in_stock ?? stockResponse.available);
      const status = isAvailable ? 'CONFIRMED' : 'REJECTED';

      return orderService.create({ productId, quantity, status });
    },

    updateStockBatch: async (_, __, { inventoryService }) => {
      // Reaproveita o Client Streaming já construído na atividade de gRPC
      const summary = await inventoryService.updateStockBatch();
      return {
        totalProcessed: summary.total_processed ?? 0,
        message: summary.message ?? 'Atualização em lote concluída.',
      };
    },
  },

  Order: {
    /**
     * Resolver de campo relacional: só é executado se o cliente pedir `product { ... }`.
     */
    product: async (parent, _, { inventoryService, loaders }) => {
      // ======================================================================
      // ETAPA 1 (Ingênua — evidencia o problema N+1 nos logs do inventário):
      // ======================================================================
      const stock = await inventoryService.checkStock(parent.productId, parent.quantity);
      return {
        id: stock.product_id || parent.productId,
        name: stock.name || `Produto ${parent.productId}`,
        availableQuantity: stock.available_quantity ?? 0,
        inStock: Boolean(stock.in_stock ?? stock.available),
      };

      // ======================================================================
      // TODO (Etapa 2): Substituir o bloco acima pela chamada em lote abaixo
      //                 utilizando o DataLoader instanciado no context:
      //
      // return loaders.productLoader.load(parent.productId);
      // ======================================================================
    },
  },
};

// ============================================================================
// 6. BOOTSTRAP DO SERVIDOR EXPRESS + APOLLO SERVER 4
// ============================================================================
async function startServer() {
  const PORT = process.env.PORT || 3000;
  const app = express();

  const orderService = new OrderService();
  const inventoryService = loadInventoryService();

  // Regras de validação estática (AST) executadas antes de qualquer resolver
  const validationRules = [];
  if (depthLimit) {
    // Etapa 2: Bloqueia consultas com profundidade superior a 4 níveis
    validationRules.push(depthLimit(4));
  }

  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    validationRules,
    introspection: true, // Mantido habilitado para inspeção didática (@deprecated)
  });

  await apolloServer.start();

  app.use(
    '/graphql',
    cors(),
    express.json(),
    expressMiddleware(apolloServer, {
      // Executado a CADA requisição HTTP recebida em /graphql
      context: async ({ req }) => ({
        headers: req.headers,
        orderService,
        inventoryService,
        loaders: {
          productLoader: createProductLoader(inventoryService),
        },
      }),
    })
  );

  // Healthcheck simples para monitoramento / Docker
  app.get('/health', (_, res) => {
    res.json({ status: 'ok', service: 'servico-pedidos-graphql' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 BFF GraphQL rodando em http://localhost:${PORT}/graphql`);
  });
}

startServer().catch((error) => {
  console.error('❌ Falha crítica ao iniciar o servidor GraphQL:', error);
  process.exit(1);
});