// Connect to Socket.IO server
const socket = io();

// DOM Elements
const ordersContainer = document.getElementById('ordersContainer');
const emptyState = document.getElementById('emptyState');
const activeCount = document.getElementById('activeCount');
const connectionStatus = document.getElementById('connectionStatus');
const filterTabs = document.querySelectorAll('.tab-btn');

// State
let orders = [];
let currentFilter = 'active';

// Socket connection handlers
socket.on('connect', () => {
    console.log('Connected to server'); 
    updateConnectionStatus(true);
    loadOrders();
});

socket.on('disconnect', () => {
    console.log('Disconnected from server');
    updateConnectionStatus(false);
});

// Socket event handlers
socket.on('order:created', (order) => {
    console.log('New order received:', order);
    orders.unshift(order);
    playNotificationSound();
    
    // Check if order needs attention
    const needsAttention = (order.payment_status === 'pending_online') || (order.is_partial === 1);
    if (needsAttention) {
        showAttentionPopup(order);
    }
    
    renderOrders();
    updateActiveCount();
});

socket.on('order:updated', (order) => {
    console.log('Order updated:', order);
    const index = orders.findIndex(o => o.id === order.id);
    if (index !== -1) {
        orders[index] = order;
        renderOrders();
        updateActiveCount();
    }
});

socket.on('order:deleted', (data) => {
    console.log('Order deleted:', data.id);
    orders = orders.filter(o => o.id.toString() !== data.id);
    renderOrders();
    updateActiveCount();
});

// Load all orders from API
async function loadOrders() {
    try {
        const response = await fetch('/api/orders');
        const result = await response.json();
        
        if (result.success) {
            orders = result.data;
            renderOrders();
            updateActiveCount();
        }
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

// Update connection status indicator
function updateConnectionStatus(connected) {
    if (connected) {
        connectionStatus.classList.add('connected');
        connectionStatus.classList.remove('disconnected');
        connectionStatus.querySelector('.status-text').textContent = 'Connected';
    } else {
        connectionStatus.classList.remove('connected');
        connectionStatus.classList.add('disconnected');
        connectionStatus.querySelector('.status-text').textContent = 'Disconnected';
    }
}

// Update active orders count
function updateActiveCount() {
    const activeOrders = orders.filter(o => 
        o.status !== 'completed' && o.status !== 'cancelled'
    ).length;
    activeCount.textContent = activeOrders;
}

// Play notification sound
function playNotificationSound() {
    // Create a simple beep using Web Audio API
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
        console.log('Audio notification not available');
    }
}

// Render orders
function renderOrders() {
    const kanbanBoard = document.getElementById('kanbanBoard');
    
    // Show Kanban board for 'active' filter
    if (currentFilter === 'active') {
        kanbanBoard.style.display = 'flex';
        ordersContainer.style.display = 'none';
        renderKanbanBoard();
    } else {
        // Show list view for other filters
        kanbanBoard.style.display = 'none';
        ordersContainer.style.display = 'grid';
        renderListView();
    }
}

// Render Kanban board
function renderKanbanBoard() {
    const pendingColumn = document.getElementById('pendingColumn');
    const acknowledgedColumn = document.getElementById('acknowledgedColumn');
    const preparingColumn = document.getElementById('preparingColumn');
    
    const pendingOrders = orders.filter(o => o.status === 'pending');
    const acknowledgedOrders = orders.filter(o => o.status === 'acknowledged');
    const preparingOrders = orders.filter(o => o.status === 'preparing');
    
    // Update counts
    document.getElementById('pendingCount').textContent = pendingOrders.length;
    document.getElementById('acknowledgedCount').textContent = acknowledgedOrders.length;
    document.getElementById('preparingCount').textContent = preparingOrders.length;
    
    // Render tiles
    pendingColumn.innerHTML = pendingOrders.map(order => createOrderTile(order)).join('');
    acknowledgedColumn.innerHTML = acknowledgedOrders.map(order => createOrderTile(order)).join('');
    preparingColumn.innerHTML = preparingOrders.map(order => createOrderTile(order)).join('');
    
    // Add click listeners to tiles
    document.querySelectorAll('.order-tile').forEach(tile => {
        tile.addEventListener('click', () => {
            const orderId = tile.dataset.orderId;
            const order = orders.find(o => o.id == orderId);
            if (order) openOrderModal(order);
        });
    });
    
    // Show empty state if no active orders
    const totalActive = pendingOrders.length + acknowledgedOrders.length + preparingOrders.length;
    if (totalActive === 0) {
        emptyState.classList.add('show');
    } else {
        emptyState.classList.remove('show');
    }
}

// Render list view
function renderListView() {
    const filteredOrders = currentFilter === 'all' 
        ? orders 
        : orders.filter(o => o.status === currentFilter);
    
    if (filteredOrders.length === 0) {
        ordersContainer.style.display = 'none';
        emptyState.classList.add('show');
        return;
    }
    
    ordersContainer.style.display = 'grid';
    emptyState.classList.remove('show');
    
    ordersContainer.innerHTML = filteredOrders.map(order => createOrderCard(order)).join('');
    
    // Add event listeners to action buttons
    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', handleOrderAction);
    });
    
    // Add event listeners to payment received buttons
    document.querySelectorAll('.payment-received-btn').forEach(btn => {
        btn.addEventListener('click', handleOrderAction);
    });
}

