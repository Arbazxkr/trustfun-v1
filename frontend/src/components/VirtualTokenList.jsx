'use client';
/**
 * Virtual Token List - PumpFun Style
 * Efficiently renders large token lists using virtual scrolling
 */

import React, { useMemo, memo } from 'react';
import { List } from 'react-window';

export default function VirtualTokenList({
  tokens,
  height = 600,
  itemHeight = 80,
  isUpdating = false,
  showPrice = true,
  advanced = {},
  displaySettings = {},
  TokenRowComponent = null
}) {
  // Memoize the token list to prevent unnecessary re-renders
  // Ensure tokens is always an array to prevent null/undefined errors
  const memoizedTokens = useMemo(() => {
    if (!tokens || !Array.isArray(tokens)) {
      return [];
    }
    return tokens;
  }, [tokens]);

  // Ensure advanced and displaySettings are always objects
  const safeAdvanced = useMemo(() => advanced || {}, [advanced]);
  const safeDisplaySettings = useMemo(() => displaySettings || {}, [displaySettings]);

  // Token item renderer - memoized for performance
  const TokenItem = memo(({ index, style }) => {
    // Safety check: ensure index is within bounds
    if (!memoizedTokens || index >= memoizedTokens.length || index < 0) {
      return (
        <div style={style || {}} className="flex items-center justify-center">
          <div className="text-gray-400">Loading...</div>
        </div>
      );
    }

    const token = memoizedTokens[index];

    if (!token) {
      return (
        <div style={style || {}} className="flex items-center justify-center">
          <div className="text-gray-400">Loading...</div>
        </div>
      );
    }

    return (
      <div style={style || {}} className="px-2 py-1">
        {TokenRowComponent ? (
          <TokenRowComponent
            token={token}
            advanced={safeAdvanced}
            displaySettings={safeDisplaySettings}
          />
        ) : (
          <div className="text-gray-400">No TokenRow component provided</div>
        )}
      </div>
    );
  });

  if (!memoizedTokens || memoizedTokens.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">No tokens found</div>
      </div>
    );
  }

  // Safety check: ensure we have a valid List component
  if (!List) {
    console.error('List component is not available from react-window');
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-400">Virtual scrolling unavailable</div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <List
        defaultHeight={height || 600}
        rowCount={memoizedTokens.length || 0}
        rowHeight={itemHeight || 80}
        overscanCount={3}
        rowProps={{
          advanced: safeAdvanced,
          displaySettings: safeDisplaySettings
        }}
        rowComponent={TokenItem}
        style={{}}
      />
    </div>
  );
}
