// Order Card Component - For List View
class OrderCardComponent {
    static render(order) {
        const needsAttention = order.needsAttention();
        const cardClass = needsAttention ? 'order-card needs-attention' : 'order-card';
        
        return `
            <div class="${cardClass}" data-order-id="${order.id}" data-needs-attention="${needsAttention}" data-status="${order.status}">
                <div class="order-header">
                    <div class="order-number">${order.orderNumber}</div>
                    <div class="header-badges">
                        ${needsAttention ? '<span class="attention-badge">⚠️ NEEDS ATTENTION</span>' : ''}
                        <span class="order-status ${order.status}">${order.status}</span>
                    </div>
                </div>
                
                <div class="order-meta">
                    <div class="order-meta-item">
                        <span>🕒</span>
                        <span>${order.getTimeAgo()}</span>
                    </div>
                    <div class="order-meta-item">
                        <span>${order.orderType === 'delivery' ? '🚚' : '🍽️'}</span>
                        <span>${order.orderType === 'delivery' ? 'Delivery' : 'Takeaway'}</span>
                    </div>
                    <div class="order-meta-item">
                        <span>💳</span>
                        <span class="payment-status ${order.paymentStatus}">
                            ${order.paymentStatus === 'cod' ? 'COD' : order.paymentStatus === 'online' ? 'Online (Paid)' : 'Pending Online'}
                        </span>
                    </div>
                    ${order.isPartial ? `
                        <div class="order-meta-item partial-tag">
                            <span>⚠️</span>
                            <span>PARTIAL ORDER</span>
                        </div>
                    ` : ''}
                    ${order.customerPhone ? `
                        <div class="order-meta-item">
                            <span>📞</span>
                            <span>${order.customerPhone}</span>
                        </div>
                    ` : ''}
                    ${order.address && order.orderType === 'delivery' ? `
                        <div class="order-meta-item">
                            <span>📍</span>
                            <span>${order.address}</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="order-items">
                    <h3>Items</h3>
                    ${order.items.map(item => `
                        <div class="item">
                            <span class="item-name">${item.name}</span>
                            <span class="item-quantity">x${item.quantity}</span>
                        </div>
                    `).join('')}
                </div>
                
                ${order.specialInstructions ? `
                    <div class="special-instructions">
                        <h4>Special Instructions</h4>
                        <p>${order.specialInstructions}</p>
                    </div>
                ` : ''}
                
                <div class="order-actions">
                    ${ActionButtonsComponent.render(order)}
                </div>
            </div>
        `;
    }
}
