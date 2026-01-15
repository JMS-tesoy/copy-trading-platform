# CopyTrade Expert Advisors - Installation Guide

## 📦 Files Included

- `CopyTrade_Master.ex5` - For signal providers (Masters)
- `CopyTrade_Follower.ex5` - For copy traders (Followers)

## 🚀 Quick Installation

### Step 1: Copy Files to MT5

1. Open MetaTrader 5
2. Go to **File → Open Data Folder**
3. Navigate to `MQL5/Experts/`
4. Copy the `.ex5` files here

### Step 2: Restart MetaTrader 5

Close and reopen MT5 to load the new EAs.

### Step 3: Enable Web Requests

1. Go to **Tools → Options → Expert Advisors**
2. Check ✅ **Allow WebRequest for listed URL**
3. Add your server URL (e.g., `https://copytrading.app`)
4. Click OK

### Step 4: Attach EA to Chart

1. Open the **Navigator** panel (Ctrl+N)
2. Expand **Expert Advisors**
3. Drag the appropriate EA onto your chart:
   - **CopyTrade_Master** - If you're sharing signals
   - **CopyTrade_Follower** - If you're copying trades

### Step 5: Configure EA Settings

Enter your settings in the EA configuration window:

| Setting | Description |
|---------|-------------|
| **Server URL** | Your platform API URL |
| **API Token** | Your unique token from the dashboard |

---

## ⚙️ Master EA Settings

| Setting | Default | Description |
|---------|---------|-------------|
| Server URL | http://localhost:3001/api | API server address |
| API Token | (required) | Your master account token |
| Send Stop Loss | true | Include SL in signals |
| Send Take Profit | true | Include TP in signals |
| Send Modifications | true | Broadcast SL/TP changes |
| Send Partial Closes | true | Broadcast partial closures |
| Hide Balance | true | Don't share balance with server |
| Min Lot to Send | 0.01 | Minimum lot size to broadcast |

---

## ⚙️ Follower EA Settings

| Setting | Default | Description |
|---------|---------|-------------|
| Server URL | http://localhost:3001/api | API server address |
| API Token | (required) | Your follower account token |
| Lot Multiplier | 1.0 | 1 = same as master, 0.5 = half |
| Max Lot Size | 1.0 | Maximum lot per trade |
| Min Lot Size | 0.01 | Minimum lot per trade |
| Max Open Trades | 10 | Maximum concurrent positions |
| Slippage | 10 | Maximum slippage in points |
| Copy Stop Loss | true | Copy master's stop loss |
| Copy Take Profit | true | Copy master's take profit |
| Max Daily Loss $ | 0 | Daily loss limit (0 = disabled) |
| Max Daily Loss % | 0 | Daily loss limit % (0 = disabled) |
| Symbol Suffix | "" | Broker symbol suffix (e.g., ".pro") |
| Symbol Prefix | "" | Broker symbol prefix |

---

## 🔐 License Information

- Licensed to: Your registered email
- Valid until: Check your dashboard
- Accounts: Registered accounts only

### Important Notes:
- One license per MT5 terminal
- EA only works with registered accounts
- Unauthorized distribution is prohibited
- License validates on startup and periodically

---

## ❓ Troubleshooting

### EA doesn't appear in Navigator
- Restart MT5 after copying files
- Check if files are in correct folder

### "License Expired" error
- Renew subscription at your dashboard
- Contact support if issues persist

### "Account Mismatch" error
- Register this MT5 account in your dashboard
- Use the correct API token for this account

### "WebRequest failed"
- Enable WebRequest in Tools → Options
- Add server URL to allowed list
- Check internet connection

### Trades not copying
- Verify both Master and Follower EAs are running
- Check subscription status in dashboard
- Verify symbol names match (use Symbol Suffix if needed)

---

## 📞 Support

- Website: https://copytrading.app
- Email: support@copytrading.app
- Dashboard: https://copytrading.app/app/accounts

---

**Version:** 1.0.3  
**Build:** 103  
**Last Updated:** 2025
