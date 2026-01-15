//+------------------------------------------------------------------+
//|                                          CopyTrade_Master.mq5    |
//|                                    Copy Trading Platform         |
//|                                  CONFIDENTIAL - DO NOT DISTRIBUTE|
//+------------------------------------------------------------------+
#property copyright   "Copy Trading Platform"
#property link        "https://copytrading.app"
#property version     "1.0.3"
#property description "Master EA - Broadcasts your trades to followers"
#property description "Licensed software - Unauthorized distribution prohibited"
#property strict

#include <Trade\Trade.mqh>
#include "..\Include\CopyTradeHTTP.mqh"

//+------------------------------------------------------------------+
//| Input Parameters                                                  |
//+------------------------------------------------------------------+
input group "=== Server Configuration ==="
input string   InpServerURL     = "http://localhost:3001/api";  // Server URL
input string   InpApiToken      = "";                            // API Token (from dashboard)

input group "=== Signal Settings ==="
input bool     InpSendSL        = true;                          // Send Stop Loss
input bool     InpSendTP        = true;                          // Send Take Profit
input bool     InpSendModify    = true;                          // Send Modifications
input bool     InpSendPartials  = true;                          // Send Partial Closes

input group "=== Risk Settings ==="
input bool     InpHideBalance   = true;                          // Hide Balance from Followers
input double   InpMinLotToSend  = 0.01;                          // Minimum Lot to Broadcast

input group "=== Display Settings ==="
input bool     InpShowPanel     = true;                          // Show Info Panel
input color    InpPanelColor    = clrDodgerBlue;                 // Panel Color

//+------------------------------------------------------------------+
//| Global Variables                                                  |
//+------------------------------------------------------------------+
CTrade         trade;
LicenseInfo    g_license;
bool           g_isConnected = false;
bool           g_isLicenseValid = false;
int            g_signalsSent = 0;
int            g_signalsFailed = 0;
datetime       g_lastHeartbeat = 0;
datetime       g_lastLicenseCheck = 0;
string         g_lastError = "";

// License check interval (every 6 hours)
#define LICENSE_CHECK_INTERVAL  21600

// Heartbeat interval (every 30 seconds)
#define HEARTBEAT_INTERVAL      30

//+------------------------------------------------------------------+
//| Expert Initialization                                             |
//+------------------------------------------------------------------+
int OnInit() {
   // ============================================================
   // SECURITY CHECK 1: Local License Expiry
   // ============================================================
   if(!CheckLocalLicenseExpiry()) {
      Alert("❌ License Expired!\n\n",
            "Your CopyTrade Master EA license has expired.\n",
            "Please renew at: https://copytrading.app\n\n",
            "Expiry Date: ", TimeToString(LICENSE_EXPIRY, TIME_DATE));
      return INIT_FAILED;
   }
   
   // ============================================================
   // SECURITY CHECK 2: Validate API Token
   // ============================================================
   if(StringLen(InpApiToken) < 10) {
      Alert("❌ Invalid Configuration!\n\n",
            "Please enter your API Token from the dashboard.\n",
            "Get your token at: https://copytrading.app/app/accounts");
      return INIT_FAILED;
   }
   
   // ============================================================
   // SECURITY CHECK 3: Server License Validation
   // ============================================================
   Print("[Master] Validating license with server...");
   g_license = ValidateLicense(InpServerURL, InpApiToken);
   
   if(!g_license.isValid) {
      string errorMsg = "❌ License Validation Failed!\n\n";
      
      switch(g_license.status) {
         case LICENSE_INVALID_TOKEN:
            errorMsg += "Invalid API token. Please check your token.";
            break;
         case LICENSE_ACCOUNT_MISMATCH:
            errorMsg += "This token is not authorized for account " + 
                       IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + ".\n" +
                       "Please register this account in your dashboard.";
            break;
         case LICENSE_EXPIRED:
            errorMsg += "Your subscription has expired.\n" +
                       "Please renew at: https://copytrading.app";
            break;
         case LICENSE_BANNED:
            errorMsg += "Your account has been suspended.\n" +
                       "Please contact support.";
            break;
         case LICENSE_VERSION_OUTDATED:
            errorMsg += "This EA version is outdated.\n" +
                       "Please download the latest version.";
            break;
         default:
            errorMsg += "Could not connect to license server.\n" +
                       "Error: " + g_license.message;
      }
      
      Alert(errorMsg);
      
      // Allow offline mode for connection issues only
      if(g_license.status != LICENSE_SERVER_ERROR) {
         return INIT_FAILED;
      }
      
      Print("[Master] WARNING: Running in offline mode - limited functionality");
   } else {
      g_isLicenseValid = true;
      Print("[Master] ✅ License validated successfully");
      Print("[Master] Account: ", g_license.accountNumber);
      if(g_license.expiryDate > 0) {
         Print("[Master] Expiry: ", TimeToString(g_license.expiryDate, TIME_DATE));
      }
   }
   
   g_lastLicenseCheck = TimeCurrent();
   
   // ============================================================
   // CONNECT TO SERVER
   // ============================================================
   if(!ConnectToServer()) {
      if(g_isLicenseValid) {
         Alert("⚠️ Warning: Could not connect to signal server.\n",
               "Signals will not be broadcast.\n",
               "Please check your internet connection.");
      }
   }
   
   // Setup trade object
   trade.SetExpertMagicNumber(0);  // Monitor all trades
   
   // Display panel
   if(InpShowPanel) {
      UpdatePanel();
   }
   
   Print("[Master] EA v", EA_VERSION, " initialized successfully");
   Print("[Master] Monitoring account: ", AccountInfoInteger(ACCOUNT_LOGIN));
   
   return INIT_SUCCEEDED;
}

