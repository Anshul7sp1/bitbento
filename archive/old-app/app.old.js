// ============================================
// BitBento Order Management System - Refactored
// ============================================

// ============================================
// 1. MODELS
// ============================================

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

// ============================================
// 2. STATE MANAGEMENT
// ============================================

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

// ============================================
// 3. API SERVICE
// ============================================

class OrderAPI {
    static async fetchOrders(todayOnly = false) {
        const endpoint = todayOnly ? '/api/orders/today' : '/api/orders';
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

// ============================================
// 4. UI COMPONENTS
// ============================================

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

// ============================================
// 5. UI MANAGER
// ============================================

class UIManager {
    constructor(store, onReloadOrders = null) {
        this.store = store;
        this.onReloadOrders = onReloadOrders;
        this.elements = {
            kanbanBoard: document.getElementById('kanbanBoard'),
            ordersContainer: document.getElementById('ordersContainer'),
            emptyState: document.getElementById('emptyState'),
            pendingColumn: document.getElementById('pendingColumn'),
            confirmedColumn: document.getElementById('confirmedColumn'),
            fulfilledColumn: document.getElementById('fulfilledColumn'),
            pendingCount: document.getElementById('pendingCount'),
            confirmedCount: document.getElementById('confirmedCount'),
            fulfilledCount: document.getElementById('fulfilledCount'),
            activeCount: document.getElementById('activeCount'),
            orderModal: document.getElementById('orderModal'),
            modalContent: document.getElementById('modalContent'),
            filterTabs: document.querySelectorAll('.tab-btn')
        };
        
        this.initializeEventListeners();
        this.subscribeToStore();
    }

    initializeEventListeners() {
        // Filter tabs
        this.elements.filterTabs.forEach(tab => {
            tab.addEventListener('click', async () => {
                console.log('Filter clicked:', tab.dataset.filter);
                await this.handleFilterChange(tab.dataset.filter);
            });
        });
        
        // Modal overlay click
        const modalOverlay = this.elements.orderModal.querySelector('.modal-overlay');
        if (modalOverlay) {
            modalOverlay.addEventListener('click', () => this.closeModal());
        }
    }

    subscribeToStore() {
        this.store.subscribe((event, data) => {
            switch (event) {
                case 'order:added':
                case 'order:updated':
                case 'order:deleted':
                    this.render();
                    this.updateActiveCount();
                    break;
                case 'filter:changed':
                    this.updateFilterTabs();
                    this.render();
                    break;
            }
        });
    }

    async handleFilterChange(filter) {
        try {
            console.log('handleFilterChange called with:', filter);
            const previousFilter = this.store.currentFilter;
            const wasActive = previousFilter === 'active';
            const isActive = filter === 'active';
            
            console.log('Previous filter:', previousFilter, 'New filter:', filter);
            console.log('Was active:', wasActive, 'Is active:', isActive);
            
            // Update tabs immediately for visual feedback
            this.elements.filterTabs.forEach(tab => {
                if (tab.dataset.filter === filter) {
                    tab.classList.add('active');
                } else {
                    tab.classList.remove('active');
                }
            });
            
            // If switching between active (kanban/today) and other filters (all orders)
            // we need to reload the orders first
            if (wasActive !== isActive && this.onReloadOrders) {
                console.log('Reloading orders, todayOnly:', isActive);
                await this.onReloadOrders(isActive);
            }
            
            // Set the filter after loading orders (this will trigger render)
            console.log('Setting filter to:', filter);
            this.store.setFilter(filter);
            console.log('Filter change complete');
        } catch (error) {
            console.error('Error changing filter:', error);
            alert('Error changing filter: ' + error.message);
        }
    }

    updateFilterTabs() {
        this.elements.filterTabs.forEach(tab => {
            if (tab.dataset.filter === this.store.currentFilter) {
                tab.classList.add('active');
            } else {
                tab.classList.remove('active');
            }
        });
    }

    updateActiveCount() {
        const activeOrders = this.store.getActiveOrders();
        this.elements.activeCount.textContent = activeOrders.length;
    }

    render() {
        if (this.store.currentFilter === 'active') {
            this.renderKanbanBoard();
        } else {
            this.renderListView();
        }
    }

    renderKanbanBoard() {
        this.elements.kanbanBoard.style.display = 'flex';
        this.elements.ordersContainer.style.display = 'none';
        
        // Always hide empty state first when showing Kanban
        this.elements.emptyState.classList.remove('show');
        
        const pendingOrders = this.store.getOrdersByStatus('pending');
        const confirmedOrders = this.store.getOrdersByStatus('confirmed');
        const fulfilledOrders = this.store.getOrdersByStatus('fulfilled');
        
        // Update counts
        this.elements.pendingCount.textContent = pendingOrders.length;
        this.elements.confirmedCount.textContent = confirmedOrders.length;
        this.elements.fulfilledCount.textContent = fulfilledOrders.length;
        
        // Render tiles
        this.elements.pendingColumn.innerHTML = pendingOrders.map(order => 
            OrderTileComponent.render(order)
        ).join('');
        
        this.elements.confirmedColumn.innerHTML = confirmedOrders.map(order => 
            OrderTileComponent.render(order)
        ).join('');
        
        this.elements.fulfilledColumn.innerHTML = fulfilledOrders.map(order => 
            OrderTileComponent.render(order)
        ).join('');
        
        // Add click listeners to tiles
        this.attachTileListeners();
        
        // Only show empty state if truly no active orders
        const totalActive = pendingOrders.length + confirmedOrders.length + fulfilledOrders.length;
        if (totalActive === 0) {
            // Small delay to ensure Kanban is rendered first
            setTimeout(() => {
                if (this.store.currentFilter === 'active' && totalActive === 0) {
                    this.elements.emptyState.classList.add('show');
                }
            }, 50);
        }
    }

    renderListView() {
        this.elements.kanbanBoard.style.display = 'none';
        this.elements.ordersContainer.style.display = 'grid';
        
        const filteredOrders = this.store.getFilteredOrders();
        
        if (filteredOrders.length === 0) {
            this.elements.ordersContainer.style.display = 'none';
            this.elements.emptyState.classList.add('show');
            return;
        }
        
        this.elements.ordersContainer.style.display = 'grid';
        this.elements.emptyState.classList.remove('show');
        
        this.elements.ordersContainer.innerHTML = filteredOrders.map(order => 
            OrderCardComponent.render(order)
        ).join('');
        
        this.attachActionListeners();
    }

    attachTileListeners() {
        document.querySelectorAll('.order-tile').forEach(tile => {
            tile.addEventListener('click', () => {
                const orderId = parseInt(tile.dataset.orderId);
                const order = this.store.getOrder(orderId);
                if (order) this.openModal(order);
            });
        });
    }

    attachActionListeners() {
        // Action buttons
        document.querySelectorAll('.action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleOrderAction(e));
        });
        
        // Payment received buttons
        document.querySelectorAll('.payment-received-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleOrderAction(e));
        });
    }