// Create order card HTML
function createOrderCard(order) {
    const createdDate = new Date(order.created_at);
    const timeAgo = getTimeAgo(createdDate);
    const needsAttention = (order.payment_status === 'pending_online') || (order.is_partial === 1);
    const cardClass = needsAttention ? 'order-card needs-attention' : 'order-card';
    
    return `
        <div class="${cardClass}" data-order-id="${order.id}" data-needs-attention="${needsAttention}" data-status="${order.status}">
            <div class="order-header">
                <div class="order-number">${order.order_number}</div>
                <div class="header-badges">
                    ${needsAttention ? '<span class="attention-badge">⚠️ NEEDS ATTENTION</span>' : ''}
                    <span class="order-status ${order.status}">${order.status}</span>
                </div>
            </div>
            
            <div class="order-meta">
                <div class="order-meta-item">
                    <span>🕒</span>
                    <span>${timeAgo}</span>
                </div>
                <div class="order-meta-item">
                    <span>${order.orderType === 'delivery' ? '🚚' : '🍽️'}</span>
                    <span>${order.orderType === 'delivery' ? 'Delivery' : 'Takeaway'}</span>
                </div>
                <div class="order-meta-item" style="${order.payment_status === 'pending_online' ? 'flex-wrap: wrap; gap: 8px;' : ''}">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span>💳</span>
                        <span class="payment-status ${order.payment_status}">
                            ${order.payment_status === 'cod' ? 'COD' : order.payment_status === 'online' ? 'Online (Paid)' : 'Pending Online'}
                        </span>
                    </div>
                    ${order.payment_status === 'pending_online' ? `
                        <button class="payment-received-btn" data-order-id="${order.id}" data-action="payment-received" style="
                            padding: 4px 12px;
                            background: #51cf66;
                            color: white;
                            border: none;
                            border-radius: 4px;
                            font-size: 12px;
                            font-weight: 600;
                            cursor: pointer;
                            transition: all 0.3s;
                        ">
                            ✓ Payment Received
                        </button>
                    ` : ''}
                </div>
                ${order.is_partial === 1 ? `
                    <div class="order-meta-item partial-tag">
                        <span>⚠️</span>
                        <span>PARTIAL ORDER</span>
                    </div>
                ` : ''}
                ${order.customer_phone ? `
                    <div class="order-meta-item">
                        <span>📞</span>
                        <span>${order.customer_phone}</span>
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
            
            ${order.special_instructions ? `
                <div class="special-instructions">
                    <h4>Special Instructions</h4>
                    <p>${order.special_instructions}</p>
                </div>
            ` : ''}
            
            <div class="order-actions">
                ${getActionButtons(order)}
            </div>
        </div>
    `;
}

// Create compact order tile for Kanban board
function createOrderTile(order) {
    const createdDate = new Date(order.created_at);
    const timeAgo = getTimeAgo(createdDate);
    const needsAttention = (order.payment_status === 'pending_online') || (order.is_partial === 1);
    const tileClass = needsAttention ? 'order-tile needs-attention' : 'order-tile';
    const itemsCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
    
    return `
        <div class="${tileClass}" data-order-id="${order.id}" data-status="${order.status}">
            <div class="tile-header">
                <span class="tile-order-number">${order.order_number}</span>
                <span class="tile-time">${timeAgo}</span>
            </div>
            <div class="tile-info">
                <div class="tile-info-row">
                    <span>${order.orderType === 'delivery' ? '🚚' : '🍽️'}</span>
                    <span>${order.orderType === 'delivery' ? 'Delivery' : 'Takeaway'}</span>
                </div>
                ${order.customer_phone ? `
                    <div class="tile-info-row">
                        <span>📞</span>
                        <span>${order.customer_phone}</span>
                    </div>
                ` : ''}
            </div>
            <div class="tile-items-count">
                ${itemsCount} item${itemsCount !== 1 ? 's' : ''}
            </div>
            ${needsAttention ? '<div class="tile-attention-badge">⚠️ NEEDS ATTENTION</div>' : ''}
        </div>
    `;
}

// Open order details modal
function openOrderModal(order) {
    const modal = document.getElementById('orderModal');
    const modalContent = document.getElementById('modalContent');
    
    const createdDate = new Date(order.created_at);
    const timeAgo = getTimeAgo(createdDate);
    const needsAttention = (order.payment_status === 'pending_online') || (order.is_partial === 1);
    
    modalContent.innerHTML = `
        <button class="modal-close" onclick="closeOrderModal()">×</button>
        <div class="order-card" data-order-id="${order.id}" data-status="${order.status}">
            <div class="order-header">
                <div class="order-number">${order.order_number}</div>
                <div class="header-badges">
                    ${needsAttention ? '<span class="attention-badge">⚠️ NEEDS ATTENTION</span>' : ''}
                    <span class="order-status ${order.status}">${order.status}</span>
                </div>
            </div>
            
            <div class="order-meta">
                <div class="order-meta-item">
                    <span>🕒</span>
                    <span>${timeAgo}</span>
                </div>
                <div class="order-meta-item">
                    <span>${order.orderType === 'delivery' ? '🚚' : '🍽️'}</span>
                    <span>${order.orderType === 'delivery' ? 'Delivery' : 'Takeaway'}</span>
                </div>
                <div class="order-meta-item" style="${order.payment_status === 'pending_online' ? 'flex-wrap: wrap; gap: 8px;' : ''}">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span>💳</span>
                        <span class="payment-status ${order.payment_status}">
                            ${order.payment_status === 'cod' ? 'COD' : order.payment_status === 'online' ? 'Online (Paid)' : 'Pending Online'}
                        </span>
                    </div>
                    ${order.payment_status === 'pending_online' ? `
                        <button class="payment-received-btn" data-order-id="${order.id}" data-action="payment-received" style="
                            padding: 4px 12px;
                            background: #51cf66;
                            color: white;
                            border: none;
                            border-radius: 4px;
                            font-size: 12px;
                            font-weight: 600;
                            cursor: pointer;
                            transition: all 0.3s;
                        ">
                            ✓ Payment Received
                        </button>
                    ` : ''}
                </div>
                ${order.is_partial === 1 ? `
                    <div class="order-meta-item partial-tag">
                        <span>⚠️</span>
                        <span>PARTIAL ORDER</span>
                    </div>
                ` : ''}
                ${order.customer_phone ? `
                    <div class="order-meta-item">
                        <span>📞</span>
                        <span>${order.customer_phone}</span>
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
            
            ${order.special_instructions ? `
                <div class="special-instructions">
                    <h4>Special Instructions</h4>
                    <p>${order.special_instructions}</p>
                </div>
            ` : ''}
            
            <div class="order-actions">
                ${getActionButtons(order)}
            </div>
        </div>
    `;
    
    modal.classList.add('show');
    
    // Add event listeners to action buttons in modal
    modal.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            await handleOrderAction(e);
            closeOrderModal();
        });
    });
    
    // Add event listeners to payment received button in modal
    modal.querySelectorAll('.payment-received-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            await handleOrderAction(e);
            closeOrderModal();
        });
    });
}