//+------------------------------------------------------------------+
//| Expert Deinitialization                                           |
//+------------------------------------------------------------------+
void OnDeinit(const int reason) {
   // Send disconnect signal
   if(g_isConnected) {
      SendDisconnect();
   }
   
   // Clean up chart objects
   ObjectsDeleteAll(0, "CopyTrade_");
   Comment("");
   
   Print("[Master] EA deinitialized. Signals sent: ", g_signalsSent, 
         ", Failed: ", g_signalsFailed);
}

//+------------------------------------------------------------------+
//| Expert Tick Handler                                               |
//+------------------------------------------------------------------+
void OnTick() {
   // Periodic license re-validation (every 6 hours)
   if(TimeCurrent() - g_lastLicenseCheck > LICENSE_CHECK_INTERVAL) {
      RevalidateLicense();
   }
   
   // Heartbeat
   if(TimeCurrent() - g_lastHeartbeat > HEARTBEAT_INTERVAL) {
      SendHeartbeat();
      g_lastHeartbeat = TimeCurrent();
   }
   
   // Update panel
   if(InpShowPanel) {
      UpdatePanel();
   }
}

//+------------------------------------------------------------------+
//| Trade Transaction Handler                                         |
//+------------------------------------------------------------------+
void OnTradeTransaction(const MqlTradeTransaction& trans,
                        const MqlTradeRequest& request,
                        const MqlTradeResult& result) {
   // Skip if not licensed
   if(!g_isLicenseValid && g_license.status != LICENSE_SERVER_ERROR) {
      return;
   }
   
   // Skip if not connected
   if(!g_isConnected) {
      return;
   }
   
   // Process different transaction types
   switch(trans.type) {
      case TRADE_TRANSACTION_DEAL_ADD:
         ProcessDealAdd(trans);
         break;
         
      case TRADE_TRANSACTION_ORDER_DELETE:
         // Order filled or cancelled
         break;
         
      case TRADE_TRANSACTION_POSITION:
         if(InpSendModify) {
            ProcessPositionModify(trans);
         }
         break;
   }
}

//+------------------------------------------------------------------+
//| Process New Deal (Open/Close)                                     |
//+------------------------------------------------------------------+
void ProcessDealAdd(const MqlTradeTransaction& trans) {
   // Get deal info
   ulong dealTicket = trans.deal;
   if(dealTicket == 0) return;
   
   // Select the deal
   if(!HistoryDealSelect(dealTicket)) return;
   
   ENUM_DEAL_ENTRY entry = (ENUM_DEAL_ENTRY)HistoryDealGetInteger(dealTicket, DEAL_ENTRY);
   ENUM_DEAL_TYPE dealType = (ENUM_DEAL_TYPE)HistoryDealGetInteger(dealTicket, DEAL_TYPE);
   
   // Only process buy/sell deals
   if(dealType != DEAL_TYPE_BUY && dealType != DEAL_TYPE_SELL) return;
   
   string symbol = HistoryDealGetString(dealTicket, DEAL_SYMBOL);
   double volume = HistoryDealGetDouble(dealTicket, DEAL_VOLUME);
   double price = HistoryDealGetDouble(dealTicket, DEAL_PRICE);
   ulong positionId = HistoryDealGetInteger(dealTicket, DEAL_POSITION_ID);
   
   // Check minimum lot
   if(volume < InpMinLotToSend) return;
   
   if(entry == DEAL_ENTRY_IN) {
      // New position opened
      SendSignal("OPEN", symbol, dealType == DEAL_TYPE_BUY ? "BUY" : "SELL",
                 volume, price, positionId, dealTicket);
   }
   else if(entry == DEAL_ENTRY_OUT || entry == DEAL_ENTRY_INOUT) {
      // Position closed (full or partial)
      bool isPartial = (entry == DEAL_ENTRY_INOUT);
      
      if(isPartial && !InpSendPartials) return;
      
      SendSignal(isPartial ? "PARTIAL_CLOSE" : "CLOSE", symbol, 
                 dealType == DEAL_TYPE_BUY ? "SELL" : "BUY",  // Opposite for close
                 volume, price, positionId, dealTicket);
   }
}

