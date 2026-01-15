# Copy Trading Platform

A full-stack copy trading solution for MT4/MT5 that enables master traders to share signals with followers in real-time.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            COPY TRADING PLATFORM                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────┐        ┌──────────────────────┐        ┌─────────────┐ │
│  │   MASTER MT5    │        │    NODE.JS BACKEND   │        │ FOLLOWER MT5│ │
│  │                 │  HTTP  │                      │  HTTP  │             │ │
│  │  Master EA ─────┼───────►│  /api/signals (POST) │◄───────┼── Follower  │ │
│  │  Detects trades │        │                      │        │  EA polls   │ │
│  │  Sends signals  │        │  PostgreSQL DB       │        │  Executes   │ │
│  └─────────────────┘        │  • Users             │        └─────────────┘ │
│                             │  • Subscriptions     │                        │
│                             │  • Signals           │                        │
│  ┌─────────────────┐        │  • Copied Trades     │        ┌─────────────┐ │
│  │   WEB DASHBOARD │        │                      │        │   MOBILE    │ │
│  │   (React/Gatsby)│◄──────►│  WebSocket Server    │◄──────►│     APP     │ │
│  │                 │        │  Real-time updates   │        │  (Future)   │ │
│  └─────────────────┘        └──────────────────────┘        └─────────────┘ │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Features

### For Masters (Signal Providers)
- ✅ Automatic trade detection via EA
- ✅ Broadcasts BUY/SELL/CLOSE/MODIFY signals
- ✅ Magic number filtering
- ✅ Public profile with performance stats
- ✅ Set profit share and monthly fees
- ✅ Control maximum followers

### For Followers (Copiers)
- ✅ Subscribe to multiple masters
- ✅ Customizable lot multiplier
- ✅ Risk-based position sizing
- ✅ Maximum lot size limits
- ✅ Symbol filtering (allow/block lists)
- ✅ Copy SL/TP controls
- ✅ Daily loss limits
- ✅ Maximum open trades limit

### Platform Features
- ✅ Email/Password authentication
- ✅ OAuth (Google, GitHub)
- ✅ JWT token management
- ✅ Real-time WebSocket updates
- ✅ RESTful API for polling
- ✅ Comprehensive audit logging

## Tech Stack

| Component | Technology |
|-----------|------------|
| Backend | Node.js + Express |
| Database | PostgreSQL + Prisma ORM |
| Real-time | WebSocket (ws) |
| Auth | JWT + Passport.js |
| Frontend | Gatsby + React + Redux |
| Styling | Material UI + SASS |
| Trading | MT5 Expert Advisors (MQL5) |

## Project Structure

```
copy-trading-platform/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Database schema
│   ├── src/
│   │   ├── config/                # Configuration
│   │   ├── controllers/           # Request handlers
│   │   ├── middleware/            # Auth, error handling
│   │   ├── routes/                # API routes
│   │   ├── services/              # Business logic
│   │   ├── websocket/             # WebSocket server
│   │   └── index.js               # Entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/                       # React/Gatsby web dashboard
│   ├── src/
│   │   ├── components/            # React components
│   │   ├── hooks/                 # Custom hooks
│   │   ├── layouts/               # Page layouts
│   │   ├── pages/                 # Gatsby pages
│   │   ├── reducers/              # Redux reducers (5-slice)
│   │   ├── services/              # API client, theme
│   │   ├── store/                 # Redux store, actions, selectors
│   │   └── styles/                # Global SASS
│   └── package.json
│
├── source-code/                    # ⚠️ PRIVATE - Never distribute!
│   └── expert-advisors/
│       ├── Include/
│       │   └── CopyTradeHTTP.mqh  # Shared HTTP/license utilities
│       ├── Master/
│       │   └── CopyTrade_Master.mq5
│       └── Follower/
│           └── CopyTrade_Follower.mq5
│
└── distribution/                   # ✅ Safe to share with users
    └── MT5-Experts/
        ├── CopyTrade_Master.ex5   # Compiled (after you compile)
        ├── CopyTrade_Follower.ex5 # Compiled (after you compile)
        └── README.txt             # User installation guide
```

## ⚠️ Important: Source Code Protection

The `source-code/` folder contains your proprietary MQL5 source files:
- **NEVER share `.mq5` files** - These are your intellectual property
- **Only distribute `.ex5` files** - These are compiled and encrypted

### Compiling EAs

1. Open MetaEditor in MetaTrader 5 (press F4)
2. Open source file from `source-code/expert-advisors/`
3. Press F7 to compile
4. Copy resulting `.ex5` file to `distribution/MT5-Experts/`

### EA Protection Features

The EAs include multiple layers of protection:

| Feature | Description |
|---------|-------------|
| **License Expiry** | Hardcoded expiry date (failsafe) |
| **Server Validation** | Validates token with your backend |
| **Account Binding** | Token only works with registered account |
| **Version Control** | Server can reject outdated EA versions |
| **Fingerprinting** | Tracks terminal/account combination |
| **Periodic Revalidation** | Re-checks license every 6 hours |

## Quick Start

### 1. Backend Setup

```bash
cd copy-trading-platform/backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Setup database
npx prisma generate
npx prisma db push

# Start development server
npm run dev
```

### 2. Database Setup

```bash
# Install PostgreSQL (if not installed)
# Ubuntu/Debian:
sudo apt install postgresql

# macOS:
brew install postgresql

# Create database
sudo -u postgres createdb copy_trading

# Update DATABASE_URL in .env
DATABASE_URL="postgresql://postgres:password@localhost:5432/copy_trading"
```

