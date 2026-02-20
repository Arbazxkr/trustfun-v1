<div align="center">
  <img src="https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png" width="80" alt="Solana Logo"/>
  <h1>TrustFUN Architecture & Flow</h1>
  <p><strong>A Next-Generation Fair Launch & Automated Liquidity Protocol on Solana</strong></p>
</div>

---

## 🌊 Core Protocol Overview

TrustFUN is a decentralized launchpad designed for the fair creation, trading, and deployment of meme coins and custom tokens on the Solana blockchain. It leverages a mathematical bonding curve to ensure fair price discovery before automatically migrating tokens to Raydium (AMM) once liquidity thresholds are met.

Our entire flow is built over three major architectural phases:
1. **Token Creation (Pre-launch)**
2. **Bonding Curve Trading (Price discovery)**
3. **Raydium Migration (Permanent liquidity & incineration)**

---

## ⚙️ 1. Token Creation & Initial State

When a user wants to launch a new coin, they interact with the TrustFUN smart contract to deploy it. No pre-sale, no team allocations—100% fair launch mechanics.

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant TrustFUN_Program
    participant Solana_Mint
    
    User->>Frontend: Enter Token Name, Ticker, Image
    Frontend->>TrustFUN_Program: Invoke `create_token` instruction
    TrustFUN_Program->>Solana_Mint: Initialize Mint PDA & Metadata
    Solana_Mint-->>TrustFUN_Program: Return Mint Address
    TrustFUN_Program->>TrustFUN_Program: Initialize Global Bonding Curve State
    TrustFUN_Program-->>Frontend: Success (Token Live!)
```

## 📈 2. The Bonding Curve Trading Phase

Immediately after creation, the token enters the **Bonding Curve** phase. 
- All incoming SOL is stored in a secure protocol vault.
- Price increases dynamically as the supply of tokens is bought.
- Sellers can exit their positions at any time, adding tokens back to the curve and extracting SOL minus a protocol fee.

```mermaid
sequenceDiagram
    participant Trader
    participant TrustFUN_Vault (SOL)
    participant TrustFUN_Curve (Tokens)
    participant TrustFUN_Program
    
    Note over Trader, TrustFUN_Program: Buying Process
    Trader->>TrustFUN_Program: Send SOL (buy_tokens)
    TrustFUN_Program->>TrustFUN_Vault (SOL): Lock SOL in Vault PDA
    TrustFUN_Program->>TrustFUN_Curve (Tokens): Calculate tokens to dispense
    TrustFUN_Curve (Tokens)-->>Trader: Send Tokens to Buyer Wallet
    
    Note over Trader, TrustFUN_Program: Selling Process
    Trader->>TrustFUN_Program: Send Tokens (sell_tokens)
    TrustFUN_Program->>TrustFUN_Curve (Tokens): Return tokens to curve
    TrustFUN_Program->>TrustFUN_Vault (SOL): Unlock SOL equivalent to current curve price
    TrustFUN_Vault (SOL)-->>Trader: Send SOL to Seller
```

## 🚀 3. Raydium Migration (The "Graduation" Phase)

This is the most critical and complex part of the TrustFUN system. Once the bonding curve reaches its hardcoded threshold (e.g., $85K market cap or a specific SOL target), the token "graduates". 

The protocol automatically halts curve trading, extracts all accumulated SOL liquidity and remaining token supply, and trustlessly spins up a permanent Raydium Liquidity Pool (AMM).

```mermaid
sequenceDiagram
    participant TrustFUN_Program
    participant Raydium_AMM
    participant Serum_OpenBook
    participant Dead_Address

    Note over TrustFUN_Program: Curve Target Hit (Migration Triggered)
    
    TrustFUN_Program->>TrustFUN_Program: Halt all buys/sells
    TrustFUN_Program->>Raydium_AMM: CPI call: `initialize2` (Create Pool)
    
    Note over Raydium_AMM, Serum_OpenBook: Native Raydium Pool Setup
    TrustFUN_Program->>Raydium_AMM: Deposit all Vault SOL + Remaining Curve Tokens
    Raydium_AMM->>Serum_OpenBook: Initialize underlying OpenBook Market
    
    Raydium_AMM-->>TrustFUN_Program: Mint LP Tokens (Liquidity Provider Tokens)
    
    Note over TrustFUN_Program, Dead_Address: Liquidity Locking
    TrustFUN_Program->>Dead_Address: Burn/Send LP tokens to standard incinerator
    
    Note right of Dead_Address: Permanently locked liquidity! Token is now freely trading on Raydium.
```

## 🏗️ Directory Structure

- **`/programs`**: Native Solana smart contracts written in Rust (Anchor Framework). This handles the bonding curve math and migration CPIs.
- **`/backend`**: Node.js microservices. Handles indexing of transactions, listening to blockchain events via webhooks/RPCs, tracking analytics, and caching data to serve the frontend quickly.
- **`/frontend`**: The React/Next.js UI connecting users to wallets, charts, and smart contracts.
- **`/xd`**: Scripts mapping the off-chain interactions and deploying scripts to trigger pool generations and verify AMM paths.

## 🔗 Technical Stack
- **Smart Contracts:** Rust, Anchor Framework v0.29.0+
- **Off-chain SDK:** `@solana/web3.js`, `@coral-xyz/anchor`, `@raydium-io/raydium-sdk-v2`
- **Backend:** Node.js, Express, Postgres/Redis (Real-time indexing)
- **Frontend:** Next.js, Tailwind CSS, TradingView Lightweight Charts