//+------------------------------------------------------------------+
//| Process Position Modification                                     |
//+------------------------------------------------------------------+
void ProcessPositionModify(const MqlTradeTransaction& trans) {
   if(trans.position == 0) return;
   
   // Get position details
   if(!PositionSelectByTicket(trans.position)) return;
   
   string symbol = PositionGetString(POSITION_SYMBOL);
   double sl = PositionGetDouble(POSITION_SL);
   double tp = PositionGetDouble(POSITION_TP);
   
   // Build modify signal
   string json = "{";
   json += "\"action\":\"MODIFY\",";
   json += "\"positionId\":" + IntegerToString(trans.position) + ",";
   json += "\"symbol\":\"" + symbol + "\"";
   
   if(InpSendSL && sl > 0) {
      json += ",\"sl\":" + DoubleToString(sl, (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS));
   }
   if(InpSendTP && tp > 0) {
      json += ",\"tp\":" + DoubleToString(tp, (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS));
   }
   
   json += ",\"timestamp\":" + IntegerToString(TimeCurrent());
   json += "}";
   
   // Send to server
   string url = InpServerURL + "/signals/receive";
   HttpResponse response = HttpPost(url, InpApiToken, json);
   
   if(response.success) {
      g_signalsSent++;
      Print("[Master] ✅ Modify signal sent: ", symbol);
   } else {
      g_signalsFailed++;
      g_lastError = "Modify failed: " + response.error;
      Print("[Master] ❌ Failed to send modify: ", response.error);
   }
}

//+------------------------------------------------------------------+
//| Send Trade Signal                                                 |
//+------------------------------------------------------------------+
void SendSignal(string action, string symbol, string type, 
                double lots, double price, ulong positionId, ulong dealTicket) {
   
   int digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);
   
   // Get SL/TP if position exists
   double sl = 0, tp = 0;
   if(action == "OPEN" && PositionSelectByTicket(positionId)) {
      sl = PositionGetDouble(POSITION_SL);
      tp = PositionGetDouble(POSITION_TP);
   }
   
   // Build JSON payload
   string json = "{";
   json += "\"action\":\"" + action + "\",";
   json += "\"symbol\":\"" + symbol + "\",";
   json += "\"type\":\"" + type + "\",";
   json += "\"lots\":" + DoubleToString(lots, 2) + ",";
   json += "\"price\":" + DoubleToString(price, digits) + ",";
   json += "\"positionId\":" + IntegerToString(positionId) + ",";
   json += "\"dealTicket\":" + IntegerToString(dealTicket);
   
   if(InpSendSL && sl > 0) {
      json += ",\"sl\":" + DoubleToString(sl, digits);
   }
   if(InpSendTP && tp > 0) {
      json += ",\"tp\":" + DoubleToString(tp, digits);
   }
   
   json += ",\"timestamp\":" + IntegerToString(TimeCurrent());
   json += ",\"eaVersion\":\"" + EA_VERSION + "\"";
   json += "}";
   
   // Send to server
   string url = InpServerURL + "/signals/receive";
   HttpResponse response = HttpPost(url, InpApiToken, json);
   
   if(response.success) {
      g_signalsSent++;
      g_isConnected = true;
      Print("[Master] ✅ Signal sent: ", action, " ", type, " ", lots, " ", symbol, " @ ", price);
   } else {
      g_signalsFailed++;
      g_lastError = action + " failed: " + response.error;
      Print("[Master] ❌ Failed to send signal: ", response.error);
      
      // Check if it's a license issue
      if(response.statusCode == 401 || response.statusCode == 403) {
         g_isLicenseValid = false;
         Print("[Master] License issue detected. Please re-validate.");
      }
   }
}

