# BitBento Modular Structure

## Overview
The application has been refactored from a single 1017-line `app.js` file into a modular structure for better maintainability and navigation.

## Directory Structure

```
public/
├── js/
│   ├── models/              # Data models
│   │   ├── Order.js         # Order model with business logic
│   │   └── OrderStore.js    # State management
│   │
│   ├── services/            # API services
│   │   └── OrderAPI.js      # HTTP API calls
│   │
│   ├── components/          # UI components
│   │   ├── OrderTileComponent.js      # Kanban tile
│   │   ├── OrderCardComponent.js      # List view card
│   │   └── ActionButtonsComponent.js  # Action buttons
│   │
│   ├── managers/            # Application managers
│   │   ├── UIManager.js     # UI state and rendering
│   │   └── SocketManager.js # WebSocket and audio
│   │
│   └── app.js               # Application entry point
│
├── index.html               # Main dashboard
└── admin.html               # Admin dashboard
```

## Module Descriptions

### Models (`js/models/`)

#### Order.js
- **Purpose**: Represents an order with all its properties
- **Key Methods**:
  - `needsAttention()` - Checks if order requires special attention
  - `getTimeAgo()` - Returns human-readable time since creation
  - `getTotalItems()` - Calculates total item count
  - `isActive()` - Checks if order is in active workflow

#### OrderStore.js
- **Purpose**: Centralized state management for orders
- **Key Methods**:
  - `addOrder()`, `updateOrder()`, `deleteOrder()` - CRUD operations
  - `getFilteredOrders()` - Returns orders based on current filter
  - `subscribe()` - Observer pattern for state changes
  - `notify()` - Notifies all subscribers of changes

### Services (`js/services/`)

#### OrderAPI.js
- **Purpose**: HTTP API communication
- **Key Methods**:
  - `fetchOrders(todayOnly)` - Fetch orders from server
  - `updateOrderStatus()` - Update order status
  - `updatePaymentStatus()` - Update payment status

### Components (`js/components/`)

#### OrderTileComponent.js
- **Purpose**: Renders compact order tiles for Kanban board
- **Usage**: `OrderTileComponent.render(order)`

#### OrderCardComponent.js
- **Purpose**: Renders detailed order cards for list view
- **Usage**: `OrderCardComponent.render(order)`

#### ActionButtonsComponent.js
- **Purpose**: Renders action buttons based on order state
- **Usage**: `ActionButtonsComponent.render(order)`

### Managers (`js/managers/`)

#### UIManager.js
- **Purpose**: Manages all UI interactions and rendering
- **Responsibilities**:
  - Filter management
  - Kanban board rendering
  - List view rendering
  - Modal handling
  - Event listeners

#### SocketManager.js
- **Purpose**: Manages real-time communication and audio
- **Responsibilities**:
  - WebSocket connection
  - Audio notifications (double_ding.mp3)
  - Periodic reminders (indicator_bell.mp3)
  - Attention popups

### Entry Point (`js/app.js`)

#### Application.js
- **Purpose**: Main application initialization
- **Responsibilities**:
  - Instantiates all managers
  - Loads initial orders
  - Exposes app to window for debugging

## Loading Order

The modules must be loaded in the following order in HTML:

```html
<!-- 1. Models -->
<script src="/js/models/Order.js"></script>
<script src="/js/models/OrderStore.js"></script>

<!-- 2. Services -->
<script src="/js/services/OrderAPI.js"></script>

<!-- 3. Components -->
<script src="/js/components/OrderTileComponent.js"></script>
<script src="/js/components/OrderCardComponent.js"></script>
<script src="/js/components/ActionButtonsComponent.js"></script>

<!-- 4. Managers -->
<script src="/js/managers/UIManager.js"></script>
<script src="/js/managers/SocketManager.js"></script>

<!-- 5. Application -->
<script src="/js/app.js"></script>
```

## Benefits of Modular Structure

1. **Better Organization**: Each file has a single responsibility
2. **Easier Navigation**: Find code quickly by module type
3. **Improved Maintainability**: Changes are isolated to specific files
4. **Better Testing**: Each module can be tested independently
5. **Code Reusability**: Components can be reused across pages
6. **Clearer Dependencies**: Module relationships are explicit

## Migration Status

### ✅ Completed
- Order model
- OrderStore model
- OrderAPI service
- OrderTileComponent
- OrderCardComponent
- ActionButtonsComponent

### 🚧 To Do
- Extract UIManager from app.js
- Extract SocketManager from app.js
- Create new app.js entry point
- Update index.html with module imports
- Update admin.html with module imports

## Next Steps

1. Extract UIManager and SocketManager to separate files
2. Create minimal app.js entry point
3. Update HTML files to load modules in correct order
4. Test thoroughly to ensure no regressions
5. Consider using ES6 modules (import/export) in future
