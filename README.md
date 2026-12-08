# BitBento

Voice AI phone ordering for a takeaway restaurant. A VAPI voice agent takes the order over the phone and posts it to this server. The server stores it, pushes it to every kitchen screen in real time over Socket.IO, and prints a receipt on the restaurant's thermal printers.

Stack: Node.js, Express, Socket.IO, SQLite (better-sqlite3), ESC/POS thermal printing, VAPI.

## How it works

```
 Caller ──► VAPI voice agent
                │  POST /api/orders  (structured order: items, address, payment)
                ▼
        ┌──────────────────────┐
        │ Node.js server       │
        │  Express REST API    │──► SQLite (orders.db)
        │  Socket.IO hub       │──► thermal printers on the LAN (port 9100)
        └─────────┬────────────┘
                  │ order:created / order:updated / order:deleted
        ┌─────────┼─────────┐
        ▼         ▼         ▼
    Screen 1   Screen 2   Screen N   (browser dashboards, kanban view)
```

1. The voice agent collects items, order type (pickup or delivery), address and payment method, then calls the order webhook.
2. The server validates the payload and decides the initial status. Cash orders that are complete are auto-confirmed and printed straight away. Card or partial orders wait as `pending` for a staff member to confirm.
3. Every change is broadcast to all connected screens, so the kitchen and the counter always see the same board.
4. On confirmation the server finds every thermal printer on the local network and prints the receipt to all of them. Printing never blocks the API response.

## Design decisions

- **Local-first.** Runs on one machine in the restaurant with SQLite. There's no cloud database and no running cost. Screens are just browsers on the same network.
- **Status model built around the phone flow.** `pending → confirmed → fulfilled`, with `cancelled` possible at any point. Partial orders (the call dropped or the agent couldn't finish) go `pending → posted_on_pos`, so staff can re-enter them on the till by hand instead of losing them.
- **Push, not poll.** Screens load today's orders once and then apply Socket.IO events. Audio alerts sound for new orders, plus a reminder for orders nobody has acted on.
- **Printer auto-discovery.** Scans the local subnet for ESC/POS printers on port 9100, so you don't configure printer IPs by hand.
- **Built-in tunnel for development.** Set `ENABLE_NGROK=true` and the server opens an ngrok tunnel and prints the webhook URL to paste into VAPI.
- **Menu import.** `helpers/parse-menu.js` turns a restaurant's online menu page into structured JSON for the voice agent's prompt.

## Run it

```bash
npm install
cp docs/.env.example .env   # set PORT, ENABLE_NGROK, NGROK_AUTHTOKEN
npm start                   # http://localhost:3000
```

Open `http://<server-ip>:3000` on each screen. Send a test order:

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"customer_name":"Test","phone":"+1234567890","order_type":"pickup",
       "payment_method":"cash","items":[{"name":"Margherita","quantity":1}]}'
```

`node helpers/test-unified.js` runs end-to-end scenarios against a running server.

## API

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/orders` | Create an order (VAPI webhook) |
| GET | `/api/orders` | List orders (filter with `?created=today` or `?status=`) |
| GET | `/api/orders/:id` | Get one order |
| PUT | `/api/orders/:id` | Change status |
| PUT | `/api/orders/:id/payment` | Change payment status |
| DELETE | `/api/orders/:id` | Delete an order |
| GET | `/api/health` | Health check |

More detail is in [`docs/`](docs/): API, deployment, printer integration, troubleshooting.

## Limitations

- The webhook is unauthenticated. Before exposing it beyond a tunnel used for testing, it needs VAPI's webhook-secret verification.
- There's no login on the screens. It assumes a trusted restaurant LAN.