    async handleOrderAction(event) {
        const btn = event.target;
        const orderId = parseInt(btn.dataset.orderId);
        const action = btn.dataset.action;
        const status = btn.dataset.status;
        
        btn.disabled = true;
        
        try {
            if (action === 'payment-received') {
                // Update payment status to online
                await OrderAPI.updatePaymentStatus(orderId, 'online');
                // Automatically confirm the order after payment received
                await OrderAPI.updateOrderStatus(orderId, 'confirmed');
            } else if (status) {
                await OrderAPI.updateOrderStatus(orderId, status);
            }
        } catch (error) {
            console.error('Error handling order action:', error);
            alert('Failed to update order. Please try again.');
        } finally {
            btn.disabled = false;
        }
    }

    openModal(order) {
        this.elements.modalContent.innerHTML = `
            <button class="modal-close" onclick="app.ui.closeModal()">×</button>
            ${OrderCardComponent.render(order)}
        `;
        
        this.elements.orderModal.classList.add('show');
        
        // Attach event listeners to modal buttons
        this.elements.orderModal.querySelectorAll('.action-btn, .payment-received-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                await this.handleOrderAction(e);
                this.closeModal();
            });
        });
    }

    closeModal() {
        this.elements.orderModal.classList.remove('show');
    }
}

// ============================================
// 6. SOCKET MANAGER
// ============================================

class SocketManager {
    constructor(store) {
        this.store = store;
        this.socket = io();
        this.openPopups = []; // Track open popup windows
        this.audioEnabled = false;
        this.notificationAudio = null;
        this.reminderAudio = null;
        this.reminderInterval = null;
        this.initializeAudio();
        this.initializeListeners();
        this.startPendingOrderReminder();
    }

