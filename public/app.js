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
let currentFilter = 'all';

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
}

// Create order card HTML
function createOrderCard(order) {
    const createdDate = new Date(order.created_at);
    const timeAgo = getTimeAgo(createdDate);
    
    return `
        <div class="order-card" data-order-id="${order.id}">
            <div class="order-header">
                <div class="order-number">${order.order_number}</div>
                <span class="order-status ${order.status}">${order.status}</span>
            </div>
            
            <div class="order-meta">
                <div class="order-meta-item">
                    <span>🕒</span>
                    <span>${timeAgo}</span>
                </div>
                ${order.customer_phone ? `
                    <div class="order-meta-item">
                        <span>📞</span>
                        <span>${order.customer_phone}</span>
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
                ${getActionButtons(order.status, order.id)}
            </div>
        </div>
    `;
}

// Get action buttons based on order status
function getActionButtons(status, orderId) {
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
    
    btn.disabled = true;
    
    try {
        if (action === 'delete') {
            await deleteOrder(orderId);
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
