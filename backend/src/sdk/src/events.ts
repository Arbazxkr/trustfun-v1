import { createHash } from 'crypto';
import { PublicKey } from '@solana/web3.js';
import BN from 'bn.js';
import {
  CreateEvent,
  TradeEvent,
  MigrateToTrustXEvent,
  SetCreatorEvent,
  SetMetaplexCreatorEvent,
  CompleteEvent,
  TrustFunError
} from './types';

// ============================================================================
// EVENT DISCRIMINATORS (Anchor-generated)
// ============================================================================

function eventDiscriminator(name: string): Buffer {
  const hash = createHash('sha256');
  hash.update(`event:${name}`);
  return hash.digest().subarray(0, 8);
}

const EVENT_DISCRIMINATORS = {
  CreateEvent: eventDiscriminator('CreateEvent'),
  TradeEvent: eventDiscriminator('TradeEvent'),
  SetCreatorEvent: eventDiscriminator('SetCreatorEvent'),
  SetMetaplexCreatorEvent: eventDiscriminator('SetMetaplexCreatorEvent'),
  CompleteEvent: eventDiscriminator('CompleteEvent'),
  MigrateToTrustXEvent: eventDiscriminator('MigrateToTrustXEvent'),
};

// ============================================================================
// EVENT PARSING UTILITIES
// ============================================================================

export class TrustFunEvents {

  /**
   * Parse events from transaction logs
   */
  static parseLogs(logs: string[]): any[] {
    const events: any[] = [];

    for (const log of logs) {
      if (log.includes('Program data: ')) {
        try {
          const event = TrustFunEvents.parseEventLog(log);
          if (event) {
            events.push(event);
          }
        } catch (error) {
          // Skip malformed events
          continue;
        }
      }
    }

    return events;
  }

  /**
   * Parse a single event from a program data log
   */
  static parseEventLog(log: string): any | null {
    // Extract base64 data from log
    const base64Match = log.match(/Program data: ([A-Za-z0-9+/=]+)/);
    if (!base64Match) return null;

    const base64Data = base64Match[1];
    const buffer = Buffer.from(base64Data, 'base64');

    // Check discriminator
    if (buffer.length < 8) return null;

    const discriminator = buffer.subarray(0, 8);

    // Parse based on discriminator
    if (TrustFunEvents.isDiscriminator(discriminator, EVENT_DISCRIMINATORS.CreateEvent)) {
      return {
        eventType: 'CreateEvent',
        ...TrustFunEvents.parseCreateEvent(buffer.subarray(8))
      };
    }

    if (TrustFunEvents.isDiscriminator(discriminator, EVENT_DISCRIMINATORS.TradeEvent)) {
      return {
        eventType: 'TradeEvent',
        ...TrustFunEvents.parseTradeEvent(buffer.subarray(8))
      };
    }

    if (TrustFunEvents.isDiscriminator(discriminator, EVENT_DISCRIMINATORS.SetCreatorEvent)) {
      return {
        eventType: 'SetCreatorEvent',
        ...TrustFunEvents.parseSetCreatorEvent(buffer.subarray(8))
      };
    }

    if (TrustFunEvents.isDiscriminator(discriminator, EVENT_DISCRIMINATORS.SetMetaplexCreatorEvent)) {
      return {
        eventType: 'SetMetaplexCreatorEvent',
        ...TrustFunEvents.parseSetMetaplexCreatorEvent(buffer.subarray(8))
      };
    }

    if (TrustFunEvents.isDiscriminator(discriminator, EVENT_DISCRIMINATORS.CompleteEvent)) {
      return {
        eventType: 'CompleteEvent',
        ...TrustFunEvents.parseCompleteEvent(buffer.subarray(8))
      };
    }

    if (TrustFunEvents.isDiscriminator(discriminator, EVENT_DISCRIMINATORS.MigrateToTrustXEvent)) {
      return {
        eventType: 'MigrateToTrustXEvent',
        ...TrustFunEvents.parseMigrateToTrustXEvent(buffer.subarray(8))
      };
    }

    return null;
  }

