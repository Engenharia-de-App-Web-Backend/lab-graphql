const fs = require('fs');
const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const PROTO_PATH = path.resolve(__dirname, '../../../protos/inventory.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const inventoryProto = grpc.loadPackageDefinition(packageDefinition).inventory;

class InventoryIntegrationService {
  constructor() {
    const target = process.env.INVENTORY_SERVICE_URL || 'localhost:50051';
    this.client = new inventoryProto.InventoryService(
      target,
      grpc.credentials.createInsecure()
    );
  }

  // 1. Unary RPC
  checkStock(productId, quantity = 1) {
    return new Promise((resolve, reject) => {
      this.client.CheckStock(
        { product_id: String(productId), quantity: Number(quantity) },
        (err, response) => {
          if (err) return reject(err);
          resolve({
            productId: response.product_id,
            available: response.available,
            stockQuantity: response.stock_quantity,
            message: response.message,
          });
        }
      );
    });
  }

  // 2. Server Streaming (agregado em lista para resposta HTTP/GraphQL)
  streamProductUpdates(category = 'eletronicos') {
    return new Promise((resolve, reject) => {
      const updates = [];
      const call = this.client.StreamProductUpdates({ category });

      call.on('data', (item) => {
        updates.push({
          productId: item.product_id,
          category: item.category,
          stockQuantity: item.stock_quantity,
          timestamp: item.timestamp,
        });
      });

      call.on('end', () => resolve(updates));
      call.on('error', (err) => reject(err));
    });
  }

  // 3. Client Streaming
  updateStockBatch(batchFilePath = path.resolve(__dirname, '../../lote-produtos.json')) {
    return new Promise((resolve, reject) => {
      if (!fs.existsSync(batchFilePath)) {
        return reject(new Error('Arquivo lote-produtos.json não encontrado. Execute npm run generate:batch.'));
      }

      const items = JSON.parse(fs.readFileSync(batchFilePath, 'utf-8'));
      const call = this.client.UpdateStockBatch((err, response) => {
        if (err) return reject(err);
        resolve({
          totalProcessed: response.total_processed,
          message: response.message,
        });
      });

      for (const item of items) {
        call.write(item);
      }
      call.end();
    });
  }

  // 4. Bidirectional Streaming
  processLiveOrders(orders = []) {
    return new Promise((resolve, reject) => {
      const results = [];
      const call = this.client.ProcessLiveOrders();

      call.on('data', (res) => {
        results.push({
          orderId: res.order_id,
          status: res.status,
          message: res.message,
        });
      });

      call.on('end', () => resolve(results));
      call.on('error', (err) => reject(err));

      for (const order of orders) {
        call.write({
          order_id: String(order.orderId || order.order_id),
          product_id: String(order.productId || order.product_id),
          quantity: Number(order.quantity),
        });
      }
      call.end();
    });
  }

  // 5. Unary RPC em lote (pronto para ser consumido pelo DataLoader na Etapa 2)
  checkStockBatch(productIds = []) {
    return new Promise((resolve, reject) => {
      this.client.CheckStockBatch(
        { product_ids: productIds.map(String) },
        (err, response) => {
          if (err) return reject(err);
          const mapped = (response.items || []).map((item) => ({
            productId: item.product_id,
            available: item.available,
            stockQuantity: item.stock_quantity,
            message: item.message,
          }));
          resolve(mapped);
        }
      );
    });
  }
}

module.exports = InventoryIntegrationService;