// Close order modal
function closeOrderModal() {
    const modal = document.getElementById('orderModal');
    modal.classList.remove('show');
}

// Get action buttons based on order status and type
function getActionButtons(order) {
    const orderId = order.id;
    const status = order.status;
    const isPartial = order.is_partial === 1;
    
    // Partial orders have different workflow
    if (isPartial) {
        if (status === 'pending') {
            return `
                <button class="action-btn acknowledge" data-order-id="${orderId}" data-status="acknowledged">
                    ✓ Acknowledge
                </button>
                <button class="action-btn cancel" data-order-id="${orderId}" data-status="cancelled">
                    ✕ Cancel
                </button>
            `;
        } else if (status === 'acknowledged') {
            return `
                <button class="action-btn resolve-partial" data-order-id="${orderId}" data-action="resolve-partial">
                    ✓ Posted on POS
                </button>
                <button class="action-btn cancel" data-order-id="${orderId}" data-status="cancelled">
                    ✕ Cancel
                </button>
            `;
        } else {
            return `
                <button class="action-btn cancel" data-order-id="${orderId}" data-action="delete">
                    🗑️ Remove
                </button>
            `;
        }
    }
    
    // Normal workflow for non-partial orders
    switch (status) {
        case 'pending':
            return `
                <button class="action-btn acknowledge" data-order-id="${orderId}" data-status="acknowledged">
                    ✓ Acknowledge
                </button>
                <button class="action-btn cancel" data-order-id="${orderId}" data-status="cancelled">
                    ✕ Cancel
                </button>
            `;
        case 'acknowledged':
            return `
                <button class="action-btn preparing" data-order-id="${orderId}" data-status="preparing">
                    🍳 Start Preparing
                </button>
                <button class="action-btn cancel" data-order-id="${orderId}" data-status="cancelled">
                    ✕ Cancel
                </button>
            `;
        case 'preparing':
            return `
                <button class="action-btn complete" data-order-id="${orderId}" data-status="completed">
                    ✓ Complete
                </button>
            `;
        case 'completed':
        case 'cancelled':
            return `
                <button class="action-btn cancel" data-order-id="${orderId}" data-action="delete">
                    🗑️ Remove
                </button>
            `;
        default:
            return '';
    }
}