  /**
   * Parse CreateEvent
   */
  static parseCreateEvent(data: Buffer): CreateEvent {
    let offset = 0;

    // Read string fields
    const name = TrustFunEvents.readString(data, offset);
    offset += 4 + name.length;

    const symbol = TrustFunEvents.readString(data, offset);
    offset += 4 + symbol.length;

    const uri = TrustFunEvents.readString(data, offset);
    offset += 4 + uri.length;

    // Read pubkey fields
    const mint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const bondingCurve = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const user = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const creator = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    // Read timestamp
    const timestamp = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    // Read u64 fields
    const virtualTokenReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const virtualSolReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const realTokenReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const tokenTotalSupply = new BN(data.subarray(offset, offset + 8), 'le');

    return {
      name,
      symbol,
      uri,
      mint,
      bondingCurve,
      user,
      creator,
      timestamp,
      virtualTokenReserves,
      virtualSolReserves,
      realTokenReserves,
      tokenTotalSupply
    };
  }

  /**
   * Parse TradeEvent
   */
  static parseTradeEvent(data: Buffer): TradeEvent {
    let offset = 0;

    // Read pubkey fields
    const mint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    // Read u64 fields
    const solAmount = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const tokenAmount = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    // Read bool
    const isBuy = data[offset] !== 0;
    offset += 1;

    // Read pubkey fields
    const user = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    // Read timestamp
    const timestamp = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    // Read u64 fields
    const virtualSolReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const virtualTokenReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const realSolReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const realTokenReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const bondingCurve = new PublicKey(data.subarray(offset, offset + 32));

    return {
      mint,
      solAmount,
      tokenAmount,
      isBuy,
      user,
      timestamp,
      virtualSolReserves,
      virtualTokenReserves,
      realSolReserves,
      realTokenReserves,
      bondingCurve
    };
  }

  /**
   * Parse SetCreatorEvent
   */
  static parseSetCreatorEvent(data: Buffer): SetCreatorEvent {
    let offset = 0;

    const timestamp = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const mint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const bondingCurve = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const creator = new PublicKey(data.subarray(offset, offset + 32));

    return {
      timestamp,
      mint,
      bondingCurve,
      creator
    };
  }

  /**
   * Parse SetMetaplexCreatorEvent
   */
  static parseSetMetaplexCreatorEvent(data: Buffer): SetMetaplexCreatorEvent {
    let offset = 0;

    const timestamp = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const mint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const bondingCurve = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const metadata = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const creator = new PublicKey(data.subarray(offset, offset + 32));

    return {
      timestamp,
      mint,
      bondingCurve,
      metadata,
      creator
    };
  }

  /**
   * Parse CompleteEvent
   */
  static parseCompleteEvent(data: Buffer): CompleteEvent {
    let offset = 0;

    const mint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const bondingCurve = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const timestamp = new BN(data.subarray(offset, offset + 8), 'le');

    return {
      mint,
      bondingCurve,
      timestamp
    };
  }

  /**
   * Parse MigrateToTrustXEvent
   */
  static parseMigrateToTrustXEvent(data: Buffer): MigrateToTrustXEvent {
    let offset = 0;

    // Read pubkey fields
    const mint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const bondingCurve = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const trustxPool = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    // Read u64 fields
    const dexSolAmount = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const dexTokenAmount = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    // Read timestamp
    const timestamp = new BN(data.subarray(offset, offset + 8), 'le');

    return {
      mint,
      bondingCurve,
      trustxPool,
      dexSolAmount,
      dexTokenAmount,
      timestamp
    };
  }

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  /**
   * Check if buffer matches discriminator
   */
  private static isDiscriminator(buffer: Buffer, discriminator: Buffer): boolean {
    return buffer.equals(discriminator);
  }

  /**
   * Read string from buffer
   */
  private static readString(buffer: Buffer, offset: number): string {
    const length = buffer.readUInt32LE(offset);
    const stringOffset = offset + 4;
    return buffer.subarray(stringOffset, stringOffset + length).toString('utf-8');
  }

