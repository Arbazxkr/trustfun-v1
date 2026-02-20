import { Curve, CurveCalculator, FeeOn } from '@raydium-io/raydium-sdk-v2';
import BN from 'bn.js';
import Decimal from 'decimal.js';

/**
 * Calculate tokens received for a given quote token amount (SOL or USD1)
 * Uses REAL poolInfo from RPC like Raydium demo (not synthetic data)
 * @param {Object} tokenInfo - Token information with poolInfo and mintB
 * @param {number} solAmount - Quote token amount (SOL or USD1)
 * @returns {string} Token amount
 */
export function calculateTokensForSol(tokenInfo, solAmount) {
    if (!solAmount || !tokenInfo) return '0';

    try {
        // Use REAL poolInfo from RPC, not synthetic data (like Raydium demo line 26)
        const poolInfo = tokenInfo.poolInfo;

        if (!poolInfo) {
            return '0';
        }

        // Get quote token decimals (SOL = 9, USD1 = 6)
        const mintBDecimals = tokenInfo.mintB?.decimals || 9;

        const buyAmount = new BN(new Decimal(solAmount).mul(10 ** mintBDecimals).toString());

        // Check if CPMM
        // Check if CPMM
        const rawProgramId = tokenInfo.programId || (poolInfo && poolInfo.programId) || (tokenInfo.poolKeys && tokenInfo.poolKeys.programId);
        const poolProgramId = rawProgramId?.toString();
        const isCpmm = poolProgramId === 'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C';

        if (isCpmm) {
            // CPMM Calculation
            // We need rpcData which should be in poolInfo for CPMM
            const rpcData = tokenInfo.rpcData || poolInfo;

            // If we don't have enough data for CPMM calculation, return 0
            if (!rpcData || !rpcData.configInfo) return '0';

            // Determine input/output reserves based on if quote token is Mint A (Base) or Mint B (Quote)
            // Check what the quote token is (could be SOL, USD1, etc.)
            const quoteMint = tokenInfo.mintB?.address || 'So11111111111111111111111111111111111111112';
            const mintA = tokenInfo.poolKeys?.baseMint?.toString() || poolInfo.mintA?.toString();

            // Default assumption: Quote token is Mint B (standard pair) -> Input quote uses quoteReserve
            let reserveIn = rpcData.quoteReserve;
            let reserveOut = rpcData.baseReserve;

            if (mintA === quoteMint) {
                // Quote token is Mint A (Base): Input quote uses baseReserve
                reserveIn = rpcData.baseReserve;
                reserveOut = rpcData.quoteReserve;
            }



            const swapResult = CurveCalculator.swapBaseInput(
                buyAmount,
                reserveIn,
                reserveOut,
                rpcData.configInfo.tradeFeeRate,
                rpcData.configInfo.creatorFeeRate,
                rpcData.configInfo.protocolFeeRate,
                rpcData.configInfo.fundFeeRate,
                rpcData.feeOn === FeeOn.BothToken || rpcData.feeOn === FeeOn.OnlyTokenB
            );

            return new Decimal(swapResult.outputAmount.toString())
                .div(10 ** Number(tokenInfo.decimals || 6))
                .toString();
        }

        const curveType = tokenInfo.configInfo?.curveType || 0;

        // Helper to safely convert to BN
        const toBN = (val) => new BN(val || 0);

        // Use Raydium's Curve.buyExactIn with REAL pool data (demo line 36-62)
        const result = Curve.buyExactIn({
            poolInfo,
            amountB: buyAmount,
            protocolFeeRate: toBN(tokenInfo.configInfo?.tradeFeeRate),
            platformFeeRate: toBN(tokenInfo.platformInfo?.feeRate),
            curveType,
            shareFeeRate: new BN(0),
            creatorFeeRate: toBN(tokenInfo.platformInfo?.creatorFeeRate),
            slot: Date.now() // Approximate slot for calculation
        });

        // Return amount minus fees (demo line 66)
        return new Decimal(result.amountA.amount.sub(result.amountA.fee ?? new BN(0)).toString())
            .div(10 ** Number(tokenInfo.decimals || 6))
            .toString();
    } catch (error) {
        return '0';
    }
}

