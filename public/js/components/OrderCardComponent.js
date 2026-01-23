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
                    ${order.customer_name ? `
                        <div class="order-meta-item">
                            <span>👤</span>
                            <span>${order.customer_name}</span>
                        </div>
                    ` : ''}
                    ${order.customerPhone ? `
                        <div class="order-meta-item">
                            <span>📞</span>
                            <span>${order.customerPhone}</span>
                        </div>
                    ` : ''}
                    ${order.orderType === 'delivery' && (order.street || order.suburb) ? `
                        <div class="order-meta-item">
                            <span>📍</span>
                            <span>${[order.unit, order.street, order.suburb, order.postcode].filter(Boolean).join(', ')}</span>
                        </div>
                    ` : ''}
                    ${order.delivery_notes ? `
                        <div class="order-meta-item">
                            <span>📝</span>
                            <span>${order.delivery_notes}</span>
                        </div>
                    ` : ''}
                    ${order.total_amount ? `
                        <div class="order-meta-item">
                            <span>💵</span>
                            <span class="total-amount">Total: $${order.total_amount.toFixed(2)}</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="order-items">
                    <h3>Items</h3>
                    ${order.items.map(item => `
                        <div class="item">
                            <div class="item-header">
                                <span class="item-name">${item.name}</span>
                                <span class="item-quantity">x${item.quantity}</span>
                            </div>
                            ${item.size && item.size !== 'n/a' ? `<div class="item-detail">📏 Size: ${item.size}</div>` : ''}
                            ${item.price ? `<div class="item-detail">💰 $${item.price.toFixed(2)} each</div>` : ''}
                            ${item.toppings && item.toppings.length > 0 ? `
                                <div class="item-detail">🍕 Toppings: ${item.toppings.join(', ')}</div>
                            ` : ''}
                            ${item.notes ? `<div class="item-detail">📝 ${item.notes}</div>` : ''}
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
