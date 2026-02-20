// TrustFUN Program Constants
import { PublicKey } from '@solana/web3.js';

const TRUSTFUN_PROGRAM_ID = new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');

// Instruction Discriminators (from Anchor)
// These are the first 8 bytes of each instruction
const BUY_DISCRIMINATOR = Buffer.from([189, 21, 230, 133, 247, 2, 110, 42]);
const SELL_DISCRIMINATOR = Buffer.from([114, 242, 25, 12, 62, 126, 92, 2]);
const CREATE_TOKEN_DISCRIMINATOR = Buffer.from([84, 52, 204, 228, 24, 140, 234, 75]);
const INITIALIZE_GLOBAL_STATE_DISCRIMINATOR = Buffer.from([232, 254, 209, 244, 123, 89, 154, 207]);

// Bonding Curve Constants
const VIRTUAL_TOKEN_RESERVES = '1073000000000000'; // 1.073M tokens
const VIRTUAL_SOL_RESERVES = '30000000000'; // 30 SOL

export {
  TRUSTFUN_PROGRAM_ID,
  BUY_DISCRIMINATOR,
  SELL_DISCRIMINATOR,
  CREATE_TOKEN_DISCRIMINATOR,
  INITIALIZE_GLOBAL_STATE_DISCRIMINATOR,
  VIRTUAL_TOKEN_RESERVES,
  VIRTUAL_SOL_RESERVES
};
