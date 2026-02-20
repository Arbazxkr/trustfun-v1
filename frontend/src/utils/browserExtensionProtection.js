/**
 * Browser Extension Protection System - DISABLED
 * 
 * This protection has been completely disabled to prevent errors and allow all extensions.
 */

class BrowserExtensionProtection {
  constructor() {
    this.isInitialized = false;
    this.protectionLevel = 'disabled';
    this.detectedExtensions = new Set();
    this.suspiciousActivity = [];
    this.blockedAttempts = 0;
    this.lastScan = null;
    
    // All protection disabled
    this.config = {
      scanInterval: 0,
      maxSuspiciousActivity: 0,
      autoLockThreshold: 0,
      enableRealTimeProtection: false,
      enableExtensionDetection: false,
      enableDataObfuscation: false,
      enableKeystrokeProtection: false,
      enableScreenProtection: false
    };
  }

  /**
   * Initialize browser extension protection - DISABLED
   */
  async initialize() {
    console.log('🛡️ Browser Extension Protection completely disabled');
    this.isInitialized = true;
    return true;
  }

  /**
   * All protection methods are no-ops
   */
  detectBrowserExtensions() {}
  isSuspiciousExtension() { return false; }
  checkGlobalObjectModifications() {}
  checkExtensionAPIs() {}
  monitorDOMModifications() {}
  checkSuspiciousElement() {}
  obfuscateSensitiveData() {}
  filterSensitiveData(data) { return data; }
  filterSensitiveString(str) { return str; }
  filterSensitiveObject(obj) { return obj; }
  protectKeystrokes() {}
  isSuspiciousKeystrokeListener() { return false; }
  protectScreenCapture() {}
  protectStorage() {}
  isSensitiveKey() { return false; }
  protectDOM() {}
  isSuspiciousSelector() { return false; }
  protectNetworkRequests() {}
  isSuspiciousRequest() { return false; }
  isSuspiciousXHR() { return false; }
  recordSuspiciousActivity() {}
  triggerAutoLock() {}
  clearSensitiveData() {}
  showSecurityAlert() {}
  sendSecurityAlert() {}
  startMonitoring() {}
  performSecurityScan() {}
  scanForSuspiciousElements() {}
  scanForNewScripts() {}
  validateStorageIntegrity() {}
  allowLegitimateExtensions() { return true; }
  disable() {}
  updateConfig() {}

  /**
   * Get protection status - always disabled
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      protectionLevel: 'disabled',
      detectedExtensions: [],
      suspiciousActivity: 0,
      blockedAttempts: 0,
      lastScan: null,
      config: this.config
    };
  }
}

// Create singleton instance
const browserExtensionProtection = new BrowserExtensionProtection();

export default browserExtensionProtection; 