// Handle order action button clicks
async function handleOrderAction(event) {
    const btn = event.target;
    const orderId = btn.dataset.orderId;
    const action = btn.dataset.action;
    const status = btn.dataset.status;
    
    console.log('Handle order action:', { orderId, action, status });
    
    btn.disabled = true;
    
    try {
        if (action === 'delete') {
            await deleteOrder(orderId);
        } else if (action === 'resolve-partial') {
            // Partial order posted on POS - remove from dashboard
            await deleteOrder(orderId);
        } else if (action === 'payment-received') {
            // Update payment status to online (paid)
            console.log('Payment received action triggered');
            await updatePaymentStatus(orderId, 'online');
        } else {
            await updateOrderStatus(orderId, status);
        }
    } catch (error) {
        console.error('Error handling order action:', error);
        alert('Failed to update order. Please try again.');
    } finally {
        btn.disabled = false;
    }
}

// Update order status via API
async function updateOrderStatus(orderId, status) {
    const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
    });
    
    const result = await response.json();
    
    if (!result.success) {
        throw new Error(result.error);
    }
}

// Update payment status via API
async function updatePaymentStatus(orderId, paymentStatus) {
    console.log('Updating payment status:', orderId, paymentStatus);
    const response = await fetch(`/api/orders/${orderId}/payment`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ payment_status: paymentStatus })
    });
    
    console.log('Response status:', response.status);
    const result = await response.json();
    console.log('Result:', result);
    
    if (!result.success) {
        throw new Error(result.error);
    }
}

