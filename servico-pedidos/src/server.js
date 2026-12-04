const express = require('express');
const dotenv = require('dotenv');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');
const depthLimit = require('graphql-depth-limit');

dotenv.config();

// Serviços e Controllers já existentes
const InventoryIntegrationService = require('./services/InventoryIntegrationService');
const OrderService = require('./services/OrderService');
const OrderController = require('./interfaces/controllers/OrderController');

// Camada de Interface GraphQL
const typeDefs = require('./interfaces/graphql/typeDefs');
const resolvers = require('./interfaces/graphql/resolvers');
const { createProductLoader } = require('./interfaces/graphql/dataloaders');

async function startServer() {
  const app = express();
  app.use(express.json());

  // Serviços compartilhados entre REST e GraphQL
  const inventoryService = new InventoryIntegrationService();
  const orderService = new OrderService();
  const orderController = new OrderController(inventoryService);

  // =========================================================================
  // 1. Rotas da API REST (mantidas do laboratório anterior)
  // =========================================================================
  app.post('/orders', orderController.createOrder);
  app.get('/orders/updates', orderController.streamUpdates);
  app.post('/orders/batch-update', orderController.processBatchUpdate);
  app.post('/orders/live', orderController.liveProcessing);

  // =========================================================================
  // 2. Endpoint GraphQL (Apollo Server 4)
  // =========================================================================
  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    validationRules: [depthLimit(4)],
  });

  await apolloServer.start();

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async () => ({
        inventoryService,
        orderService,
        loaders: {
          productLoader: createProductLoader(inventoryService),
        },
      }),
    })
  );

  const PORT = process.env.PORT || 3000;

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Serviço de Pedidos rodando na porta ${PORT}`);
    console.log(`-> REST Unary:         POST http://localhost:${PORT}/orders`);
    console.log(`-> REST Server Stream: GET  http://localhost:${PORT}/orders/updates`);
    console.log(`-> REST Client Stream: POST http://localhost:${PORT}/orders/batch-update`);
    console.log(`-> REST Bidirecional:  POST http://localhost:${PORT}/orders/live`);
    console.log(`-> GraphQL Sandbox:    POST http://localhost:${PORT}/graphql`);
  });
}

startServer().catch((err) => {
  console.error('Erro ao iniciar o servidor:', err);
  process.exit(1);
});
