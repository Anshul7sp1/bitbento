// UI Manager - Handles all UI interactions and rendering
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
