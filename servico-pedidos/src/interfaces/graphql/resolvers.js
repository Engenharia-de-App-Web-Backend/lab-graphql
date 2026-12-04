// =============================================================================
// TODO (Etapa 1 e Etapa 2): Implementar os resolvers abaixo mantendo-os finos
// (delegando a lógica para orderService e inventoryService recebidos no context).
//
// Obs.: Certifique-se de declarar os tipos e campos correspondentes em typeDefs.js
// antes de iniciar o servidor, pois o Apollo Server valida o alinhamento entre
// schema e resolvers no startup.
// =============================================================================

const resolvers = {
  Query: {
    orders: async (parent, args, { orderService }) => {
      // TODO (Etapa 1): Retornar a lista de pedidos via orderService.listOrders()
      throw new Error('TODO: Implementar resolver Query.orders');
    },

    order: async (parent, { id }, { orderService }) => {
      // TODO (Etapa 1): Buscar um pedido por ID via orderService.findById(id)
      throw new Error('TODO: Implementar resolver Query.order');
    },

    productUpdates: async (parent, { category }, { inventoryService }) => {
      // TODO (Etapa 1): Consumir Server Streaming via inventoryService.streamProductUpdates(category)
      throw new Error('TODO: Implementar resolver Query.productUpdates');
    },
  },

  Mutation: {
    createOrder: async (parent, { input }, { orderService, inventoryService }) => {
      // TODO (Etapa 1): Verificar estoque via inventoryService.checkStock(...)
      // e criar o pedido via orderService.createOrder(...) com status CONFIRMED ou REJECTED
      throw new Error('TODO: Implementar resolver Mutation.createOrder');
    },

    processBatchUpdate: async (parent, args, { inventoryService }) => {
      // TODO (Etapa 1): Disparar Client Streaming via inventoryService.updateStockBatch()
      throw new Error('TODO: Implementar resolver Mutation.processBatchUpdate');
    },

    processLiveOrders: async (parent, { orders }, { inventoryService }) => {
      // TODO (Etapa 1): Disparar Bidirectional Streaming via inventoryService.processLiveOrders(orders)
      throw new Error('TODO: Implementar resolver Mutation.processLiveOrders');
    },
  },

  Order: {
    product: async (parentOrder, args, { inventoryService, loaders }) => {
      // TODO (Etapa 1): Chamar inventoryService.checkStock(parentOrder.productId, parentOrder.quantity)
      // para evidenciar o problema N+1 nos logs do servico-inventario.
      //
      // TODO (Etapa 2): Substituir pela chamada em lote com DataLoader:
      // loaders.productLoader.load(parentOrder.productId)
      throw new Error('TODO: Implementar resolver Order.product');
    },
  },
};

module.exports = resolvers;
