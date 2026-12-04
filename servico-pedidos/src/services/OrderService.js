class OrderService {
  constructor() {
    // Pedidos iniciais para facilitar a demonstração do problema N+1 na Etapa 1
    this.orders = [
      { id: 'ORD-101', productId: 'PROD-001', quantity: 2, status: 'CONFIRMED', createdAt: '2026-11-20T10:00:00Z' },
      { id: 'ORD-102', productId: 'PROD-002', quantity: 1, status: 'CONFIRMED', createdAt: '2026-11-20T10:05:00Z' },
      { id: 'ORD-103', productId: 'PROD-003', quantity: 3, status: 'CONFIRMED', createdAt: '2026-11-20T10:10:00Z' },
      { id: 'ORD-104', productId: 'PROD-001', quantity: 1, status: 'CONFIRMED', createdAt: '2026-11-20T10:15:00Z' },
      { id: 'ORD-105', productId: 'PROD-004', quantity: 2, status: 'PENDING', createdAt: '2026-11-20T10:20:00Z' },
    ];
  }

  async listOrders() {
    return this.orders;
  }

  async findById(id) {
    return this.orders.find((o) => o.id === String(id)) || null;
  }

  async createOrder({ productId, quantity, status }) {
    const order = {
      id: `ORD-${100 + this.orders.length + 1}`,
      productId: String(productId),
      quantity: Number(quantity),
      status,
      createdAt: new Date().toISOString(),
    };
    this.orders.push(order);
    return order;
  }
}

module.exports = OrderService;