/**
 * Calculate quote token (SOL or USD1) received for selling tokens
 * Uses REAL poolInfo from RPC like Raydium demo
 * @param {Object} tokenInfo - Token information with poolInfo and mintB
 * @param {number} tokenAmount - Token amount
 * @returns {string} Quote token amount (SOL or USD1)
 */
export function calculateSolForTokens(tokenInfo, tokenAmount) {
    if (!tokenAmount || !tokenInfo) return '0';

    try {
        // Use REAL poolInfo from RPC
        const poolInfo = tokenInfo.poolInfo;

        if (!poolInfo) {
            return '0';
        }

        // Get quote token decimals (SOL = 9, USD1 = 6)
        const mintBDecimals = tokenInfo.mintB?.decimals || 9;

        const sellAmount = new BN(new Decimal(tokenAmount).mul(10 ** Number(tokenInfo.decimals || 6)).toString());

        // Check if CPMM
        // Check if CPMM
        const rawProgramId = tokenInfo.programId || (poolInfo && poolInfo.programId) || (tokenInfo.poolKeys && tokenInfo.poolKeys.programId);
        const poolProgramId = rawProgramId?.toString();
        const isCpmm = poolProgramId === 'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C';

        if (isCpmm) {
            // CPMM Calculation

            const rpcData = tokenInfo.rpcData || poolInfo;

            if (!rpcData || !rpcData.configInfo) return '0';

            // For selling tokens: Input is Token, Output is quote token (SOL or USD1)
            // Check what the quote token is
            const quoteMint = tokenInfo.mintB?.address || 'So11111111111111111111111111111111111111112';
            const mintA = tokenInfo.poolKeys?.baseMint?.toString() || poolInfo.mintA?.toString();

            // Default assumption: Token is Mint A (Base) -> Input Token uses baseReserve
            let reserveIn = rpcData.baseReserve;
            let reserveOut = rpcData.quoteReserve;

            if (mintA === quoteMint) {
                // Quote token is Mint A (Base), so Token is Mint B (Quote) -> Input Token uses quoteReserve
                reserveIn = rpcData.quoteReserve;
                reserveOut = rpcData.baseReserve;
            }



            const swapResult = CurveCalculator.swapBaseInput(
                sellAmount,
                reserveIn,
                reserveOut,
                rpcData.configInfo.tradeFeeRate,
                rpcData.configInfo.creatorFeeRate,
                rpcData.configInfo.protocolFeeRate,
                rpcData.configInfo.fundFeeRate,
                rpcData.feeOn === FeeOn.BothToken || rpcData.feeOn === FeeOn.OnlyTokenB
            );

            return new Decimal(swapResult.outputAmount.toString())
                .div(10 ** mintBDecimals)
                .toString();
        }

        const curveType = tokenInfo.configInfo?.curveType || 0;

        // Helper to safely convert to BN
        const toBN = (val) => new BN(val || 0);

        // Use Raydium's Curve.sellExactIn with REAL pool data
        const result = Curve.sellExactIn({
            poolInfo,
            amountA: sellAmount,
            protocolFeeRate: toBN(tokenInfo.configInfo?.tradeFeeRate),
            platformFeeRate: toBN(tokenInfo.platformInfo?.feeRate),
            curveType,
            shareFeeRate: new BN(0),
            creatorFeeRate: toBN(tokenInfo.platformInfo?.creatorFeeRate),
            slot: Date.now()
        });

        // For sellExactIn: amountB is directly a BN (not {amount, fee})
        // See Raydium demo: res.amountB.toString() (sell.ts line 66)
        if (!result?.amountB) {
            return '0';
        }

        // amountB is the BN directly, no .amount property needed
        // Use dynamic quote token decimals
        return new Decimal(result.amountB.toString())
            .div(10 ** mintBDecimals)
            .toString();
    } catch (error) {
        return '0';
    }
}
