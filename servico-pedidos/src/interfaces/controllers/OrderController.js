class OrderController {
  constructor(inventoryService) {
    this.inventoryService = inventoryService;

    this.createOrder = this.createOrder.bind(this);
    this.streamUpdates = this.streamUpdates.bind(this);
    this.processBatchUpdate = this.processBatchUpdate.bind(this);
    this.liveProcessing = this.liveProcessing.bind(this);
  }

  async createOrder(req, res) {
    try {
      const { productId, quantity } = req.body;
      const result = await this.inventoryService.checkStock(productId, quantity);
      res.status(result.available ? 201 : 409).json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async streamUpdates(req, res) {
    try {
      const category = req.query.category || 'eletronicos';
      const updates = await this.inventoryService.streamProductUpdates(category);
      res.json({ category, updates });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async processBatchUpdate(req, res) {
    try {
      const summary = await this.inventoryService.updateStockBatch();
      res.json(summary);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async liveProcessing(req, res) {
    try {
      const { orders } = req.body;
      if (!Array.isArray(orders)) {
        return res.status(400).json({ error: 'O campo orders deve ser um array.' });
      }
      const results = await this.inventoryService.processLiveOrders(orders);
      res.json({ results });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = OrderController;
