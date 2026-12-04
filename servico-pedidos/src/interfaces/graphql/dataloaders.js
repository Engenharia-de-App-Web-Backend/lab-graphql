const DataLoader = require('dataloader');

// =============================================================================
// TODO (Etapa 2): Implementar o DataLoader para eliminar o problema N+1
//
// Orientações:
// 1. Utilize `new DataLoader(async (productIds) => { ... })`.
// 2. Chame `inventoryService.checkStockBatch(productIds)` (já implementado).
// 3. Retorne um array com o MESMO tamanho e na MESMA ordem de `productIds`
//    (dica: indexe os itens retornados em um `Map` por `productId`).
// =============================================================================
function createProductLoader(inventoryService) {
  return new DataLoader(async (productIds) => {
    throw new Error('TODO (Etapa 2): Implementar createProductLoader usando inventoryService.checkStockBatch.');
  });
}

module.exports = { createProductLoader };
