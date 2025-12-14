// Order Tile Component - For Kanban Board
class OrderTileComponent {
    static render(order) {
        const needsAttention = order.needsAttention();
        const tileClass = needsAttention ? 'order-tile needs-attention' : 'order-tile';
        
        return `
            <div class="${tileClass}" data-order-id="${order.id}" data-status="${order.status}">
                <div class="tile-header">
                    <span class="tile-order-number">${order.orderNumber}</span>
                    <span class="tile-time">${order.getTimeAgo()}</span>
                </div>
                <div class="tile-info">
                    <div class="tile-info-row">
                        <span>${order.orderType === 'delivery' ? '🚚' : '🍽️'}</span>
                        <span>${order.orderType === 'delivery' ? 'Delivery' : 'Takeaway'}</span>
                    </div>
                    ${order.customerPhone ? `
                        <div class="tile-info-row">
                            <span>📞</span>
                            <span>${order.customerPhone}</span>
                        </div>
                    ` : ''}
                </div>
                <div class="tile-items-count">
                    ${order.getTotalItems()} item${order.getTotalItems() !== 1 ? 's' : ''}
                </div>
                ${needsAttention ? '<div class="tile-attention-badge">⚠️ NEEDS ATTENTION</div>' : ''}
            </div>
        `;
    }
}