  /**
   * Parse error from program logs
   */
  static parseError(logs: string[]): TrustFunError | null {
    for (const log of logs) {
      if (log.includes('Error Code: ')) {
        const match = log.match(/Error Code: (\w+)/);
        if (match) {
          const errorCode = Number.parseInt(match[1], match[1].startsWith('0x') ? 16 : 10);
          return errorCode as TrustFunError;
        }
      }
    }
    return null;
  }

  /**
   * Get human-readable error message
   */
  static getErrorMessage(error: TrustFunError): string {
    const errorMessages: Record<TrustFunError, string> = {
      [TrustFunError.NotAuthorized]: 'The given account is not authorized to execute this instruction.',
      [TrustFunError.AlreadyInitialized]: 'The program is already initialized.',
      [TrustFunError.TooMuchSolRequired]: 'Slippage: Too much SOL required to buy the given amount of tokens.',
      [TrustFunError.TooLittleSolReceived]: 'Slippage: Too little SOL received to sell the given amount of tokens.',
      [TrustFunError.MintDoesNotMatchBondingCurve]: 'The mint does not match the bonding curve.',
      [TrustFunError.BondingCurveComplete]: 'The bonding curve has completed and liquidity migrated to TrustX.',
      [TrustFunError.BondingCurveNotComplete]: 'The bonding curve has not completed.',
      [TrustFunError.NotInitialized]: 'The program is not initialized.',
      [TrustFunError.WithdrawTooFrequent]: 'Withdraw too frequent',
      [TrustFunError.NewSizeShouldBeGreaterThanCurrentSize]: 'new_size should be > current_size',
      [TrustFunError.AccountTypeNotSupported]: 'Account type not supported',
      [TrustFunError.InitialRealTokenReservesShouldBeLessThanTokenTotalSupply]: 'initial_real_token_reserves should be less than token_total_supply',
      [TrustFunError.InitialVirtualTokenReservesShouldBeGreaterThanInitialRealTokenReserves]: 'initial_virtual_token_reserves should be greater than initial_real_token_reserves',
      [TrustFunError.FeeBasisPointsGreaterThanMaximum]: 'fee_basis_points greater than maximum',
      [TrustFunError.AllZerosWithdrawAuthority]: 'Withdraw authority cannot be set to System Program ID',
      [TrustFunError.PoolMigrationFeeShouldBeLessThanFinalRealSolReserves]: 'pool_migration_fee should be less than final_real_sol_reserves',
      [TrustFunError.PoolMigrationFeeShouldBeGreaterThanCreatorFeePlusMaxMigrateFees]: 'pool_migration_fee should be greater than creator_fee + MAX_MIGRATE_FEES',
      [TrustFunError.DisabledMigrate]: 'Migrate instruction is disabled',
      [TrustFunError.InvalidCreator]: 'Invalid creator pubkey',
      [TrustFunError.BuyZeroAmount]: 'Buy zero amount',
      [TrustFunError.NotEnoughTokensToBuy]: 'Not enough tokens to buy',
      [TrustFunError.SellZeroAmount]: 'Sell zero amount',
      [TrustFunError.NotEnoughTokensToSell]: 'Not enough tokens to sell',
      [TrustFunError.Overflow]: 'Overflow',
      [TrustFunError.Truncation]: 'Truncation',
      [TrustFunError.DivisionByZero]: 'Division by zero',
      [TrustFunError.NotEnoughRemainingAccounts]: 'Not enough remaining accounts',
      [TrustFunError.AllFeeRecipientsShouldBeNonZero]: 'All fee recipients should be non-zero',
      [TrustFunError.UnsortedNotUniqueFeeRecipients]: 'Unsorted or not unique fee recipients',
      [TrustFunError.CreatorShouldNotBeZero]: 'Creator should not be zero',
      [TrustFunError.StartTimeInThePast]: 'Start time is in the past',
      [TrustFunError.EndTimeInThePast]: 'End time is in the past',
      [TrustFunError.EndTimeBeforeStartTime]: 'End time should be before start time',
      [TrustFunError.TimeRangeTooLarge]: 'Time range too large',
      [TrustFunError.EndTimeBeforeCurrentDay]: 'End time before current day',
      [TrustFunError.SupplyUpdateForFinishedRange]: 'Supply update for finished range',
      [TrustFunError.DayIndexAfterEndIndex]: 'Day index after end index',
      [TrustFunError.DayInActiveRange]: 'Day in active range',
      [TrustFunError.InvalidIncentiveMint]: 'Invalid incentive mint',
      [TrustFunError.InsufficientFunds]: 'Insufficient funds',
      [TrustFunError.FeeCalculationError]: 'Fee calculation error - invalid fee distribution',
      [TrustFunError.SlippageExceeded]: 'Slippage exceeded user limit',
      [TrustFunError.InvalidTrustXProgram]: 'Invalid TrustX program ID',
      [TrustFunError.InvalidTrustXPool]: 'Invalid TrustX pool account',
      [TrustFunError.InvalidTrustXLpMint]: 'Invalid TrustX LP mint',
      [TrustFunError.InvalidTrustXTokenVault]: 'Invalid TrustX token vault',
      [TrustFunError.InvalidTrustXWsolVault]: 'Invalid TrustX WSOL vault',
      [TrustFunError.InvalidTrustXObservationState]: 'Invalid TrustX observation state',
      [TrustFunError.InvalidMetadataAccount]: 'Invalid metadata account - must be the correct PDA for the mint',
      [TrustFunError.MigrationNotReady]: 'Migration not ready - curve not complete',
      [TrustFunError.CurveNotDrained]: 'Curve not drained - tokens still available',
      [TrustFunError.NoReservesToMigrate]: 'No reserves to migrate - migration already completed'
    };

    return errorMessages[error] || `Unknown error code: ${error}`;
  }

