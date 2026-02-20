const API = '/api';
import useWalletStore from '../store/stores/walletStore';

class AdvancedReferralService {
  constructor() {
    this.currentSessionId = null;
    this.sessionCheckInterval = null;
    this.activityUpdateInterval = null;
  }

  /**
   * Generate a browser fingerprint for fraud detection
   */
  generateFingerprint() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('Browser fingerprint', 2, 2);
    
    const fingerprint = [
      navigator.userAgent,
      navigator.language,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      canvas.toDataURL(),
      navigator.hardwareConcurrency,
      navigator.deviceMemory,
      navigator.platform,
      navigator.cookieEnabled,
      navigator.onLine,
      screen.colorDepth,
      screen.pixelDepth
    ].join('|');
    
    // Create hash of fingerprint
    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
      const char = fingerprint.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    // Make the hash longer to meet minimum requirements
    const baseHash = Math.abs(hash).toString(36);
    const timestamp = Date.now().toString(36);
    return baseHash + timestamp;
  }

  /**
   * Create or get existing referral session
   */
  async createReferralSession(referralCode) {
    console.log('🔍 [DEBUG] createReferralSession called with code:', referralCode);
    try {
      const fingerprint = this.generateFingerprint();
      const wallet = useWalletStore.getState().wallet;
      
      console.log('🔍 [DEBUG] Making API call to:', `${API}/advanced-referrals/session/create`);
      console.log('🔍 [DEBUG] Request payload:', {
        referralCode,
        visitorFingerprint: fingerprint,
        walletAddress: wallet?.address
      });
      
      const response = await fetch(`${API}/advanced-referrals/session/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referralCode,
          visitorFingerprint: fingerprint,
          walletAddress: wallet?.address
        })
      });

      const result = await response.json();
      
      if (result.success) {
        this.currentSessionId = result.sessionId;
        console.log('🎯 Referral session created/retrieved:', {
          sessionId: result.sessionId,
          isExisting: result.isExisting,
          referrer: result.referrer
        });
        
        // Start activity tracking
        this.startActivityTracking();
        
        return result;
      } else {
        throw new Error(result.message || 'Failed to create referral session');
      }
    } catch (error) {
      console.error('❌ Error creating referral session:', error);
      throw error;
    }
  }

  /**
   * Track wallet connection in referral session
   */
  async trackWalletConnection(walletAddress) {
    if (!this.currentSessionId) {
      console.warn('⚠️ No active referral session');
      return { success: false, reason: 'No active session' };
    }

    try {
      const response = await fetch(`${API}/advanced-referrals/session/connect-wallet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: this.currentSessionId,
          walletAddress: walletAddress
        })
      });

      let result;
      try {
        const responseText = await response.text();
        console.log('🔍 [DEBUG] Raw response text:', responseText);
        console.log('🔍 [DEBUG] Response status:', response.status);
        console.log('🔍 [DEBUG] Response headers:', Object.fromEntries(response.headers.entries()));
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ Failed to parse referral response:', parseError);
        console.error('❌ Response status:', response.status);
        console.error('❌ Response headers:', Object.fromEntries(response.headers.entries()));
        throw new Error('Invalid response from referral service');
      }
      
      if (result.success) {
        console.log('🔗 Wallet connected to referral session:', {
          sessionId: result.sessionId,
          wallet: walletAddress,
          referralCode: result.referralCode,
          referralEstablished: result.referralEstablished
        });

        // If the session couldn't immediately establish (user record missing username),
        // fall back to hard lock using the referral code from session details.
        if (!result.referralEstablished) {
          try {
            const session = await this.getSessionDetails();
            if (session?.referrerUsername) {
              await fetch(`${API}/referral/lock`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ wallet: walletAddress, referralCode: session.referrerUsername })
              });
            }
          } catch (e) {
            console.warn('⚠️ Fallback referrer lock failed:', e);
          }
        }
        
        return result;
      } else {
        console.warn('⚠️ Wallet connection failed:', result);
        return result;
      }
    } catch (error) {
      console.error('❌ Error tracking wallet connection:', error);
      throw error;
    }
  }

  /**
   * Track trade activity in referral session
   */
  async trackTrade(volume) {
    if (!this.currentSessionId) {
      console.warn('⚠️ No active referral session');
      return { success: false, reason: 'No active session' };
    }

    try {
      const response = await fetch(`${API}/advanced-referrals/session/track-trade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: this.currentSessionId,
          volume
        })
      });

      let result;
      try {
        const responseText = await response.text();
        console.log('🔍 [DEBUG] Raw trade tracking response text:', responseText);
        console.log('🔍 [DEBUG] Trade tracking response status:', response.status);
        console.log('🔍 [DEBUG] Trade tracking response headers:', Object.fromEntries(response.headers.entries()));
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ Failed to parse trade tracking response:', parseError);
        console.error('❌ Response status:', response.status);
        throw new Error('Invalid response from trade tracking service');
      }
      
      if (result.success) {
        console.log('💰 Trade tracked in referral session:', {
          sessionId: this.currentSessionId,
          volume,
          tradesCompleted: result.tradesCompleted,
          totalVolume: result.totalVolume,
          referralEstablished: result.referralEstablished
        });
        
        return result;
      } else {
        throw new Error(result.message || 'Failed to track trade');
      }
    } catch (error) {
      console.error('❌ Error tracking trade:', error);
      throw error;
    }
  }

  /**
   * Update session activity (called on page views)
   */
  async updateActivity() {
    if (!this.currentSessionId) {
      return;
    }

    try {
      await fetch(`${API}/advanced-referrals/session/update-activity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: this.currentSessionId
        })
      });
    } catch (error) {
      console.warn('⚠️ Failed to update session activity:', error);
    }
  }

  /**
   * Get session details
   */
  async getSessionDetails() {
    if (!this.currentSessionId) {
      return null;
    }

    try {
      const response = await fetch(`${API}/advanced-referrals/session/${this.currentSessionId}`);
      const result = await response.json();
      
      if (result.success) {
        return result.session;
      } else {
        return null;
      }
    } catch (error) {
      console.error('❌ Error getting session details:', error);
      return null;
    }
  }

  /**
   * Get referral analytics for a user
   */
  async getReferralAnalytics(username, days = 30) {
    try {
      const response = await fetch(`${API}/referral/analytics/${username}?days=${days}`);
      const result = await response.json();
      
      if (result.success) {
        return result;
      } else {
        throw new Error(result.message || 'Failed to get analytics');
      }
    } catch (error) {
      console.error('❌ Error getting referral analytics:', error);
      throw error;
    }
  }

  /**
   * Start activity tracking
   */
  startActivityTracking() {
    // Update activity every 30 seconds
    this.activityUpdateInterval = setInterval(() => {
      this.updateActivity();
    }, 30000);

    // Update activity on page visibility change
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.updateActivity();
      }
    });

    // Update activity on user interaction
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(event => {
      document.addEventListener(event, () => {
        this.updateActivity();
      }, { passive: true });
    });
  }

  /**
   * Stop activity tracking
   */
  stopActivityTracking() {
    if (this.activityUpdateInterval) {
      clearInterval(this.activityUpdateInterval);
      this.activityUpdateInterval = null;
    }
  }

  /**
   * Get current session ID
   */
  getCurrentSessionId() {
    return this.currentSessionId;
  }

  /**
   * Check if there's an active session
   */
  hasActiveSession() {
    return !!this.currentSessionId;
  }

  /**
   * Clear current session
   */
  clearSession() {
    this.currentSessionId = null;
    this.stopActivityTracking();
  }
}

// Create singleton instance
const advancedReferralService = new AdvancedReferralService();

export default advancedReferralService; 