// Delete order via API
async function deleteOrder(orderId) {
    const response = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE'
    });
    
    const result = await response.json();
    
    if (!result.success) {
        throw new Error(result.error);
    }
}

// Get time ago string
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

// Show attention popup for orders that need immediate action
function showAttentionPopup(order) {
    const needsAttentionReasons = [];
    
    if (order.payment_status === 'pending_online') {
        needsAttentionReasons.push('💳 Payment Pending Online');
    }
    if (order.is_partial === 1) {
        needsAttentionReasons.push('⚠️ Partial Order - Requires Human Assistance');
    }
    
    // Create popup window with unique name for each order
    const windowName = `AttentionPopup_${order.id}_${Date.now()}`;
    
    // Cascade popup positions so they don't completely overlap
    const popupCount = document.querySelectorAll('[data-needs-attention="true"]').length;
    const offset = (popupCount % 5) * 50; // Offset by 50px for each popup, cycle after 5
    const leftPos = 100 + offset;
    const topPos = 100 + offset;
    
    const popup = window.open('', windowName, `width=600,height=500,left=${leftPos},top=${topPos},resizable=yes,scrollbars=yes,status=yes,alwaysRaised=yes`);
    
    if (popup) {
        popup.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>⚠️ ATTENTION REQUIRED - ${order.order_number}</title>
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
                        padding: 20px;
                        animation: pulse 2s infinite;
                    }
                    @keyframes pulse {
                        0%, 100% { opacity: 1; }
                        50% { opacity: 0.9; }
                    }
                    .container {
                        background: white;
                        border-radius: 16px;
                        padding: 32px;
                        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
                        max-width: 600px;
                        margin: 0 auto;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 24px;
                    }
                    .icon {
                        font-size: 64px;
                        margin-bottom: 16px;
                        animation: shake 0.5s infinite;
                    }
                    @keyframes shake {
                        0%, 100% { transform: translateX(0); }
                        25% { transform: translateX(-10px); }
                        75% { transform: translateX(10px); }
                    }
                    h1 {
                        color: #c92a2a;
                        font-size: 28px;
                        margin-bottom: 8px;
                    }
                    .order-number {
                        font-size: 20px;
                        color: #495057;
                        font-weight: 600;
                    }
                    .reasons {
                        background: #fff5f5;
                        border-left: 4px solid #ff6b6b;
                        padding: 16px;
                        margin: 24px 0;
                        border-radius: 8px;
                    }
                    .reasons h2 {
                        color: #c92a2a;
                        font-size: 18px;
                        margin-bottom: 12px;
                    }
                    .reason-item {
                        padding: 8px 0;
                        font-size: 16px;
                        color: #495057;
                        font-weight: 500;
                    }
                    .order-details {
                        margin: 24px 0;
                        padding: 16px;
                        background: #f8f9fa;
                        border-radius: 8px;
                    }
                    .detail-row {
                        display: flex;
                        justify-content: space-between;
                        padding: 8px 0;
                        border-bottom: 1px solid #dee2e6;
                    }
                    .detail-row:last-child {
                        border-bottom: none;
                    }
                    .detail-label {
                        font-weight: 600;
                        color: #495057;
                    }
                    .detail-value {
                        color: #212529;
                    }
                    .items-list {
                        margin: 16px 0;
                    }
                    .item {
                        padding: 8px;
                        background: white;
                        margin: 4px 0;
                        border-radius: 4px;
                        display: flex;
                        justify-content: space-between;
                    }
                    .actions {
                        display: flex;
                        gap: 12px;
                        margin-top: 24px;
                    }
                    button {
                        flex: 1;
                        padding: 16px;
                        border: none;
                        border-radius: 8px;
                        font-size: 16px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.3s;
                    }
                    .btn-acknowledge {
                        background: #51cf66;
                        color: white;
                    }
                    .btn-acknowledge:hover {
                        background: #40c057;
                        transform: translateY(-2px);
                    }
                    .btn-close {
                        background: #868e96;
                        color: white;
                    }
                    .btn-close:hover {
                        background: #495057;
                        transform: translateY(-2px);
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <div class="icon">⚠️</div>
                        <h1>ATTENTION REQUIRED!</h1>
                        <div class="order-number">${order.order_number}</div>
                    </div>
                    
                    <div class="reasons">
                        <h2>Action Needed:</h2>
                        ${needsAttentionReasons.map(reason => `
                            <div class="reason-item">${reason}</div>
                        `).join('')}
                    </div>
                    
                    <div class="order-details">
                        <div class="detail-row">
                            <span class="detail-label">Order Type:</span>
                            <span class="detail-value">${order.orderType === 'delivery' ? '🚚 Delivery' : '🍽️ Takeaway'}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Payment:</span>
                            <span class="detail-value">${order.payment_status === 'cod' ? 'COD' : '💳 Pending Online'}</span>
                        </div>
                        ${order.customer_phone ? `
                            <div class="detail-row">
                                <span class="detail-label">Phone:</span>
                                <span class="detail-value">${order.customer_phone}</span>
                            </div>
                        ` : ''}
                        ${order.address ? `
                            <div class="detail-row">
                                <span class="detail-label">Address:</span>
                                <span class="detail-value">${order.address}</span>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="items-list">
                        <h3 style="margin-bottom: 8px; color: #495057;">Items:</h3>
                        ${order.items.map(item => `
                            <div class="item">
                                <span>${item.name}</span>
                                <span style="font-weight: 600;">x${item.quantity}</span>
                            </div>
                        `).join('')}
                    </div>
                    
                    ${order.special_instructions ? `
                        <div style="background: #fff3bf; padding: 12px; border-radius: 8px; margin: 16px 0;">
                            <strong style="color: #e67700;">📝 Special Instructions:</strong>
                            <p style="margin-top: 4px; color: #495057;">${order.special_instructions}</p>
                        </div>
                    ` : ''}
                    
                    <div class="actions">
                        <button class="btn-acknowledge" onclick="window.opener.focus(); window.close();">OK, I'll Handle It</button>
                        <button class="btn-close" onclick="window.close();">Close</button>
                    </div>
                </div>
                
                <script>
                    // Play alert sound
                    const beep = () => {
                        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                        const oscillator = audioContext.createOscillator();
                        const gainNode = audioContext.createGain();
                        oscillator.connect(gainNode);
                        gainNode.connect(audioContext.destination);
                        oscillator.frequency.value = 1000;
                        oscillator.type = 'sine';
                        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                        oscillator.start(audioContext.currentTime);
                        oscillator.stop(audioContext.currentTime + 0.3);
                    };
                    
                    // Play sound 3 times
                    beep();
                    setTimeout(beep, 400);
                    setTimeout(beep, 800);
                    
                    // Keep window on top
                    window.focus();
                    setInterval(() => window.focus(), 1000);
                </script>
            </body>
            </html>
        `);
        popup.document.close();
        popup.focus();
        
        // Try to bring popup to front repeatedly
        const focusInterval = setInterval(() => {
            if (popup.closed) {
                clearInterval(focusInterval);
            } else {
                popup.focus();
            }
        }, 500);
        
    } else {
        // Fallback: Create modal overlay in main window if popup is blocked
        showInPageModal(order, needsAttentionReasons);
    }
}

