const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const PROTO_PATH = path.resolve(__dirname, '../../protos/inventory.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const inventoryProto = grpc.loadPackageDefinition(packageDefinition).inventory;

// Banco de estoque em memória (simulação didática)
const inventoryDb = {
  'PROD-001': { category: 'eletronicos', stock: 50 },
  'PROD-002': { category: 'eletronicos', stock: 12 },
  'PROD-003': { category: 'perifericos', stock: 30 },
  'PROD-004': { category: 'livros', stock: 5 },
  'PROD-005': { category: 'perifericos', stock: 0 },
};

// 1. Unary RPC: CheckStock
function checkStock(call, callback) {
  const { product_id, quantity } = call.request;
  console.log(`[gRPC Server] CheckStock recebido -> product_id=${product_id}, quantity=${quantity}`);

  const item = inventoryDb[product_id];
  if (!item) {
    return callback(null, {
      product_id,
      available: false,
      stock_quantity: 0,
      message: `Produto ${product_id} não encontrado no inventário.`,
    });
  }

  const available = item.stock >= (quantity || 1);
  callback(null, {
    product_id,
    available,
    stock_quantity: item.stock,
    message: available ? 'Estoque disponível.' : 'Estoque insuficiente.',
  });
}

// 2. Server Streaming: StreamProductUpdates
function streamProductUpdates(call) {
  const category = call.request.category || 'eletronicos';
  console.log(`[gRPC Server] StreamProductUpdates iniciado -> category=${category}`);

  const matches = Object.entries(inventoryDb).filter(
    ([, data]) => !category || data.category === category
  );

  let index = 0;
  const interval = setInterval(() => {
    if (index >= matches.length) {
      clearInterval(interval);
      call.end();
      return;
    }

    const [productId, data] = matches[index];
    call.write({
      product_id: productId,
      category: data.category,
      stock_quantity: data.stock,
      timestamp: new Date().toISOString(),
    });
    index++;
  }, 300);
}

// 3. Client Streaming: UpdateStockBatch
function updateStockBatch(call, callback) {
  let count = 0;

  call.on('data', (item) => {
    count++;
    if (!inventoryDb[item.product_id]) {
      inventoryDb[item.product_id] = { category: 'geral', stock: 0 };
    }
    inventoryDb[item.product_id].stock += item.quantity_delta;
  });

  call.on('end', () => {
    console.log(`[gRPC Server] UpdateStockBatch concluído -> ${count} itens processados.`);
    callback(null, {
      total_processed: count,
      message: `Lote de ${count} atualizações processado com sucesso.`,
    });
  });
}

// 4. Bidirectional Streaming: ProcessLiveOrders
function processLiveOrders(call) {
  call.on('data', (order) => {
    const item = inventoryDb[order.product_id];
    const ok = item && item.stock >= order.quantity;
    if (ok) {
      item.stock -= order.quantity;
    }

    call.write({
      order_id: order.order_id,
      status: ok ? 'APPROVED' : 'REJECTED',
      message: ok ? 'Pedido reservado no estoque.' : 'Produto indisponível ou estoque insuficiente.',
    });
  });

  call.on('end', () => {
    console.log('[gRPC Server] ProcessLiveOrders encerrado.');
    call.end();
  });
}

// 5. Unary RPC em lote: CheckStockBatch (consumido pelo DataLoader do GraphQL)
function checkStockBatch(call, callback) {
  const productIds = call.request.product_ids || [];
  const uniqueIds = [...new Set(productIds)];
  console.log(`[gRPC Server] CheckStockBatch recebido -> ${uniqueIds.length} IDs únicos:`, uniqueIds);

  const items = uniqueIds.map((product_id) => {
    const item = inventoryDb[product_id];
    if (!item) {
      return {
        product_id,
        available: false,
        stock_quantity: 0,
        message: `Produto ${product_id} não encontrado no inventário.`,
      };
    }

    return {
      product_id,
      available: item.stock > 0,
      stock_quantity: item.stock,
      message: item.stock > 0 ? 'Estoque disponível.' : 'Sem estoque.',
    };
  });

  callback(null, { items });
}

function main() {
  const server = new grpc.Server();
  server.addService(inventoryProto.InventoryService.service, {
    CheckStock: checkStock,
    StreamProductUpdates: streamProductUpdates,
    UpdateStockBatch: updateStockBatch,
    ProcessLiveOrders: processLiveOrders,
    CheckStockBatch: checkStockBatch,
  });

  const bindAddress = '0.0.0.0:50051';
  server.bindAsync(bindAddress, grpc.ServerCredentials.createInsecure(), (err, port) => {
    if (err) {
      console.error('Falha ao iniciar servidor gRPC:', err);
      process.exit(1);
    }
    console.log(`Serviço de Inventário (gRPC) rodando em ${bindAddress} (porta ${port})`);
  });
}

main();
