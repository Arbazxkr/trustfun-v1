// streaming.js - Real-time data streaming for TradingView chart

import { Curve, LaunchpadPool } from '@raydium-io/raydium-sdk-v2';
import { createPublicKey as ToPublicKey } from '../utils/publicKey';

const channelToSubscription = new Map();
let lastSocketSubscribe = undefined;

function logMessage(...args) {
  // Suppress all streaming logs - only show errors
  return;
}

export function closeSocket(connection) {
  if (lastSocketSubscribe) {
    logMessage('[closeSocket]: unsubscribe pool streaming, pool:', lastSocketSubscribe.poolId);
    connection.removeAccountChangeListener(lastSocketSubscribe.subscribeId);
  }
  lastSocketSubscribe = undefined;
}

// Arrow listener (no-op for now - arrows not implemented)
let arrowListener = undefined;

export const setArrowListener = (func) => {
  arrowListener = func;
};

const poolListener = new Map();

export const addPoolListener = (poolId, func) => {
  const current = poolListener.get(poolId) || [];
  poolListener.set(poolId, [...current, func]);
};

export const removePoolListener = (poolId, func) => {
  const current = poolListener.get(poolId) || [];
  poolListener.set(
    poolId,
    current.filter((cbk) => cbk !== func)
  );
};

export async function startSocket({ connection, poolId, curveType, mintBDecimals }) {
  // Close existing subscription if different pool
  if (lastSocketSubscribe && lastSocketSubscribe.poolId !== poolId) {
    logMessage('[startSocket]: Closing previous subscription for:', lastSocketSubscribe.poolId);
    connection.removeAccountChangeListener(lastSocketSubscribe.subscribeId);
  }

  // Skip if already subscribed to the same pool
  if (lastSocketSubscribe && lastSocketSubscribe.poolId === poolId) {
    logMessage('[startSocket]: Already subscribed to pool:', poolId);
    return;
  }

  // Use console.error to ensure this shows up in production logs
  console.error('🚀 [startSocket]: Starting WebSocket subscription. Channel:', poolId, {
    curveType,
    mintBDecimals,
    hasConnection: !!connection,
    connectionType: typeof connection,
    hasOnAccountChange: typeof connection?.onAccountChange
  });

  try {
    const subscribeId = connection.onAccountChange(
      ToPublicKey(poolId),
      (d) => {
        // Use console.error to ensure this shows up in production logs
        console.error('🔔 [WebSocket] Account change detected for pool:', poolId, {
          hasData: !!d?.data,
          dataLength: d?.data?.length,
          timestamp: new Date().toISOString()
        });

        const subscriptionItem = channelToSubscription.get(poolId);
        if (subscriptionItem === undefined) {
          logMessage('⚠️ [WebSocket] No subscription item found for pool:', poolId);
          return;
        }

        try {
          const poolInfo = LaunchpadPool.decode(d.data);
          logMessage('✅ [WebSocket] Pool info decoded successfully:', {
            mintDecimalsA: poolInfo.mintDecimalsA,
            mintDecimalsB: poolInfo.mintDecimalsB
          });

          try {
            const cbkList = poolListener.get(poolId) || [];
            cbkList.forEach((func) => func(poolInfo));
          } catch (err) {
            logMessage('⚠️ [WebSocket] Error in pool listener callback:', err);
          }

          const tradePrice = Curve.getPrice({
            poolInfo,
            curveType: subscriptionItem.curveType,
            decimalA: poolInfo.mintDecimalsA,
            decimalB: poolInfo.mintDecimalsB
          }).toNumber();

          logMessage('💰 [WebSocket] Calculated trade price:', tradePrice);

          const tradeTime = Date.now();
          const lastDailyBar = { ...subscriptionItem.lastDailyBar };

          // Resolution to seconds mapping (Raydium pattern)
          const ResolutionToSeconds = {
            '1': 60,
            '5': 5 * 60,
            '15': 15 * 60,
            '60': 60 * 60,
            '240': 60 * 60 * 4,
            '1D': 60 * 60 * 24
          };

          const unit = 1000 * (ResolutionToSeconds[subscriptionItem.resolution] || 60);
          const newBarTime = Math.floor(tradeTime / unit) * unit;

          // Initial pool price for first bar (matches bonding curve start price)
          const initPoolPriceDecimal = 0.00000002799381608423;

          let bar;

          if (newBarTime > lastDailyBar.time || !lastDailyBar.time) {
            // NEW BAR: Use initPoolPriceDecimal for very first bar (Raydium pattern)
            bar = {
              time: newBarTime,
              open: !lastDailyBar.time ? initPoolPriceDecimal : lastDailyBar.close,
              high: !lastDailyBar.time ? tradePrice : Math.max(tradePrice, lastDailyBar.close),
              low: !lastDailyBar.time ? Math.min(initPoolPriceDecimal, tradePrice) : Math.min(tradePrice, lastDailyBar.close),
              close: tradePrice
            };
            logMessage('📊 [socket] Generate new bar', { lastDailyBar, bar });
          } else {
            // UPDATE EXISTING BAR: Expand high/low range, update close (Raydium pattern)
            bar = {
              ...lastDailyBar,
              high: Math.max(lastDailyBar.high, tradePrice),
              low: Math.min(lastDailyBar.low, tradePrice),
              close: tradePrice
            };
            logMessage('📊 [socket] Update the latest bar by price', tradePrice, { lastDailyBar, bar });
          }

          subscriptionItem.lastDailyBar = { ...bar };
          channelToSubscription.set(poolId, subscriptionItem);

          // Send data to every subscriber of that symbol
          logMessage(`📡 [WebSocket] Broadcasting to ${subscriptionItem.handlers.length} handlers`);
          subscriptionItem.handlers.forEach((handler) => handler.callback(bar));
        } catch (error) {
          console.error('❌ [WebSocket] Error processing account change:', error);
        }
      },
      { commitment: 'confirmed' }
    );

    lastSocketSubscribe = {
      poolId,
      subscribeId
    };

    console.error('✅ [startSocket]: WebSocket subscription created with ID:', subscribeId);
  } catch (error) {
    console.error('❌ [startSocket]: Failed to create WebSocket subscription:', error);
    throw error;
  }
}

