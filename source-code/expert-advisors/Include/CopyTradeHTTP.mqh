//+------------------------------------------------------------------+
//|                                              CopyTradeHTTP.mqh   |
//|                                    Copy Trading Platform         |
//|                                  CONFIDENTIAL - DO NOT DISTRIBUTE|
//+------------------------------------------------------------------+
#property copyright "Copy Trading Platform"
#property link      "https://copytrading.app"
#property version   "1.0.3"
#property strict

//+------------------------------------------------------------------+
//| License & Security Configuration                                  |
//+------------------------------------------------------------------+
#define EA_VERSION          "1.0.3"
#define EA_BUILD            103
#define LICENSE_EXPIRY      D'2026.12.31 23:59:59'
#define MIN_SERVER_VERSION  "1.0.0"

//+------------------------------------------------------------------+
//| License Status Codes                                              |
//+------------------------------------------------------------------+
enum ENUM_LICENSE_STATUS {
   LICENSE_VALID = 0,
   LICENSE_EXPIRED = 1,
   LICENSE_INVALID_TOKEN = 2,
   LICENSE_ACCOUNT_MISMATCH = 3,
   LICENSE_BANNED = 4,
   LICENSE_SERVER_ERROR = 5,
   LICENSE_VERSION_OUTDATED = 6
};

//+------------------------------------------------------------------+
//| License Information Structure                                     |
//+------------------------------------------------------------------+
struct LicenseInfo {
   ENUM_LICENSE_STATUS status;
   string              message;
   datetime            expiryDate;
   bool                isValid;
   string              accountNumber;
   string              allowedBroker;
   int                 maxAccounts;
};

//+------------------------------------------------------------------+
//| HTTP Response Structure                                           |
//+------------------------------------------------------------------+
struct HttpResponse {
   int    statusCode;
   string body;
   bool   success;
   string error;
};

//+------------------------------------------------------------------+
//| Check Local License Expiry (Hardcoded Failsafe)                  |
//+------------------------------------------------------------------+
bool CheckLocalLicenseExpiry() {
   if(TimeCurrent() > LICENSE_EXPIRY) {
      Alert("⚠️ EA License Expired!\n",
            "Your license expired on: ", TimeToString(LICENSE_EXPIRY, TIME_DATE), "\n",
            "Please renew your subscription at https://copytrading.app");
      return false;
   }
   return true;
}

//+------------------------------------------------------------------+
//| Get Hardware Fingerprint for Binding                              |
//+------------------------------------------------------------------+
string GetHardwareFingerprint() {
   string fingerprint = "";
   
   // Combine multiple identifiers
   fingerprint += IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN));
   fingerprint += "_";
   fingerprint += AccountInfoString(ACCOUNT_SERVER);
   fingerprint += "_";
   fingerprint += AccountInfoString(ACCOUNT_COMPANY);
   fingerprint += "_";
   fingerprint += TerminalInfoString(TERMINAL_NAME);
   
   // Create simple hash
   int hash = 0;
   for(int i = 0; i < StringLen(fingerprint); i++) {
      hash = ((hash << 5) - hash) + StringGetCharacter(fingerprint, i);
   }
   
   return IntegerToString(MathAbs(hash));
}

//+------------------------------------------------------------------+
//| Build Authentication Headers                                      |
//+------------------------------------------------------------------+
string BuildAuthHeaders(string apiToken) {
   string headers = "";
   headers += "Content-Type: application/json\r\n";
   headers += "Authorization: Bearer " + apiToken + "\r\n";
   headers += "X-EA-Version: " + EA_VERSION + "\r\n";
   headers += "X-EA-Build: " + IntegerToString(EA_BUILD) + "\r\n";
   headers += "X-Account-Login: " + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + "\r\n";
   headers += "X-Account-Server: " + AccountInfoString(ACCOUNT_SERVER) + "\r\n";
   headers += "X-Account-Broker: " + AccountInfoString(ACCOUNT_COMPANY) + "\r\n";
   headers += "X-Hardware-Fingerprint: " + GetHardwareFingerprint() + "\r\n";
   headers += "X-Terminal-Name: " + TerminalInfoString(TERMINAL_NAME) + "\r\n";
   headers += "X-Platform: MT5\r\n";
   
   return headers;
}

//+------------------------------------------------------------------+
//| HTTP GET Request                                                  |
//+------------------------------------------------------------------+
HttpResponse HttpGet(string url, string apiToken, int timeout = 5000) {
   HttpResponse response;
   response.success = false;
   response.statusCode = 0;
   response.body = "";
   response.error = "";
   
   // Check local license first
   if(!CheckLocalLicenseExpiry()) {
      response.error = "License expired locally";
      response.statusCode = 403;
      return response;
   }
   
   char postData[];
   char result[];
   string resultHeaders;
   
   string headers = BuildAuthHeaders(apiToken);
   
   ResetLastError();
   
   int res = WebRequest(
      "GET",
      url,
      headers,
      timeout,
      postData,
      result,
      resultHeaders
   );
   
   if(res == -1) {
      int error = GetLastError();
      response.error = "WebRequest failed. Error: " + IntegerToString(error);
      
      if(error == 4014) {
         response.error += "\n\nPlease add this URL to allowed list:\n" +
                          "Tools → Options → Expert Advisors → Allow WebRequest\n" +
                          "Add URL: " + url;
      }
      
      Print("[HTTP] GET Error: ", response.error);
      return response;
   }
   
   response.statusCode = res;
   response.body = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   response.success = (res >= 200 && res < 300);
   
   // Check for license-related responses
   if(res == 401) {
      response.error = "Invalid or expired API token";
   } else if(res == 403) {
      response.error = "Access forbidden - check license status";
   } else if(res == 426) {
      response.error = "EA version outdated - please update";
   }
   
   return response;
}

