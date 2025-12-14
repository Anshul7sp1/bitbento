// Action Buttons Component
class ActionButtonsComponent {
    static render(order) {
        const orderId = order.id;
        const status = order.status;
        const isPartial = order.isPartial;
        
        // Partial orders: pending -> posted_on_pos
        if (isPartial) {
            if (status === 'pending') {
                return `
                    <button class="action-btn post-pos" data-order-id="${orderId}" data-status="posted_on_pos">
                        📝 Posted on POS
                    </button>
                    <button class="action-btn cancel" data-order-id="${orderId}" data-status="cancelled">
                        ✕ Cancel
                    </button>
                `;
            } else {
                // posted_on_pos or cancelled - no actions
                return '';
            }
        }
        
        // Normal workflow: pending -> confirmed -> fulfilled
        switch (status) {
            case 'pending':
                // If payment is pending, show Payment Received button instead of Confirm
                if (order.paymentStatus === 'pending_online') {
                    return `
                        <button class="action-btn payment-received" data-order-id="${orderId}" data-action="payment-received">
                            💳 Payment Received
                        </button>
                        <button class="action-btn cancel" data-order-id="${orderId}" data-status="cancelled">
                            ✕ Cancel
                        </button>
                    `;
                }
                return `
                    <button class="action-btn confirm" data-order-id="${orderId}" data-status="confirmed">
                        ✓ Confirm Order
                    </button>
                    <button class="action-btn cancel" data-order-id="${orderId}" data-status="cancelled">
                        ✕ Cancel
                    </button>
                `;
            case 'confirmed':
                return `
                    <button class="action-btn fulfill" data-order-id="${orderId}" data-status="fulfilled">
                        ✅ Order Fulfilled
                    </button>
                `;
            case 'fulfilled':
            case 'posted_on_pos':
            case 'cancelled':
                // No actions for completed states
                return '';
            default:
                return '';
        }
    }
}
