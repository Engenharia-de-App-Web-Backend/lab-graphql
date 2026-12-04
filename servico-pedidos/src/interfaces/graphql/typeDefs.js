// =============================================================================
// TODO (Etapa 1): Modele o Schema GraphQL (SDL) completo abaixo.
//
// Requisitos do contrato:
// 1. Enum OrderStatus: CONFIRMED, REJECTED, PENDING
// 2. Types de saída:
//    - Product (productId, available, stockQuantity, message)
//    - Order (id, productId, quantity, status, createdAt, product: Product)
//    - ProductUpdate (productId, category, stockQuantity, timestamp)
//    - BatchUpdateSummary (totalProcessed, message)
//    - LiveOrderResult (orderId, status, message)
// 3. Inputs:
//    - CreateOrderInput (productId, quantity)
//    - LiveOrderInput (orderId, productId, quantity)
// 4. Query:
//    - orders: [Order!]!
//    - order(id: ID!): Order
//    - productUpdates(category: String): [ProductUpdate!]!
// 5. Mutation:
//    - createOrder(input: CreateOrderInput!): Order!
//    - processBatchUpdate: BatchUpdateSummary!
//    - processLiveOrders(orders: [LiveOrderInput!]!): [LiveOrderResult!]!
//
// TODO (Etapa 2):
// - Adicione um campo legado com a diretiva @deprecated(reason: "...")
//   para demonstrar evolução de schema sem versionamento de URL.
// =============================================================================

const typeDefs = `#graphql
  # Defina aqui os enums, types e inputs

  type Query {
    # Defina aqui as queries (orders, order, productUpdates)
    _health: String!
  }

  type Mutation {
    # Defina aqui as mutations (createOrder, processBatchUpdate, processLiveOrders)
    _noop: Boolean
  }
`;

module.exports = typeDefs;