//+------------------------------------------------------------------+
//| Connect to Server                                                 |
//+------------------------------------------------------------------+
bool ConnectToServer() {
   string json = "{";
   json += "\"event\":\"connect\",";
   json += "\"accountNumber\":\"" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + "\",";
   json += "\"broker\":\"" + AccountInfoString(ACCOUNT_COMPANY) + "\",";
   json += "\"server\":\"" + AccountInfoString(ACCOUNT_SERVER) + "\",";
   json += "\"role\":\"master\",";
   json += "\"eaVersion\":\"" + EA_VERSION + "\",";
   json += "\"eaBuild\":" + IntegerToString(EA_BUILD);
   
   if(!InpHideBalance) {
      json += ",\"balance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2);
      json += ",\"equity\":" + DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY), 2);
   }
   
   json += "}";
   
   string url = InpServerURL + "/signals/connect";
   HttpResponse response = HttpPost(url, InpApiToken, json);
   
   if(response.success) {
      g_isConnected = true;
      Print("[Master] ✅ Connected to server");
      return true;
   } else {
      g_isConnected = false;
      g_lastError = "Connection failed: " + response.error;
      Print("[Master] ❌ Failed to connect: ", response.error);
      return false;
   }
}

//+------------------------------------------------------------------+
//| Send Disconnect Signal                                            |
//+------------------------------------------------------------------+
void SendDisconnect() {
   string json = "{\"event\":\"disconnect\"}";
   string url = InpServerURL + "/signals/disconnect";
   HttpPost(url, InpApiToken, json);
   g_isConnected = false;
}

//+------------------------------------------------------------------+
//| Send Heartbeat                                                    |
//+------------------------------------------------------------------+
void SendHeartbeat() {
   string json = "{";
   json += "\"event\":\"heartbeat\",";
   json += "\"timestamp\":" + IntegerToString(TimeCurrent()) + ",";
   json += "\"openPositions\":" + IntegerToString(PositionsTotal());
   
   if(!InpHideBalance) {
      json += ",\"balance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2);
      json += ",\"equity\":" + DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY), 2);
   }
   
   json += "}";
   
   string url = InpServerURL + "/signals/heartbeat";
   HttpResponse response = HttpPost(url, InpApiToken, json);
   
   g_isConnected = response.success;
}

//+------------------------------------------------------------------+
//| Re-validate License Periodically                                  |
//+------------------------------------------------------------------+
void RevalidateLicense() {
   Print("[Master] Periodic license re-validation...");
   
   g_license = ValidateLicense(InpServerURL, InpApiToken);
   g_lastLicenseCheck = TimeCurrent();
   
   if(!g_license.isValid && g_license.status != LICENSE_SERVER_ERROR) {
      g_isLicenseValid = false;
      Alert("⚠️ License Issue Detected!\n\n", g_license.message);
      
      // For critical license issues, stop the EA
      if(g_license.status == LICENSE_BANNED || 
         g_license.status == LICENSE_EXPIRED) {
         ExpertRemove();
      }
   } else if(g_license.isValid) {
      g_isLicenseValid = true;
      Print("[Master] ✅ License re-validated successfully");
   }
}

//+------------------------------------------------------------------+
//| Update Info Panel                                                 |
//+------------------------------------------------------------------+
void UpdatePanel() {
   string status = g_isConnected ? "🟢 Connected" : "🔴 Disconnected";
   string license = g_isLicenseValid ? "✅ Valid" : "❌ Invalid";
   
   string panel = "";
   panel += "══════════════════════════════\n";
   panel += "   CopyTrade Master v" + EA_VERSION + "\n";
   panel += "══════════════════════════════\n";
   panel += "License: " + license + "\n";
   panel += "Status: " + status + "\n";
   panel += "Account: " + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + "\n";
   panel += "──────────────────────────────\n";
   panel += "Signals Sent: " + IntegerToString(g_signalsSent) + "\n";
   panel += "Signals Failed: " + IntegerToString(g_signalsFailed) + "\n";
   panel += "Open Positions: " + IntegerToString(PositionsTotal()) + "\n";
   panel += "──────────────────────────────\n";
   
   if(StringLen(g_lastError) > 0) {
      panel += "Last Error: " + g_lastError + "\n";
   }
   
   panel += "══════════════════════════════\n";
   
   Comment(panel);
}
//+------------------------------------------------------------------+