// Fallback modal if popup is blocked
function showInPageModal(order, needsAttentionReasons) {
    // Remove any existing modal
    const existingModal = document.getElementById('attention-modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.id = 'attention-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.3s;
    `;
    
    modal.innerHTML = `
        <style>
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes modalShake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-10px); }
                75% { transform: translateX(10px); }
            }
            @keyframes modalPulse {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.02); }
            }
        </style>
        <div style="
            background: white;
            border-radius: 16px;
            padding: 40px;
            max-width: 600px;
            width: 90%;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 20px 60px rgba(255, 107, 107, 0.5);
            animation: modalPulse 2s infinite;
            border: 4px solid #ff6b6b;
        ">
            <div style="text-align: center; margin-bottom: 24px;">
                <div style="font-size: 80px; animation: modalShake 0.5s infinite;">⚠️</div>
                <h1 style="color: #c92a2a; font-size: 32px; margin: 16px 0;">
                    ATTENTION REQUIRED!
                </h1>
                <div style="font-size: 24px; color: #495057; font-weight: 600;">
                    ${order.order_number}
                </div>
            </div>
            
            <div style="
                background: #fff5f5;
                border-left: 4px solid #ff6b6b;
                padding: 20px;
                margin: 24px 0;
                border-radius: 8px;
            ">
                <h2 style="color: #c92a2a; font-size: 20px; margin-bottom: 12px;">
                    Action Needed:
                </h2>
                ${needsAttentionReasons.map(reason => `
                    <div style="padding: 8px 0; font-size: 18px; color: #495057; font-weight: 500;">
                        ${reason}
                    </div>
                `).join('')}
            </div>
            
            <div style="
                background: #f8f9fa;
                padding: 20px;
                border-radius: 8px;
                margin: 24px 0;
            ">
                <div style="display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #dee2e6;">
                    <span style="font-weight: 600; color: #495057;">Order Type:</span>
                    <span style="color: #212529;">
                        ${order.orderType === 'delivery' ? '🚚 Delivery' : '🍽️ Takeaway'}
                    </span>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #dee2e6;">
                    <span style="font-weight: 600; color: #495057;">Payment:</span>
                    <span style="color: #212529; font-weight: 600;">
                        ${order.payment_status === 'cod' ? 'COD' : '💳 Pending Online'}
                    </span>
                </div>
                ${order.customer_phone ? `
                    <div style="display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #dee2e6;">
                        <span style="font-weight: 600; color: #495057;">Phone:</span>
                        <span style="color: #212529;">${order.customer_phone}</span>
                    </div>
                ` : ''}
                ${order.address ? `
                    <div style="display: flex; justify-content: space-between; padding: 12px 0;">
                        <span style="font-weight: 600; color: #495057;">Address:</span>
                        <span style="color: #212529;">${order.address}</span>
                    </div>
                ` : ''}
            </div>
            
            <div style="margin: 20px 0;">
                <h3 style="margin-bottom: 12px; color: #495057; font-size: 18px;">Items:</h3>
                ${order.items.map(item => `
                    <div style="
                        padding: 12px;
                        background: #f8f9fa;
                        margin: 8px 0;
                        border-radius: 8px;
                        display: flex;
                        justify-content: space-between;
                        font-size: 16px;
                    ">
                        <span>${item.name}</span>
                        <span style="font-weight: 600;">x${item.quantity}</span>
                    </div>
                `).join('')}
            </div>
            
            ${order.special_instructions ? `
                <div style="
                    background: #fff3bf;
                    padding: 16px;
                    border-radius: 8px;
                    margin: 20px 0;
                    border-left: 4px solid #e67700;
                ">
                    <strong style="color: #e67700; font-size: 16px;">📝 Special Instructions:</strong>
                    <p style="margin-top: 8px; color: #495057; font-size: 15px;">
                        ${order.special_instructions}
                    </p>
                </div>
            ` : ''}
            
            <div style="display: flex; gap: 16px; margin-top: 32px;">
                <button onclick="document.getElementById('attention-modal').remove();" style="
                    flex: 1;
                    padding: 18px;
                    border: none;
                    border-radius: 8px;
                    font-size: 18px;
                    font-weight: 600;
                    cursor: pointer;
                    background: #51cf66;
                    color: white;
                    transition: all 0.3s;
                ">
                    OK, I'll Handle It
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Play alert sound
    const beep = () => {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            oscillator.frequency.value = 1000;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        } catch (e) {
            console.log('Audio not available');
        }
    };
    
    // Play sound 3 times
    beep();
    setTimeout(beep, 400);
    setTimeout(beep, 800);
}

// Filter tab handlers
filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentFilter = tab.dataset.filter;
        renderOrders();
    });
});

// Auto-refresh time ago every minute
setInterval(() => {
    renderOrders();
}, 60000);
