// Order Model
class Order {
    constructor(data) {
        this.id = data.id;
        this.orderNumber = data.order_number;
        this.customerPhone = data.customer_phone;
        this.items = data.items;
        this.specialInstructions = data.special_instructions;
        this.status = data.status;
        this.orderType = data.orderType;
        this.address = data.address;
        this.paymentStatus = data.payment_status;
        this.isPartial = data.is_partial === 1;
        this.createdAt = new Date(data.created_at);
        this.updatedAt = new Date(data.updated_at);
    }

    needsAttention() {
        // Don't need attention if already posted on POS
        if (this.status === 'posted_on_pos') return false;
        
        // Don't need attention if payment already received
        if (this.paymentStatus === 'online') return false;
        
        // Need attention if payment is pending or if it's a partial order (and still pending)
        return this.paymentStatus === 'pending_online' || (this.isPartial && this.status === 'pending');
    }

    getTimeAgo() {
        const now = new Date();
        const diff = now - this.createdAt;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d ago`;
        if (hours > 0) return `${hours}h ago`;
        if (minutes > 0) return `${minutes}m ago`;
        return 'Just now';
    }

    getTotalItems() {
        return this.items.reduce((sum, item) => sum + item.quantity, 0);
    }

    isActive() {
        return ['pending', 'confirmed'].includes(this.status);
    }
}
