#!/bin/bash

# TrustX DEX Deployment Script
# Deploy TrustX DEX to devnet with custom program ID

echo "🚀 Deploying TrustX DEX to devnet..."

# Navigate to TrustX directory
cd TrustX

# Build the program
echo "📦 Building TrustX DEX..."
cd programs/cp-swap
anchor build

# Deploy to devnet
echo "🚀 Deploying to devnet..."
solana program deploy target/deploy/trustx.so \
  --url https://api.devnet.solana.com \
  --upgrade-authority 8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi \
  --program-id 4yG1PA17HxpmXVXo2Qd23W5ydXiwayYNj8yDFMmXfkmN

echo "✅ TrustX DEX deployed successfully!"
echo "Program ID: 4yG1PA17HxpmXVXo2Qd23W5ydXiwayYNj8yDFMmXfkmN"
echo "Devnet URL: https://explorer.solana.com/address/4yG1PA17HxpmXVXo2Qd23W5ydXiwayYNj8yDFMmXfkmN?cluster=devnet"