### 3. Frontend Setup

```bash
cd copy-trading-platform/frontend

# Install dependencies
npm install

# Start development server
npm run develop

# Build for production
npm run build
```

The frontend will be available at `http://localhost:8000`

### 5. MT5 Setup (For End Users)

Users should follow the instructions in `distribution/MT5-Experts/README.txt`:

1. **Enable WebRequest in MT5:**
   - Tools → Options → Expert Advisors
   - Check "Allow WebRequest for listed URL"
   - Add your server URL (e.g., `https://copytrading.app`)

2. **Install Expert Advisors:**
   - Download the `.ex5` files from your distribution
   - Copy to `MQL5/Experts/` folder in MT5
   - Restart MetaTrader 5

3. **Configure Master EA:**
   - Register account on web dashboard
   - Add MT5 account as "Master"
   - Copy the API Token
   - Attach `CopyTrade_Master.ex5` to a chart
   - Enter Server URL and API Token

4. **Configure Follower EA:**
   - Register account on web dashboard
   - Subscribe to a Master
   - Add your MT5 account
   - Copy the API Token
   - Attach `CopyTrade_Follower.ex5` to a chart
   - Enter Server URL and API Token

### 6. Compiling EAs (For Developers)

⚠️ Only if you need to modify the source code:

1. Open MetaEditor (press F4 in MT5)
2. Open `source-code/expert-advisors/Master/CopyTrade_Master.mq5`
3. Press F7 to compile
4. Copy `CopyTrade_Master.ex5` to `distribution/MT5-Experts/`
5. Repeat for Follower EA

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/auth/google` | Google OAuth |
| GET | `/api/auth/github` | GitHub OAuth |

### Signals (EA Communication)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/signals/validate-license` | Validate EA license |
| POST | `/api/signals/connect` | EA connects to server |
| POST | `/api/signals/disconnect` | EA disconnects |
| POST | `/api/signals` | Master sends signal |
| POST | `/api/signals/receive` | Master sends signal (alias) |
| GET | `/api/signals/pending` | Follower gets pending signals |
| GET | `/api/signals/poll` | Follower polls for signals |
| POST | `/api/signals/:id/executed` | Report execution |
| POST | `/api/signals/:id/closed` | Report close |
| POST | `/api/signals/heartbeat` | Keep-alive |
| POST | `/api/signals/account-update` | Update balance/equity |

### MT Accounts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/accounts` | List user's accounts |
| POST | `/api/accounts` | Register new account |
| GET | `/api/accounts/:id` | Get account details |
| POST | `/api/accounts/:id/regenerate-token` | New API token |
| DELETE | `/api/accounts/:id` | Delete account |

### Subscriptions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/subscriptions` | List subscriptions |
| POST | `/api/subscriptions` | Subscribe to master |
| GET | `/api/subscriptions/:id` | Subscription details |
| PATCH | `/api/subscriptions/:id` | Update settings |
| POST | `/api/subscriptions/:id/pause` | Pause copying |
| POST | `/api/subscriptions/:id/resume` | Resume copying |
| DELETE | `/api/subscriptions/:id` | Unsubscribe |

### Masters (Public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/masters` | List public masters |
| GET | `/api/masters/:id` | Master profile |
| POST | `/api/masters` | Create master profile |
| PATCH | `/api/masters/:id` | Update profile |
| GET | `/api/masters/:id/stats` | Performance stats |
| GET | `/api/masters/:id/followers` | List followers |

## Signal Flow

```
1. Master EA detects trade (OnTradeTransaction)
         │
         ▼
2. Master EA sends HTTP POST to /api/signals
   {
     "ticket": "123456",
     "symbol": "EURUSD",
     "action": "BUY",
     "lotSize": 0.1,
     "entryPrice": 1.1050,
     "stopLoss": 1.1000,
     "takeProfit": 1.1100
   }
         │
         ▼
3. Backend validates & stores signal
         │
         ▼
4. Backend creates CopiedTrade records for each subscriber
         │
         ▼
5. Follower EA polls GET /api/signals/pending
         │
         ▼
6. Follower EA executes trade with adjusted lot size
         │
         ▼
7. Follower EA reports execution POST /api/signals/:id/executed
         │
         ▼
8. When position closes, Follower EA reports POST /api/signals/:id/closed
```

## Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/copy_trading"

# Server
NODE_ENV=development
PORT=3001
API_URL=http://localhost:3001

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=7d

# OAuth (optional)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...

# Frontend
FRONTEND_URL=http://localhost:8000
CORS_ORIGINS=http://localhost:8000,http://localhost:3000
```

## Security Considerations

1. **API Tokens**: Each MT account gets a unique token. Regenerate if compromised.
2. **HTTPS**: Use HTTPS in production for all API calls.
3. **Rate Limiting**: Implement rate limiting for production.
4. **Input Validation**: All inputs are validated with express-validator/Zod.
5. **JWT Rotation**: Access tokens expire in 15 minutes, refresh tokens in 7 days.

## Development

```bash
# Run backend in development
cd backend
npm run dev

# View database
npx prisma studio

# Run migrations
npx prisma migrate dev

# Generate Prisma client
npx prisma generate
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong JWT secrets
3. Configure proper CORS origins
4. Set up SSL/HTTPS
5. Use a process manager (PM2)
6. Configure database backups
7. Set up monitoring and logging

## License

MIT License - See LICENSE file for details.

## Support

For issues and feature requests, please open a GitHub issue.
