//+------------------------------------------------------------------+
//|                                        CopyTrade_Follower.mq5    |
//|                                    Copy Trading Platform         |
//|                                  CONFIDENTIAL - DO NOT DISTRIBUTE|
//+------------------------------------------------------------------+
#property copyright   "Copy Trading Platform"
#property link        "https://copytrading.app"
#property version     "1.0.3"
#property description "Follower EA - Copies trades from subscribed masters"
#property description "Licensed software - Unauthorized distribution prohibited"
#property strict

#include <Trade\Trade.mqh>
#include "..\Include\CopyTradeHTTP.mqh"

//+------------------------------------------------------------------+
//| Input Parameters                                                  |
//+------------------------------------------------------------------+
input group "=== Server Configuration ==="
input string   InpServerURL        = "http://localhost:3001/api";  // Server URL
input string   InpApiToken         = "";                            // API Token

input group "=== Copy Settings ==="
input double   InpLotMultiplier    = 1.0;                           // Lot Multiplier (1=same, 0.5=half)
input double   InpMaxLotSize       = 1.0;                           // Maximum Lot Size
input double   InpMinLotSize       = 0.01;                          // Minimum Lot Size
input int      InpMaxOpenTrades    = 10;                            // Max Open Trades
input int      InpSlippage         = 10;                            // Max Slippage (points)

input group "=== Risk Management ==="
input bool     InpCopyStopLoss     = true;                          // Copy Stop Loss
input bool     InpCopyTakeProfit   = true;                          // Copy Take Profit
input double   InpMaxDailyLoss     = 0;                             // Max Daily Loss $ (0=disabled)
input double   InpMaxDailyLossPct  = 0;                             // Max Daily Loss % (0=disabled)

input group "=== Symbol Mapping ==="
input string   InpSymbolSuffix     = "";                            // Symbol Suffix (e.g., .pro, _SB)
input string   InpSymbolPrefix     = "";                            // Symbol Prefix

input group "=== Display Settings ==="
input bool     InpShowPanel        = true;                          // Show Info Panel
input int      InpPollInterval     = 1;                             // Signal Poll Interval (seconds)

//+------------------------------------------------------------------+
//| Global Variables                                                  |
//+------------------------------------------------------------------+
CTrade         trade;
LicenseInfo    g_license;
bool           g_isConnected = false;
bool           g_isLicenseValid = false;
bool           g_isPaused = false;
int            g_tradesCopied = 0;
int            g_tradesFailed = 0;
double         g_dailyPnL = 0;
datetime       g_lastPollTime = 0;
datetime       g_lastLicenseCheck = 0;
datetime       g_tradingDay = 0;
string         g_lastError = "";
string         g_lastSignalId = "";

// License check interval (every 6 hours)
#define LICENSE_CHECK_INTERVAL  21600

//+------------------------------------------------------------------+
//| Position Tracking Structure                                       |
//+------------------------------------------------------------------+
struct PositionMapping {
   ulong    masterPositionId;
   ulong    localTicket;
   string   symbol;
   datetime openTime;
};

PositionMapping g_positions[];