    initializeAudio() {
        try {
            // Preload the notification audio file
            this.notificationAudio = new Audio('/resources/double_ding.mp3');
            this.notificationAudio.volume = 0.7;
            this.notificationAudio.preload = 'auto';
            
            // Preload the reminder audio file
            this.reminderAudio = new Audio('/resources/indicator_bell.mp3');
            this.reminderAudio.volume = 0.5; // Slightly quieter for reminders
            this.reminderAudio.preload = 'auto';
            
            // Enable audio immediately
            this.audioEnabled = true;
            console.log('🔔 Audio notifications and reminders enabled');
            
        } catch (e) {
            console.error('Failed to initialize audio:', e);
        }
    }

    initializeListeners() {
        this.socket.on('connect', () => {
            console.log('✅ Connected to server');
            this.updateConnectionStatus(true);
        });

        this.socket.on('disconnect', () => {
            console.log('❌ Disconnected from server');
            this.updateConnectionStatus(false);
        });

        this.socket.on('order:created', (orderData) => {
            console.log('📦 New order received:', orderData);
            const order = this.store.addOrder(orderData);
            this.playNotificationSound();
            
            // Show popup for attention orders
            if (order.needsAttention()) {
                this.showAttentionPopup(order);
            }
        });

        this.socket.on('order:updated', (orderData) => {
            console.log('✏️ Order updated:', orderData);
            this.store.updateOrder(orderData);
        });

        this.socket.on('order:deleted', (data) => {
            console.log('🗑️ Order deleted:', data.id);
            this.store.deleteOrder(data.id);
        });
    }

    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connectionStatus');
        if (connected) {
            statusElement.classList.add('connected');
            statusElement.querySelector('.status-text').textContent = 'Connected';
        } else {
            statusElement.classList.remove('connected');
            statusElement.querySelector('.status-text').textContent = 'Disconnected';
        }
    }

    playNotificationSound() {
        if (!this.notificationAudio) {
            console.log('Audio not initialized');
            return;
        }
        
        try {
            // Reset audio to beginning and play
            this.notificationAudio.currentTime = 0;
            const playPromise = this.notificationAudio.play();
            
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    console.log('🔔 Notification sound played');
                }).catch(e => {
                    console.warn('⚠️ Audio playback failed:', e.message);
                });
            }
        } catch (e) {
            console.error('Audio playback error:', e);
        }
    }

    showAudioBlockedNotification() {
        // Create a temporary notification banner
        const banner = document.createElement('div');
        banner.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ff6b6b;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
            cursor: pointer;
            animation: slideIn 0.3s ease-out;
        `;
        banner.innerHTML = '🔇 Click anywhere to enable notification sounds';
        
        // Add animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(400px); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(banner);
        
        // Remove banner after 5 seconds or on click
        const removeBanner = () => {
            banner.style.animation = 'slideIn 0.3s ease-out reverse';
            setTimeout(() => banner.remove(), 300);
        };
        
        banner.addEventListener('click', removeBanner);
        setTimeout(removeBanner, 5000);
    }

    startPendingOrderReminder() {
        // Clear any existing interval
        if (this.reminderInterval) {
            clearInterval(this.reminderInterval);
        }
        
        // Check for pending orders every 15 seconds
        this.reminderInterval = setInterval(() => {
            this.checkAndPlayReminder();
        }, 30000); // 30 seconds
        
        console.log('⏰ Pending order reminder started (checks every 15 seconds)');
    }

    checkAndPlayReminder() {
        // Get pending orders
        const pendingOrders = this.store.getOrdersByStatus('pending');
        
        if (pendingOrders.length > 0) {
            console.log(`⏰ Reminder: ${pendingOrders.length} pending order(s) waiting`);
            this.playReminderSound();
        }
    }

    playReminderSound() {
        if (!this.reminderAudio || !this.audioEnabled) {
            return;
        }
        
        try {
            // Reset audio to beginning and play
            this.reminderAudio.currentTime = 0;
            const playPromise = this.reminderAudio.play();
            
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    console.log('🔔 Reminder bell played');
                }).catch(e => {
                    console.warn('⚠️ Reminder audio failed:', e.message);
                });
            }
        } catch (e) {
            console.error('Reminder audio error:', e);
        }
    }

    showAttentionPopup(order) {
        const needsAttentionReasons = [];
        
        if (order.paymentStatus === 'pending_online') {
            needsAttentionReasons.push('💳 Payment Not Confirmed - Verify online payment before preparing');
        }
        
        if (order.isPartial) {
            needsAttentionReasons.push('⚠️ Partial Order - Requires Human Assistance');
        }
        
        // Clean up closed popups from tracking array
        this.openPopups = this.openPopups.filter(popup => popup && !popup.closed);
        
        const windowName = `AttentionPopup_${order.id}_${Date.now()}`;
        const popupCount = this.openPopups.length;
        const cascadeOffset = (popupCount % 5) * 60; // Cascade offset for multiple popups
        
        // Calculate position with proper cascade effect
        const screenLeft = window.screenX || window.screenLeft || 0;
        const screenTop = window.screenY || window.screenTop || 0;
        const leftPos = screenLeft + 100 + cascadeOffset;
        const topPos = screenTop + 100 + cascadeOffset;
        
        console.log(`Opening popup #${popupCount + 1} at position (${leftPos}, ${topPos})`);
        
        const popup = window.open('', windowName, `width=600,height=500,left=${leftPos},top=${topPos},screenX=${leftPos},screenY=${topPos},resizable=yes,scrollbars=yes,status=yes,alwaysRaised=yes`);
        
        if (popup) {
            // Track this popup
            this.openPopups.push(popup);
            
            // Force position using moveTo (more reliable across browsers)
            try {
                popup.moveTo(leftPos, topPos);
            } catch (e) {
                console.warn('Could not move popup window:', e);
            }
            popup.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>⚠️ ATTENTION REQUIRED</title>
                    <style>
                        body {
                            margin: 0;
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                            background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
                            color: white;
                            padding: 30px;
                        }
                        .container {
                            background: white;
                            color: #2d3748;
                            border-radius: 16px;
                            padding: 30px;
                            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                        }
                        h1 {
                            color: #c92a2a;
                            text-align: center;
                            font-size: 28px;
                            margin-bottom: 20px;
                        }
                        .order-number {
                            text-align: center;
                            font-size: 20px;
                            font-weight: 600;
                            margin-bottom: 20px;
                            color: #495057;
                        }
                        .reasons {
                            background: #fff5f5;
                            border-left: 4px solid #ff6b6b;
                            padding: 20px;
                            margin: 20px 0;
                            border-radius: 8px;
                        }
                        .reason {
                            padding: 10px 0;
                            font-size: 16px;
                            font-weight: 500;
                        }
                        .details {
                            margin: 20px 0;
                        }
                        .detail-row {
                            display: flex;
                            justify-content: space-between;
                            padding: 10px 0;
                            border-bottom: 1px solid #e2e8f0;
                        }
                        button {
                            width: 100%;
                            padding: 15px;
                            background: #51cf66;
                            color: white;
                            border: none;
                            border-radius: 8px;
                            font-size: 16px;
                            font-weight: 600;
                            cursor: pointer;
                            margin-top: 20px;
                        }
                        button:hover {
                            background: #40c057;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>⚠️ ATTENTION REQUIRED!</h1>
                        <div class="order-number">${order.orderNumber}</div>
                        <div class="reasons">
                            <h3 style="color: #c92a2a; margin-top: 0;">Action Needed:</h3>
                            ${needsAttentionReasons.map(reason => `<div class="reason">${reason}</div>`).join('')}
                        </div>
                        <div class="details">
                            <div class="detail-row">
                                <strong>Order Type:</strong>
                                <span>${order.orderType === 'delivery' ? '🚚 Delivery' : '🍽️ Takeaway'}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Payment:</strong>
                                <span>${order.paymentStatus === 'cod' ? 'COD' : '💳 Pending Online'}</span>
                            </div>
                            ${order.customerPhone ? `
                                <div class="detail-row">
                                    <strong>Phone:</strong>
                                    <span>${order.customerPhone}</span>
                                </div>
                            ` : ''}
                            ${order.address ? `
                                <div class="detail-row">
                                    <strong>Address:</strong>
                                    <span>${order.address}</span>
                                </div>
                            ` : ''}
                        </div>
                        <button onclick="window.close()">OK, I'll Handle It</button>
                    </div>
                    <script>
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
                            } catch (e) {}
                        };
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
            
            const focusInterval = setInterval(() => {
                if (popup.closed) {
                    clearInterval(focusInterval);
                } else {
                    popup.focus();
                }
            }, 500);
        }
    }
}

// ============================================
// 7. APPLICATION INITIALIZATION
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
