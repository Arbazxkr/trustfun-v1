/**
 * Get swap builder using Raydium's CLMM for SOL → USD1 direct swap
 * @param {Object} params
 * @param {Raydium} params.raydium - Initialized Raydium SDK instance
 * @param {PublicKey} params.inputMint - Input token mint (SOL)
 * @param {PublicKey} params.outputMint - Output token mint (USD1)
 * @param {BN} params.amount - Input amount in base units
 * @param {number} params.slippage - Slippage tolerance (0-1)
 * @returns {Promise<Object>} Swap builder object with .builder property
 */
export async function getSwapBuilder({ raydium, inputMint, outputMint, amount, slippage = 0.01 }) {
    const { TxVersion, PoolUtils } = await import('@raydium-io/raydium-sdk-v2');
    const { default: BN } = await import('bn.js');
    const { PublicKey } = await import('@solana/web3.js');

    try {


        // Use Raydium's main SOL/USD1 CLMM pool (highest liquidity: $17M TVL)
        const poolId = 'AQAGYQsdU853WAKhXM79CgNdoyhrRwXvYHX6qrDyC1FS';



        // Get pool info from RPC (returns poolInfo, poolKeys, computePoolInfo, tickData)
        const data = await raydium.clmm.getPoolInfoFromRpc(poolId);
        const { poolInfo, poolKeys, computePoolInfo, tickData } = data;

        if (!poolInfo) {
            throw new Error('SOL/USD1 CLMM pool not found');
        }



        // Determine if input is mintA or mintB
        const baseIn = inputMint.toBase58() === poolInfo.mintA.address;

        // Compute amount out and remaining accounts
        const { minAmountOut, remainingAccounts } = await PoolUtils.computeAmountOutFormat({
            poolInfo: computePoolInfo,
            tickArrayCache: tickData[poolId],
            amountIn: amount,
            tokenOut: poolInfo[baseIn ? 'mintB' : 'mintA'],
            slippage,
            epochInfo: await raydium.fetchEpochInfo(),
        });



        // Build swap transaction using CLMM
        const swapResult = await raydium.clmm.swap({
            poolInfo,
            poolKeys,
            inputMint: poolInfo[baseIn ? 'mintA' : 'mintB'].address,
            amountIn: amount,
            amountOutMin: minAmountOut.amount.raw,
            observationId: computePoolInfo.observationId,
            ownerInfo: {
                useSOLBalance: true, // Use SOL balance directly
            },
            remainingAccounts,
            txVersion: TxVersion.V0,
            computeBudgetConfig: {
                units: 600000,
                microLamports: 100000,
            },
        });



        return swapResult;
    } catch (error) {
        console.error('❌ Failed to build CLMM swap:', error);
        throw new Error(`Swap builder failed: ${error.message}`);
    }
}

/**
 * Calculate amount of SOL needed to get specific amount of USD1
 * @param {Object} params
 * @param {Raydium} params.raydium - Raydium SDK
 * @param {number} params.usd1Amount - Amount of USD1 needed
 * @returns {Promise<number>} Amount of SOL needed
 */
export async function getSolNeededForUsd1({ raydium, usd1Amount }) {
    try {
        // Use the centralized SOL Price Service (same as Footer)
        // Dynamically import to ensure it works anywhere
        const { default: solPriceService } = await import('./solPriceService.js');

        // Fetch price (handles caching, backend, CoinGecko fallback automatically)
        const solPrice = await solPriceService.getSolPrice();

        if (!solPrice) throw new Error('Price service returned null');



        // Calculate SOL needed: (USD1 Needed / SOL Price)
        // Add 1% safety buffer for price fluctuations during swap
        const solNeeded = (usd1Amount / solPrice) * 1.01;



        return solNeeded;
    } catch (error) {
        console.error('Failed to calculate SOL needed via Service:', error);

        // If Service fails, try one last desperate fallback using Raydium Pool (internal redundancy)
        try {

            const poolId = 'AQAGYQsdU853WAKhXM79CgNdoyhrRwXvYHX6qrDyC1FS';
            const poolData = await raydium.api.fetchPoolById({ ids: poolId });
            if (poolData && poolData[0]) {
                const pool = poolData[0];
                const p = pool.mintA.address === 'So11111111111111111111111111111111111111112' ? pool.price : (1 / pool.price);
                return (usd1Amount / p) * 1.01;
            }
        } catch (e) { }

        throw new Error('Unable to fetch SOL price for auto-swap calculation');
    }
}
