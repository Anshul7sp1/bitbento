// Order Store - State Management
class OrderStore {
    constructor() {
        this.orders = new Map();
        this.listeners = [];
        this.currentFilter = 'active';
    }

    addOrder(orderData) {
        const order = new Order(orderData);
        this.orders.set(order.id, order);
        this.notify('order:added', order);
        return order;
    }

    updateOrder(orderData) {
        const order = new Order(orderData);
        this.orders.set(order.id, order);
        this.notify('order:updated', order);
        return order;
    }

    deleteOrder(orderId) {
        const order = this.orders.get(orderId);
        if (order) {
            this.orders.delete(orderId);
            this.notify('order:deleted', order);
        }
    }

    getOrder(orderId) {
        return this.orders.get(orderId);
    }

    getAllOrders() {
        return Array.from(this.orders.values());
    }

    getOrdersByStatus(status) {
        return this.getAllOrders().filter(order => order.status === status);
    }

    getActiveOrders() {
        return this.getAllOrders().filter(order => order.isActive());
    }

    getFilteredOrders() {
        if (this.currentFilter === 'active') {
            return this.getActiveOrders();
        } else if (this.currentFilter === 'all') {
            return this.getAllOrders();
        } else {
            return this.getOrdersByStatus(this.currentFilter);
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        this.notify('filter:changed', filter);
    }

    subscribe(listener) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    notify(event, data) {
        this.listeners.forEach(listener => listener(event, data));
    }
}
