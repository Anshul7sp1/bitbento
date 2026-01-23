// Order API Service
class OrderAPI {
    static async fetchOrders(todayOnly = false) {
        const endpoint = todayOnly ? '/api/orders?created=today' : '/api/orders';
        const response = await fetch(endpoint);
        const result = await response.json();
        if (!result.success) throw new Error(result.error);
        return result.data;
    }

    static async updateOrderStatus(orderId, status) {
        const response = await fetch(`/api/orders/${orderId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        
        const result = await response.json();
        if (!result.success) throw new Error(result.error);
        return result.data;
    }

    static async updatePaymentStatus(orderId, paymentStatus) {
        const response = await fetch(`/api/orders/${orderId}/payment`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ payment_status: paymentStatus })
        });
        
        const result = await response.json();
        if (!result.success) throw new Error(result.error);
        return result.data;
    }
}