  /**
   * Filter events by type
   */
  static filterEvents<T>(events: any[], eventType: string): T[] {
    return events.filter(event => event && event.eventType === eventType) as T[];
  }

  /**
   * Get events from transaction response
   */
  static getEventsFromTransaction(transactionResponse: any): any[] {
    if (!transactionResponse?.meta?.logMessages) {
      return [];
    }

    return TrustFunEvents.parseLogs(transactionResponse.meta.logMessages);
  }
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

export interface EventListener {
  onCreateEvent?: (event: CreateEvent) => void;
  onTradeEvent?: (event: TradeEvent) => void;
  onSetCreatorEvent?: (event: SetCreatorEvent) => void;
  onSetMetaplexCreatorEvent?: (event: SetMetaplexCreatorEvent) => void;
  onCompleteEvent?: (event: CompleteEvent) => void;
  onMigrateToTrustXEvent?: (event: MigrateToTrustXEvent) => void;
  onError?: (error: TrustFunError) => void;
}

export class TrustFunEventListener {

  private listeners: EventListener[] = [];

  /**
   * Add event listener
   */
  addListener(listener: EventListener): void {
    this.listeners.push(listener);
  }

  /**
   * Remove event listener
   */
  removeListener(listener: EventListener): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Process transaction logs and emit events
   */
  processLogs(logs: string[]): void {
    const events = TrustFunEvents.parseLogs(logs);
    const error = TrustFunEvents.parseError(logs);

    // Emit error if present
    if (error !== null) {
      this.listeners.forEach(listener => {
        if (listener.onError) {
          listener.onError(error);
        }
      });
    }

    // Emit events
    events.forEach(event => {
      this.listeners.forEach(listener => {
        if (!event?.eventType) {
          return;
        }
        const handler = listener[`on${event.eventType}` as keyof EventListener];
        if (typeof handler === 'function') {
          (handler as (evt: any) => void)(event);
        }
      });
    });
  }

  /**
   * Process transaction response
   */
  processTransaction(transactionResponse: any): void {
    if (transactionResponse?.meta?.logMessages) {
      this.processLogs(transactionResponse.meta.logMessages);
    }
  }
}