//+------------------------------------------------------------------+
//| Expert Initialization                                             |
//+------------------------------------------------------------------+
int OnInit() {
   // ============================================================
   // SECURITY CHECK 1: Local License Expiry
   // ============================================================
   if(!CheckLocalLicenseExpiry()) {
      Alert("❌ License Expired!\n\n",
            "Your CopyTrade Follower EA license has expired.\n",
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
   Print("[Follower] Validating license with server...");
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
      
      Print("[Follower] WARNING: Running in offline mode - trades will not be copied");
      return INIT_SUCCEEDED;
   }
   
   g_isLicenseValid = true;
   g_lastLicenseCheck = TimeCurrent();
   Print("[Follower] ✅ License validated successfully");
   
   // ============================================================
   // CONNECT TO SERVER
   // ============================================================
   if(!ConnectToServer()) {
      Alert("⚠️ Warning: Could not connect to signal server.\n",
            "Please check your internet connection.");
   }
   
   // Setup trade object
   trade.SetExpertMagicNumber(123456);  // Magic number for copied trades
   trade.SetDeviationInPoints(InpSlippage);
   trade.SetTypeFilling(ORDER_FILLING_IOC);
   
   // Initialize trading day
   g_tradingDay = StringToTime(TimeToString(TimeCurrent(), TIME_DATE));
   
   // Set timer for polling signals
   EventSetTimer(InpPollInterval);
   
   // Display panel
   if(InpShowPanel) {
      UpdatePanel();
   }
   
   Print("[Follower] EA v", EA_VERSION, " initialized successfully");
   Print("[Follower] Account: ", AccountInfoInteger(ACCOUNT_LOGIN));
   
   return INIT_SUCCEEDED;
}

//+------------------------------------------------------------------+
//| Expert Deinitialization                                           |
//+------------------------------------------------------------------+
void OnDeinit(const int reason) {
   EventKillTimer();
   
   // Send disconnect signal
   if(g_isConnected) {
      SendDisconnect();
   }
   
   // Clean up
   ObjectsDeleteAll(0, "CopyTrade_");
   Comment("");
   
   Print("[Follower] EA deinitialized. Trades copied: ", g_tradesCopied,
         ", Failed: ", g_tradesFailed);
}

//+------------------------------------------------------------------+
//| Timer Handler - Poll for Signals                                  |
//+------------------------------------------------------------------+
void OnTimer() {
   // Check if licensed
   if(!g_isLicenseValid && g_license.status != LICENSE_SERVER_ERROR) {
      return;
   }
   
   // Check if paused
   if(g_isPaused) {
      return;
   }
   
   // Periodic license re-validation
   if(TimeCurrent() - g_lastLicenseCheck > LICENSE_CHECK_INTERVAL) {
      RevalidateLicense();
   }
   
   // Check daily loss limit
   if(!CheckDailyLossLimit()) {
      return;
   }
   
   // Reset daily PnL at new day
   datetime today = StringToTime(TimeToString(TimeCurrent(), TIME_DATE));
   if(today != g_tradingDay) {
      g_tradingDay = today;
      g_dailyPnL = 0;
      Print("[Follower] New trading day - daily PnL reset");
   }
   
   // Poll for signals
   PollSignals();
   
   // Update panel
   if(InpShowPanel) {
      UpdatePanel();
   }
}

//+------------------------------------------------------------------+
//| Expert Tick Handler                                               |
//+------------------------------------------------------------------+
void OnTick() {
   // Update panel on tick for real-time PnL
   if(InpShowPanel) {
      UpdatePanel();
   }
}

//+------------------------------------------------------------------+
//| Poll Server for Signals                                           |
//+------------------------------------------------------------------+
void PollSignals() {
   string url = InpServerURL + "/signals/poll";
   
   // Add last signal ID to avoid duplicates
   if(StringLen(g_lastSignalId) > 0) {
      url += "?lastId=" + g_lastSignalId;
   }
   
   HttpResponse response = HttpGet(url, InpApiToken);
   
   if(!response.success) {
      g_isConnected = false;
      
      if(response.statusCode == 401 || response.statusCode == 403) {
         g_isLicenseValid = false;
         g_lastError = "License issue - please re-validate";
      } else {
         g_lastError = "Poll failed: " + response.error;
      }
      return;
   }
   
   g_isConnected = true;
   
   // Parse signals from response
   ProcessSignals(response.body);
}

//+------------------------------------------------------------------+
//| Process Received Signals                                          |
//+------------------------------------------------------------------+
void ProcessSignals(string json) {
   // Check if there are signals
   if(StringFind(json, "\"signals\":[]") >= 0 || 
      StringFind(json, "\"signals\":null") >= 0) {
      return;  // No new signals
   }
   
   // Find signals array
   int signalsStart = StringFind(json, "\"signals\":[");
   if(signalsStart < 0) return;
   
   signalsStart += 11;  // Move past "signals":[
   
   // Process each signal in the array
   int braceCount = 0;
   int signalStart = -1;
   
   for(int i = signalsStart; i < StringLen(json); i++) {
      ushort ch = StringGetCharacter(json, i);
      
      if(ch == '{') {
         if(braceCount == 0) signalStart = i;
         braceCount++;
      }
      else if(ch == '}') {
         braceCount--;
         if(braceCount == 0 && signalStart >= 0) {
            string signalJson = StringSubstr(json, signalStart, i - signalStart + 1);
            ProcessSingleSignal(signalJson);
            signalStart = -1;
         }
      }
      else if(ch == ']' && braceCount == 0) {
         break;  // End of signals array
      }
   }
}

//+------------------------------------------------------------------+
//| Process Single Signal                                             |
//+------------------------------------------------------------------+
void ProcessSingleSignal(string json) {
   // Extract signal data
   string action = JsonGetString(json, "action");
   string symbol = JsonGetString(json, "symbol");
   string type = JsonGetString(json, "type");
   double lots = JsonGetDouble(json, "lots");
   double price = JsonGetDouble(json, "price");
   double sl = JsonGetDouble(json, "sl");
   double tp = JsonGetDouble(json, "tp");
   string signalId = JsonGetString(json, "id");
   long masterPositionId = JsonGetInt(json, "positionId");
   
   // Update last signal ID
   if(StringLen(signalId) > 0) {
      g_lastSignalId = signalId;
   }
   
   // Map symbol
   string localSymbol = MapSymbol(symbol);
   if(!SymbolSelect(localSymbol, true)) {
      g_lastError = "Symbol not found: " + localSymbol;
      Print("[Follower] ❌ Symbol not available: ", localSymbol);
      return;
   }
   
   // Process by action type
   if(action == "OPEN") {
      ExecuteOpen(localSymbol, type, lots, sl, tp, masterPositionId);
   }
   else if(action == "CLOSE") {
      ExecuteClose(masterPositionId);
   }
   else if(action == "PARTIAL_CLOSE") {
      ExecutePartialClose(masterPositionId, lots);
   }
   else if(action == "MODIFY") {
      ExecuteModify(masterPositionId, sl, tp);
   }
}

//+------------------------------------------------------------------+
//| Execute Open Trade                                                |
//+------------------------------------------------------------------+
void ExecuteOpen(string symbol, string type, double masterLots, 
                 double sl, double tp, long masterPositionId) {
   
   // Check max open trades
   if(PositionsTotal() >= InpMaxOpenTrades) {
      g_lastError = "Max open trades reached";
      Print("[Follower] ⚠️ Max open trades reached (", InpMaxOpenTrades, ")");
      return;
   }
   
   // Calculate lot size
   double lots = CalculateLotSize(symbol, masterLots);
   if(lots <= 0) {
      g_lastError = "Invalid lot calculation";
      return;
   }
   
   // Get current price
   double ask = SymbolInfoDouble(symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(symbol, SYMBOL_BID);
   double point = SymbolInfoDouble(symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);
   
   // Determine order type
   ENUM_ORDER_TYPE orderType;
   double openPrice;
   
   if(type == "BUY") {
      orderType = ORDER_TYPE_BUY;
      openPrice = ask;
   }
   else if(type == "SELL") {
      orderType = ORDER_TYPE_SELL;
      openPrice = bid;
   }
   else {
      g_lastError = "Unknown order type: " + type;
      return;
   }
   
   // Adjust SL/TP to local prices if needed
   double localSL = 0, localTP = 0;
   
   if(InpCopyStopLoss && sl > 0) {
      localSL = NormalizeDouble(sl, digits);
   }
   if(InpCopyTakeProfit && tp > 0) {
      localTP = NormalizeDouble(tp, digits);
   }
   
   // Execute trade
   string comment = "CT_" + IntegerToString(masterPositionId);
   
   if(trade.PositionOpen(symbol, orderType, lots, openPrice, localSL, localTP, comment)) {
      ulong ticket = trade.ResultOrder();
      
      // Track position mapping
      AddPositionMapping(masterPositionId, ticket, symbol);
      
      g_tradesCopied++;
      Print("[Follower] ✅ Trade copied: ", type, " ", lots, " ", symbol, 
            " SL:", localSL, " TP:", localTP);
   }
   else {
      g_tradesFailed++;
      g_lastError = "Open failed: " + IntegerToString(trade.ResultRetcode());
      Print("[Follower] ❌ Failed to copy trade: ", trade.ResultRetcode(), 
            " - ", trade.ResultComment());
   }
}

//+------------------------------------------------------------------+
//| Execute Close Trade                                               |
//+------------------------------------------------------------------+
void ExecuteClose(long masterPositionId) {
   ulong localTicket = FindLocalTicket(masterPositionId);
   
   if(localTicket == 0) {
      Print("[Follower] ⚠️ Position not found for master ID: ", masterPositionId);
      return;
   }
   
   if(trade.PositionClose(localTicket)) {
      // Update daily PnL
      double profit = PositionGetDouble(POSITION_PROFIT);
      g_dailyPnL += profit;
      
      // Remove from tracking
      RemovePositionMapping(masterPositionId);
      
      g_tradesCopied++;
      Print("[Follower] ✅ Position closed: ", localTicket, " Profit: ", profit);
   }
   else {
      g_tradesFailed++;
      g_lastError = "Close failed: " + IntegerToString(trade.ResultRetcode());
      Print("[Follower] ❌ Failed to close: ", trade.ResultRetcode());
   }
}

//+------------------------------------------------------------------+
//| Execute Partial Close                                             |
//+------------------------------------------------------------------+
void ExecutePartialClose(long masterPositionId, double closeLots) {
   ulong localTicket = FindLocalTicket(masterPositionId);
   
   if(localTicket == 0) {
      Print("[Follower] ⚠️ Position not found for partial close: ", masterPositionId);
      return;
   }
   
   if(!PositionSelectByTicket(localTicket)) return;
   
   double currentLots = PositionGetDouble(POSITION_VOLUME);
   double lotsToClose = MathMin(closeLots * InpLotMultiplier, currentLots);
   
   // Normalize lots
   string symbol = PositionGetString(POSITION_SYMBOL);
   double minLot = SymbolInfoDouble(symbol, SYMBOL_VOLUME_MIN);
   double lotStep = SymbolInfoDouble(symbol, SYMBOL_VOLUME_STEP);
   lotsToClose = MathFloor(lotsToClose / lotStep) * lotStep;
   lotsToClose = MathMax(lotsToClose, minLot);
   
   if(trade.PositionClosePartial(localTicket, lotsToClose)) {
      g_tradesCopied++;
      Print("[Follower] ✅ Partial close: ", lotsToClose, " lots");
   }
   else {
      g_tradesFailed++;
      g_lastError = "Partial close failed";
      Print("[Follower] ❌ Partial close failed: ", trade.ResultRetcode());
   }
}

//+------------------------------------------------------------------+
//| Execute Modify Trade                                              |
//+------------------------------------------------------------------+
void ExecuteModify(long masterPositionId, double sl, double tp) {
   ulong localTicket = FindLocalTicket(masterPositionId);
   
   if(localTicket == 0) return;
   
   if(!PositionSelectByTicket(localTicket)) return;
   
   string symbol = PositionGetString(POSITION_SYMBOL);
   int digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);
   
   double newSL = InpCopyStopLoss && sl > 0 ? NormalizeDouble(sl, digits) : PositionGetDouble(POSITION_SL);
   double newTP = InpCopyTakeProfit && tp > 0 ? NormalizeDouble(tp, digits) : PositionGetDouble(POSITION_TP);
   
   if(trade.PositionModify(localTicket, newSL, newTP)) {
      Print("[Follower] ✅ Position modified: SL=", newSL, " TP=", newTP);
   }
}

//+------------------------------------------------------------------+
//| Calculate Lot Size                                                |
//+------------------------------------------------------------------+
double CalculateLotSize(string symbol, double masterLots) {
   // Apply multiplier
   double lots = masterLots * InpLotMultiplier;
   
   // Get symbol constraints
   double minLot = SymbolInfoDouble(symbol, SYMBOL_VOLUME_MIN);
   double maxLot = SymbolInfoDouble(symbol, SYMBOL_VOLUME_MAX);
   double lotStep = SymbolInfoDouble(symbol, SYMBOL_VOLUME_STEP);
   
   // Apply limits
   lots = MathMin(lots, InpMaxLotSize);
   lots = MathMax(lots, InpMinLotSize);
   lots = MathMin(lots, maxLot);
   lots = MathMax(lots, minLot);
   
   // Normalize to lot step
   lots = MathFloor(lots / lotStep) * lotStep;
   
   return NormalizeDouble(lots, 2);
}

//+------------------------------------------------------------------+
//| Map Symbol Name                                                   |
//+------------------------------------------------------------------+
string MapSymbol(string masterSymbol) {
   string localSymbol = InpSymbolPrefix + masterSymbol + InpSymbolSuffix;
   return localSymbol;
}

//+------------------------------------------------------------------+
//| Position Mapping Functions                                        |
//+------------------------------------------------------------------+
void AddPositionMapping(long masterPosId, ulong localTicket, string symbol) {
   int size = ArraySize(g_positions);
   ArrayResize(g_positions, size + 1);
   
   g_positions[size].masterPositionId = masterPosId;
   g_positions[size].localTicket = localTicket;
   g_positions[size].symbol = symbol;
   g_positions[size].openTime = TimeCurrent();
}

ulong FindLocalTicket(long masterPosId) {
   for(int i = 0; i < ArraySize(g_positions); i++) {
      if(g_positions[i].masterPositionId == masterPosId) {
         return g_positions[i].localTicket;
      }
   }
   return 0;
}

void RemovePositionMapping(long masterPosId) {
   for(int i = 0; i < ArraySize(g_positions); i++) {
      if(g_positions[i].masterPositionId == masterPosId) {
         // Shift array
         for(int j = i; j < ArraySize(g_positions) - 1; j++) {
            g_positions[j] = g_positions[j + 1];
         }
         ArrayResize(g_positions, ArraySize(g_positions) - 1);
         return;
      }
   }
}

//+------------------------------------------------------------------+
//| Check Daily Loss Limit                                            |
//+------------------------------------------------------------------+
bool CheckDailyLossLimit() {
   // Calculate current daily PnL including open positions
   double currentPnL = g_dailyPnL;
   
   for(int i = 0; i < PositionsTotal(); i++) {
      if(PositionSelectByTicket(PositionGetTicket(i))) {
         if(StringFind(PositionGetString(POSITION_COMMENT), "CT_") == 0) {
            currentPnL += PositionGetDouble(POSITION_PROFIT);
         }
      }
   }
   
   // Check absolute loss limit
   if(InpMaxDailyLoss > 0 && currentPnL < -InpMaxDailyLoss) {
      if(!g_isPaused) {
         g_isPaused = true;
         Alert("⚠️ Daily loss limit reached!\n",
               "Loss: $", DoubleToString(MathAbs(currentPnL), 2), "\n",
               "Limit: $", DoubleToString(InpMaxDailyLoss, 2), "\n",
               "Trading paused until tomorrow.");
      }
      return false;
   }
   
   // Check percentage loss limit
   if(InpMaxDailyLossPct > 0) {
      double balance = AccountInfoDouble(ACCOUNT_BALANCE);
      double lossPct = (MathAbs(currentPnL) / balance) * 100;
      
      if(currentPnL < 0 && lossPct >= InpMaxDailyLossPct) {
         if(!g_isPaused) {
            g_isPaused = true;
            Alert("⚠️ Daily loss % limit reached!\n",
                  "Loss: ", DoubleToString(lossPct, 1), "%\n",
                  "Limit: ", DoubleToString(InpMaxDailyLossPct, 1), "%\n",
                  "Trading paused until tomorrow.");
         }
         return false;
      }
   }
   
   return true;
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
   json += "\"role\":\"follower\",";
   json += "\"eaVersion\":\"" + EA_VERSION + "\",";
   json += "\"eaBuild\":" + IntegerToString(EA_BUILD);
   json += "}";
   
   string url = InpServerURL + "/signals/connect";
   HttpResponse response = HttpPost(url, InpApiToken, json);
   
   if(response.success) {
      g_isConnected = true;
      Print("[Follower] ✅ Connected to server");
      return true;
   }
   
   g_isConnected = false;
   g_lastError = "Connection failed: " + response.error;
   Print("[Follower] ❌ Connection failed: ", response.error);
   return false;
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
//| Re-validate License Periodically                                  |
//+------------------------------------------------------------------+
void RevalidateLicense() {
   Print("[Follower] Periodic license re-validation...");
   
   g_license = ValidateLicense(InpServerURL, InpApiToken);
   g_lastLicenseCheck = TimeCurrent();
   
   if(!g_license.isValid && g_license.status != LICENSE_SERVER_ERROR) {
      g_isLicenseValid = false;
      Alert("⚠️ License Issue Detected!\n\n", g_license.message);
      
      if(g_license.status == LICENSE_BANNED || 
         g_license.status == LICENSE_EXPIRED) {
         ExpertRemove();
      }
   } else if(g_license.isValid) {
      g_isLicenseValid = true;
      Print("[Follower] ✅ License re-validated successfully");
   }
}

//+------------------------------------------------------------------+
//| Update Info Panel                                                 |
//+------------------------------------------------------------------+
void UpdatePanel() {
   string status = g_isConnected ? "🟢 Connected" : "🔴 Disconnected";
   string license = g_isLicenseValid ? "✅ Valid" : "❌ Invalid";
   string paused = g_isPaused ? "🔴 PAUSED" : "🟢 Active";
   
   // Calculate floating PnL
   double floatingPnL = 0;
   int copiedPositions = 0;
   
   for(int i = 0; i < PositionsTotal(); i++) {
      if(PositionSelectByTicket(PositionGetTicket(i))) {
         if(StringFind(PositionGetString(POSITION_COMMENT), "CT_") == 0) {
            floatingPnL += PositionGetDouble(POSITION_PROFIT);
            copiedPositions++;
         }
      }
   }
   
   double totalPnL = g_dailyPnL + floatingPnL;
   
   string panel = "";
   panel += "══════════════════════════════\n";
   panel += "  CopyTrade Follower v" + EA_VERSION + "\n";
   panel += "══════════════════════════════\n";
   panel += "License: " + license + "\n";
   panel += "Server: " + status + "\n";
   panel += "Trading: " + paused + "\n";
   panel += "──────────────────────────────\n";
   panel += "Trades Copied: " + IntegerToString(g_tradesCopied) + "\n";
   panel += "Trades Failed: " + IntegerToString(g_tradesFailed) + "\n";
   panel += "Open Positions: " + IntegerToString(copiedPositions) + "/" + 
            IntegerToString(InpMaxOpenTrades) + "\n";
   panel += "──────────────────────────────\n";
   panel += "Daily P/L: " + (totalPnL >= 0 ? "+" : "") + 
            DoubleToString(totalPnL, 2) + "\n";
   panel += "Floating: " + (floatingPnL >= 0 ? "+" : "") + 
            DoubleToString(floatingPnL, 2) + "\n";
   panel += "──────────────────────────────\n";
   panel += "Lot Multiplier: " + DoubleToString(InpLotMultiplier, 2) + "x\n";
   panel += "Max Lot: " + DoubleToString(InpMaxLotSize, 2) + "\n";
   
   if(StringLen(g_lastError) > 0) {
      panel += "──────────────────────────────\n";
      panel += "Error: " + g_lastError + "\n";
   }
   
   panel += "══════════════════════════════\n";
   
   Comment(panel);
}
//+------------------------------------------------------------------+
