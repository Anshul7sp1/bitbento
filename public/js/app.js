// ============================================
// BitBento Order Management System
// Main Application Entry Point
// ============================================

class Application {
    constructor() {
        this.store = new OrderStore();
        this.ui = new UIManager(this.store, (todayOnly) => this.loadInitialOrders(todayOnly));
        this.socket = new SocketManager(this.store);
        
        // Expose for debugging
        window.app = this;
        
        // Load existing orders
        this.loadInitialOrders();
        
        console.log('🍱 BitBento Order Management System - Initialized');
    }

    async loadInitialOrders(todayOnly = true) {
        try {
            // Clear existing orders before loading new ones
            this.store.orders.clear();
            
            const orders = await OrderAPI.fetchOrders(todayOnly);
            orders.forEach(orderData => {
                this.store.addOrder(orderData);
            });
            const timeframe = todayOnly ? "today's" : "all";
            console.log(`📦 Loaded ${orders.length} ${timeframe} orders`);
        } catch (error) {
            console.error('Failed to load orders:', error);
        }
    }
}

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new Application();
});