//+------------------------------------------------------------------+
//| HTTP POST Request                                                 |
//+------------------------------------------------------------------+
HttpResponse HttpPost(string url, string apiToken, string jsonBody, int timeout = 5000) {
   HttpResponse response;
   response.success = false;
   response.statusCode = 0;
   response.body = "";
   response.error = "";
   
   // Check local license first
   if(!CheckLocalLicenseExpiry()) {
      response.error = "License expired locally";
      response.statusCode = 403;
      return response;
   }
   
   char postData[];
   char result[];
   string resultHeaders;
   
   StringToCharArray(jsonBody, postData, 0, WHOLE_ARRAY, CP_UTF8);
   ArrayResize(postData, ArraySize(postData) - 1);
   
   string headers = BuildAuthHeaders(apiToken);
   
   ResetLastError();
   
   int res = WebRequest(
      "POST",
      url,
      headers,
      timeout,
      postData,
      result,
      resultHeaders
   );
   
   if(res == -1) {
      int error = GetLastError();
      response.error = "WebRequest failed. Error: " + IntegerToString(error);
      
      if(error == 4014) {
         response.error += "\n\nPlease add this URL to allowed list:\n" +
                          "Tools → Options → Expert Advisors → Allow WebRequest\n" +
                          "Add URL: " + url;
      }
      
      Print("[HTTP] POST Error: ", response.error);
      return response;
   }
   
   response.statusCode = res;
   response.body = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   response.success = (res >= 200 && res < 300);
   
   // Check for license-related responses  
   if(res == 401) {
      response.error = "Invalid or expired API token";
   } else if(res == 403) {
      response.error = "Access forbidden - check license status";
   } else if(res == 426) {
      response.error = "EA version outdated - please update";
   }
   
   return response;
}

//+------------------------------------------------------------------+
//| Validate License with Server                                      |
//+------------------------------------------------------------------+
LicenseInfo ValidateLicense(string serverUrl, string apiToken) {
   LicenseInfo license;
   license.status = LICENSE_SERVER_ERROR;
   license.message = "Unknown error";
   license.isValid = false;
   license.expiryDate = 0;
   license.accountNumber = "";
   license.allowedBroker = "";
   license.maxAccounts = 0;
   
   // First check local expiry
   if(!CheckLocalLicenseExpiry()) {
      license.status = LICENSE_EXPIRED;
      license.message = "Local license expired";
      return license;
   }
   
   // Build validation payload
   string json = "{";
   json += "\"accountNumber\":\"" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + "\",";
   json += "\"broker\":\"" + AccountInfoString(ACCOUNT_COMPANY) + "\",";
   json += "\"server\":\"" + AccountInfoString(ACCOUNT_SERVER) + "\",";
   json += "\"eaVersion\":\"" + EA_VERSION + "\",";
   json += "\"eaBuild\":" + IntegerToString(EA_BUILD) + ",";
   json += "\"fingerprint\":\"" + GetHardwareFingerprint() + "\",";
   json += "\"platform\":\"MT5\",";
   json += "\"terminal\":\"" + TerminalInfoString(TERMINAL_NAME) + "\"";
   json += "}";
   
   string url = serverUrl + "/signals/validate-license";
   HttpResponse response = HttpPost(url, apiToken, json, 10000);
   
   if(!response.success) {
      if(response.statusCode == 401) {
         license.status = LICENSE_INVALID_TOKEN;
         license.message = "Invalid API token";
      } else if(response.statusCode == 403) {
         license.status = LICENSE_ACCOUNT_MISMATCH;
         license.message = "Account not authorized for this token";
      } else if(response.statusCode == 426) {
         license.status = LICENSE_VERSION_OUTDATED;
         license.message = "EA version outdated. Please update.";
      } else {
         license.status = LICENSE_SERVER_ERROR;
         license.message = "Server error: " + response.error;
      }
      return license;
   }
   
   // Parse response - simplified parsing
   if(StringFind(response.body, "\"valid\":true") >= 0 || 
      StringFind(response.body, "\"success\":true") >= 0) {
      license.status = LICENSE_VALID;
      license.message = "License valid";
      license.isValid = true;
      license.accountNumber = IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN));
      
      // Extract expiry if present
      int expiryPos = StringFind(response.body, "\"expiryDate\":\"");
      if(expiryPos >= 0) {
         int startPos = expiryPos + 14;
         int endPos = StringFind(response.body, "\"", startPos);
         if(endPos > startPos) {
            string expiryStr = StringSubstr(response.body, startPos, endPos - startPos);
            license.expiryDate = StringToTime(expiryStr);
         }
      }
   } else if(StringFind(response.body, "\"banned\":true") >= 0) {
      license.status = LICENSE_BANNED;
      license.message = "Account has been banned";
   } else if(StringFind(response.body, "\"expired\":true") >= 0) {
      license.status = LICENSE_EXPIRED;
      license.message = "License has expired";
   } else {
      license.status = LICENSE_INVALID_TOKEN;
      license.message = "License validation failed";
   }
   
   return license;
}

