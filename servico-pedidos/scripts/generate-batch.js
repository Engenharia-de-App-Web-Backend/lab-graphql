const fs = require('fs');
const path = require('path');

const items = [];
for (let i = 1; i <= 1000; i++) {
  items.push({
    product_id: `PROD-${String((i % 5) + 1).padStart(3, '0')}`,
    quantity_delta: 1,
  });
}

const outputPath = path.resolve(__dirname, '../lote-produtos.json');
fs.writeFileSync(outputPath, JSON.stringify(items, null, 2));
console.log(`Arquivo gerado com ${items.length} registros em: ${outputPath}`);
