# BitBento Project Structure

## Directory Layout

```
bitbento/
├── server/                    # Backend server code
│   ├── index.js              # Main Express server with Socket.IO
│   ├── database.js           # SQLite database operations
│   ├── analytics.js          # Order analytics and reporting
│   ├── logger.js             # Logging utility
│   └── printOrderReceipt.js  # Thermal printer integration
│
├── public/                    # Frontend dashboard
│   ├── index.html            # Main dashboard
│   ├── admin.html            # Admin analytics dashboard
│   ├── styles.css            # Dashboard styles
│   │
│   └── js/                   # Modular JavaScript
│       ├── models/           # Data models
│       │   ├── Order.js      # Order model with business logic
│       │   └── OrderStore.js # State management
│       │
│       ├── services/         # API services
│       │   └── OrderAPI.js   # HTTP API calls
│       │
│       ├── components/       # UI components
│       │   ├── OrderTileComponent.js      # Kanban tile
│       │   ├── OrderCardComponent.js      # List view card
│       │   └── ActionButtonsComponent.js  # Action buttons
│       │
│       ├── managers/         # Application managers
│       │   ├── UIManager.js     # UI state and rendering
│       │   └── SocketManager.js # WebSocket and audio
│       │
│       └── app.js            # Application entry point
│
├── resources/                 # Static resources
│   ├── double_ding.mp3       # New order notification sound
│   ├── indicator_bell.mp3    # Pending order reminder sound
│   └── favicon.png           # Dashboard favicon
│
├── data/                      # Database files
│   └── orders.db             # SQLite database
│
├── logs/                      # Application logs
│   └── app.log               # Server logs
│
├── archive/                   # Archived old files
│   ├── old-tests/            # Deprecated test scripts
│   ├── old-docs/             # Old documentation
│   └── old-app/              # Old monolithic app.js
│
├── docs/                      # Documentation
│   └── PROJECT-STRUCTURE.md  # This file
│
├── test-unified.js            # Unified test script
├── start-server.sh            # Server start script (Unix)
├── start-server.bat           # Server start script (Windows)
├── package.json               # NPM dependencies
└── README.md                  # Main documentation
```

## Modular Frontend Architecture

The frontend has been refactored from a single 1017-line file into clean, maintainable modules:

### Models (Data & Business Logic)
- **Order.js** - Order entity with methods like `needsAttention()`, `getTimeAgo()`
- **OrderStore.js** - Centralized state with observer pattern

### Services (API Layer)
- **OrderAPI.js** - HTTP requests to backend

### Components (UI Rendering)
- **OrderTileComponent.js** - Kanban board tiles
- **OrderCardComponent.js** - Detailed list view cards
- **ActionButtonsComponent.js** - Dynamic action buttons

### Managers (Application Logic)
- **UIManager.js** - DOM manipulation, event handling, rendering
- **SocketManager.js** - WebSocket events, audio notifications, popups

### Entry Point
- **app.js** - Initializes all managers and loads orders

## Data Flow

```
VAPI Call → POST /api/orders → Database → Socket.IO → All Terminals
                                    ↓
                              Thermal Printers
                              (if confirmed)
```

## Testing

Use the unified test script:
```bash
node test-unified.js
```

Features:
- Automatic database cleanup
- Tests all scenarios (standard, attention, confidence)
- No duplicate order ID issues

## Archive

Old files preserved for reference:
- `archive/old-tests/` - Individual test scripts (replaced by test-unified.js)
- `archive/old-docs/` - Consolidated documentation
- `archive/old-app/` - Original monolithic app.js (replaced by modular structure)