//+------------------------------------------------------------------+
//| Display License Status on Chart                                   |
//+------------------------------------------------------------------+
void DisplayLicenseStatus(LicenseInfo &license, string eaName) {
   string statusText = "";
   color statusColor = clrWhite;
   
   switch(license.status) {
      case LICENSE_VALID:
         statusText = "✅ Licensed";
         statusColor = clrLime;
         break;
      case LICENSE_EXPIRED:
         statusText = "❌ License Expired";
         statusColor = clrRed;
         break;
      case LICENSE_INVALID_TOKEN:
         statusText = "❌ Invalid Token";
         statusColor = clrRed;
         break;
      case LICENSE_ACCOUNT_MISMATCH:
         statusText = "❌ Account Mismatch";
         statusColor = clrOrange;
         break;
      case LICENSE_BANNED:
         statusText = "🚫 Account Banned";
         statusColor = clrRed;
         break;
      case LICENSE_VERSION_OUTDATED:
         statusText = "⚠️ Update Required";
         statusColor = clrYellow;
         break;
      default:
         statusText = "⚠️ Connection Error";
         statusColor = clrYellow;
   }
   
   Comment(eaName, " v", EA_VERSION, " (Build ", EA_BUILD, ")\n",
           "Status: ", statusText, "\n",
           "Account: ", AccountInfoInteger(ACCOUNT_LOGIN), "\n",
           "Server: ", AccountInfoString(ACCOUNT_SERVER), "\n",
           license.isValid ? "Expiry: " + TimeToString(license.expiryDate, TIME_DATE) : license.message);
}

//+------------------------------------------------------------------+
//| JSON Helper - Extract String Value                                |
//+------------------------------------------------------------------+
string JsonGetString(string json, string key) {
   string searchKey = "\"" + key + "\":\"";
   int startPos = StringFind(json, searchKey);
   
   if(startPos < 0) return "";
   
   startPos += StringLen(searchKey);
   int endPos = StringFind(json, "\"", startPos);
   
   if(endPos < 0) return "";
   
   return StringSubstr(json, startPos, endPos - startPos);
}

//+------------------------------------------------------------------+
//| JSON Helper - Extract Integer Value                               |
//+------------------------------------------------------------------+
int JsonGetInt(string json, string key) {
   string searchKey = "\"" + key + "\":";
   int startPos = StringFind(json, searchKey);
   
   if(startPos < 0) return 0;
   
   startPos += StringLen(searchKey);
   
   // Skip whitespace
   while(startPos < StringLen(json) && StringGetCharacter(json, startPos) == ' ')
      startPos++;
   
   string numStr = "";
   while(startPos < StringLen(json)) {
      ushort ch = StringGetCharacter(json, startPos);
      if(ch >= '0' && ch <= '9' || ch == '-')
         numStr += CharToString((uchar)ch);
      else
         break;
      startPos++;
   }
   
   return (int)StringToInteger(numStr);
}

//+------------------------------------------------------------------+
//| JSON Helper - Extract Double Value                                |
//+------------------------------------------------------------------+
double JsonGetDouble(string json, string key) {
   string searchKey = "\"" + key + "\":";
   int startPos = StringFind(json, searchKey);
   
   if(startPos < 0) return 0.0;
   
   startPos += StringLen(searchKey);
   
   // Skip whitespace
   while(startPos < StringLen(json) && StringGetCharacter(json, startPos) == ' ')
      startPos++;
   
   string numStr = "";
   while(startPos < StringLen(json)) {
      ushort ch = StringGetCharacter(json, startPos);
      if(ch >= '0' && ch <= '9' || ch == '-' || ch == '.')
         numStr += CharToString((uchar)ch);
      else
         break;
      startPos++;
   }
   
   return StringToDouble(numStr);
}

//+------------------------------------------------------------------+
//| JSON Helper - Check Boolean Value                                 |
//+------------------------------------------------------------------+
bool JsonGetBool(string json, string key) {
   string searchKey = "\"" + key + "\":";
   int startPos = StringFind(json, searchKey);
   
   if(startPos < 0) return false;
   
   startPos += StringLen(searchKey);
   
   // Skip whitespace
   while(startPos < StringLen(json) && StringGetCharacter(json, startPos) == ' ')
      startPos++;
   
   return StringFind(json, "true", startPos) == startPos;
}