function unsubscribeFromStream(subscriberUID) {
  const subscriptionIndex = Array.from(channelToSubscription.entries())
    .find(([poolId, subscriptionItem]) =>
      subscriptionItem.handlers.some((handler) => handler.id === subscriberUID)
    );

  if (subscriptionIndex) {
    const [poolId, subscriptionItem] = subscriptionIndex;
    const handlerIndex = subscriptionItem.handlers.findIndex((handler) => handler.id === subscriberUID);

    if (handlerIndex !== -1) {
      subscriptionItem.handlers.splice(handlerIndex, 1);

      if (subscriptionItem.handlers.length === 0) {
        channelToSubscription.delete(poolId);
      }
    }
  }
}

export function subscribeOnStream({
  symbolInfo,
  resolution,
  subscriberUID,
  lastDailyBar,
  curveType,
  mintBDecimals,
  initPrice,
  onRealtimeCallback
}) {
  // CRITICAL: Use poolId (actual pool address) for WebSocket subscription
  // Ensure we strip any suffixes like '_marketcap' or '_usd'
  const rawId = symbolInfo.poolId || symbolInfo.name;
  const poolId = rawId.split('_')[0];

  const handler = {
    id: subscriberUID,
    callback: onRealtimeCallback
  };

  let subscriptionItem = channelToSubscription.get(poolId);
  if (subscriptionItem) {
    // Already subscribed to the channel, use the existing subscription
    subscriptionItem.handlers.push(handler);
    return;
  }

  subscriptionItem = {
    subscriberUID,
    resolution,
    lastDailyBar,
    curveType,
    mintBDecimals,
    handlers: [handler]
  };
  channelToSubscription.set(poolId, subscriptionItem);

  logMessage(
    '[subscribeBars]: Subscribe to streaming. Channel:',
    poolId,
    subscriptionItem.resolution,
    new Date(subscriptionItem.lastDailyBar?.time)
  );
}

export { unsubscribeFromStream };
