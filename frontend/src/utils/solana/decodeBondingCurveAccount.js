import { PublicKey } from '@solana/web3.js';
import { Buffer } from 'buffer';

const ACCOUNT_DISCRIMINATOR_LENGTH = 8;
const U64_BYTE_LENGTH = 8;
const CREATOR_BYTE_LENGTH = 32;
const PADDING_LENGTH = 6;

export function decodeBondingCurveAccount(data) {
  if (!data) return null;

  const buffer = Buffer.from(data);
  const minimumSize =
    ACCOUNT_DISCRIMINATOR_LENGTH +
    U64_BYTE_LENGTH +
    U64_BYTE_LENGTH +
    U64_BYTE_LENGTH +
    1 + // complete
    1 + // bump
    PADDING_LENGTH +
    CREATOR_BYTE_LENGTH;

  if (buffer.length < minimumSize) {
    return null;
  }

  let offset = ACCOUNT_DISCRIMINATOR_LENGTH;
  const realTokenReserves = buffer.readBigUInt64LE(offset);
  offset += U64_BYTE_LENGTH;

  const realSolReserves = buffer.readBigUInt64LE(offset);
  offset += U64_BYTE_LENGTH;

  const currentSolInvested = buffer.readBigUInt64LE(offset);
  offset += U64_BYTE_LENGTH;

  const complete = buffer[offset] === 1;
  offset += 1;

  const bump = buffer[offset];
  offset += 1;

  offset += PADDING_LENGTH;
  const creatorBytes = buffer.subarray(offset, offset + CREATOR_BYTE_LENGTH);

  return {
    realTokenReserves,
    realSolReserves,
    currentSolInvested,
    complete,
    bump,
    creator: new PublicKey(creatorBytes),
  };
}
