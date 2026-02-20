/**
 * Price Alert System
 * Real-time price monitoring with WebSocket notifications
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRealTimePriceFeed } from './useRealTimePriceFeed';

export function usePriceAlerts(tokenAddress) {
  const [alerts, setAlerts] = useState([]);
  const [triggeredAlerts, setTriggeredAlerts] = useState([]);
  const { priceFeed, currentPrice } = useRealTimePriceFeed(tokenAddress);

  const alertIdRef = useRef(1);

  // Create a new price alert
  const createAlert = useCallback((alertData) => {
    const { targetPrice, condition, message, isActive = true } = alertData;

    const newAlert = {
      id: alertIdRef.current++,
      tokenAddress,
      targetPrice: Number(targetPrice),
      condition, // 'above', 'below', 'crosses-above', 'crosses-below'
      message: message || `Price ${condition} ${targetPrice}`,
      isActive,
      createdAt: Date.now(),
      triggeredAt: null,
      lastCheckedPrice: currentPrice
    };

    setAlerts(prev => [...prev, newAlert]);
    return newAlert.id;
  }, [tokenAddress, currentPrice]);

  // Update an existing alert
  const updateAlert = useCallback((alertId, updates) => {
    setAlerts(prev => prev.map(alert =>
      alert.id === alertId ? { ...alert, ...updates } : alert
    ));
  }, []);

  // Delete an alert
  const deleteAlert = useCallback((alertId) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
    setTriggeredAlerts(prev => prev.filter(alert => alert.id !== alertId));
  }, []);

  // Clear triggered alerts
  const clearTriggeredAlert = useCallback((alertId) => {
    setTriggeredAlerts(prev => prev.filter(alert => alert.id !== alertId));
  }, []);

  // Check if alert conditions are met
  const checkAlertCondition = useCallback((alert, currentPrice, previousPrice) => {
    const { targetPrice, condition, lastCheckedPrice } = alert;

    switch (condition) {
      case 'above':
        return currentPrice >= targetPrice && lastCheckedPrice < targetPrice;

      case 'below':
        return currentPrice <= targetPrice && lastCheckedPrice > targetPrice;

      case 'crosses-above':
        return previousPrice <= targetPrice && currentPrice > targetPrice;

      case 'crosses-below':
        return previousPrice >= targetPrice && currentPrice < targetPrice;

      default:
        return false;
    }
  }, []);

  // Monitor alerts and trigger notifications
  useEffect(() => {
    if (!currentPrice || alerts.length === 0) return;

    const previousPrice = alerts[0]?.lastCheckedPrice || currentPrice;

    alerts.forEach(alert => {
      if (!alert.isActive) return;

      // Check if alert condition is met
      if (checkAlertCondition(alert, currentPrice, previousPrice)) {
        // Trigger alert
        const triggeredAlert = {
          ...alert,
          triggeredAt: Date.now(),
          triggeredPrice: currentPrice
        };

        // Add to triggered alerts
        setTriggeredAlerts(prev => {
          // Avoid duplicates
          if (prev.some(a => a.id === alert.id)) return prev;
          return [...prev, triggeredAlert];
        });

        // Browser notification (if permission granted)
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`Price Alert: ${alert.message}`, {
            body: `Current price: ${currentPrice.toFixed(6)} SOL`,
            icon: '/favicon.ico',
            tag: `price-alert-${alert.id}`
          });
        }

        // Console log for debugging
        console.log('🚨 Price Alert Triggered:', {
          message: alert.message,
          targetPrice: alert.targetPrice,
          currentPrice,
          condition: alert.condition
        });

        // Deactivate one-time alerts
        if (alert.condition.includes('crosses')) {
          updateAlert(alert.id, { isActive: false });
        }
      }

      // Update last checked price
      updateAlert(alert.id, { lastCheckedPrice: currentPrice });
    });
  }, [currentPrice, alerts, checkAlertCondition, updateAlert]);

  // Request notification permission
  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  }, []);

  // Get alerts by status
  const getActiveAlerts = useCallback(() => alerts.filter(a => a.isActive), [alerts]);
  const getInactiveAlerts = useCallback(() => alerts.filter(a => !a.isActive), [alerts]);
  const getTriggeredAlerts = useCallback(() => triggeredAlerts, [triggeredAlerts]);

  return {
    // Alert management
    alerts,
    createAlert,
    updateAlert,
    deleteAlert,

    // Triggered alerts
    triggeredAlerts,
    clearTriggeredAlert,

    // Utilities
    getActiveAlerts,
    getInactiveAlerts,
    getTriggeredAlerts,
    requestNotificationPermission,

    // Current state
    currentPrice,
    isNotificationSupported: 'Notification' in window,
    notificationPermission: 'Notification' in window ? Notification.permission : 'unsupported'
  };
}
