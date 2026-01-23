// Socket Manager - Handles WebSocket communication and audio notifications
class SocketManager {
    constructor(store) {
        this.store = store;
        this.socket = io();
        this.openPopups = []; // Track open popup windows
        this.audioEnabled = false;
        this.serverAudioEnabled = true; // Default to true, will be fetched from server
        this.notificationAudio = null;
        this.reminderAudio = null;
        this.reminderInterval = null;
        this.initializeListeners();
        // Fetch config first, then initialize audio
        this.fetchAudioConfig().then(() => {
            this.initializeAudio();
            this.startPendingOrderReminder();
        });
    }

    async fetchAudioConfig() {
        try {
            const response = await fetch('/api/config');
            const result = await response.json();
            if (result.success) {
                this.serverAudioEnabled = result.data.enableAudioNotifications;
                console.log(`🔊 Audio notifications: ${this.serverAudioEnabled ? 'ENABLED' : 'DISABLED'} (server config)`);
                
                // Update audio state if already initialized
                if (!this.serverAudioEnabled) {
                    this.audioEnabled = false;
                    console.log('🔇 Audio notifications disabled by server configuration');
                }
            }
        } catch (error) {
            console.error('Failed to fetch audio config:', error);
            // Default to enabled if config fetch fails
            this.serverAudioEnabled = true;
        }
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
            
            // Enable audio only if server config allows it
            if (this.serverAudioEnabled) {
                this.audioEnabled = true;
                console.log('🔔 Audio notifications and reminders enabled');
            } else {
                this.audioEnabled = false;
                console.log('🔇 Audio notifications disabled by server');
            }
            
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
        if (!this.serverAudioEnabled) {
            console.log('🔇 Audio disabled by server config');
            return;
        }
        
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
        
        // Check for pending orders every 30 seconds
        this.reminderInterval = setInterval(() => {
            this.checkAndPlayReminder();
        }, 30000); // 30 seconds
        
        console.log('⏰ Pending order reminder started (checks every 30 seconds)');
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
        if (!this.serverAudioEnabled || !this.reminderAudio || !this.audioEnabled) {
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
