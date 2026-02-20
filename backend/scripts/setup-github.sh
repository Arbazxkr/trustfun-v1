#!/bin/bash

# TrustFUN GitHub Actions Setup Script
set -e

echo "🚀 Setting up GitHub Actions for TrustFUN..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if we're in a git repository
if [ ! -d ".git" ]; then
    echo -e "${RED}❌ Not in a git repository. Please initialize git first.${NC}"
    exit 1
fi

# Check if GitHub remote exists
if ! git remote get-url origin > /dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  No GitHub remote found.${NC}"
    echo -e "${BLUE}💡 Please add your GitHub repository as origin:${NC}"
    echo -e "   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git"
    exit 1
fi

# Check if GitHub Actions directory exists
if [ ! -d ".github/workflows" ]; then
    echo -e "${YELLOW}⚠️  GitHub Actions workflows directory not found.${NC}"
    echo -e "${BLUE}💡 Creating workflows directory...${NC}"
    mkdir -p .github/workflows
fi

# Check if workflow files exist
if [ ! -f ".github/workflows/build-and-deploy.yml" ]; then
    echo -e "${RED}❌ Build and deploy workflow not found.${NC}"
    echo -e "${BLUE}💡 Please ensure the workflow files are in place.${NC}"
    exit 1
fi

if [ ! -f ".github/workflows/test-and-security.yml" ]; then
    echo -e "${RED}❌ Test and security workflow not found.${NC}"
    echo -e "${BLUE}💡 Please ensure the workflow files are in place.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ GitHub Actions workflows found.${NC}"

# Check Solana configuration
echo -e "${BLUE}🔍 Checking Solana configuration...${NC}"

if ! command -v solana &> /dev/null; then
    echo -e "${RED}❌ Solana CLI not found.${NC}"
    echo -e "${BLUE}💡 Please install Solana CLI first.${NC}"
    exit 1
fi

# Get current wallet address
WALLET_ADDRESS=$(solana address)
echo -e "${GREEN}✅ Wallet address: ${WALLET_ADDRESS}${NC}"

# Check balance
BALANCE=$(solana balance)
echo -e "${GREEN}✅ Current balance: ${BALANCE}${NC}"

# Export private key for GitHub Secrets
echo -e "${BLUE}🔐 Exporting private key for GitHub Secrets...${NC}"
PRIVATE_KEY=$(solana-keygen export-keypair ~/.config/solana/id.json 2>/dev/null || echo "Failed to export key")

if [ "$PRIVATE_KEY" != "Failed to export key" ]; then
    echo -e "${GREEN}✅ Private key exported successfully.${NC}"
    echo -e "${YELLOW}⚠️  IMPORTANT: Add this private key to GitHub Secrets as SOLANA_PRIVATE_KEY${NC}"
    echo -e "${BLUE}💡 Go to: Settings → Secrets and variables → Actions${NC}"
    echo -e "${BLUE}💡 Add secret: SOLANA_PRIVATE_KEY${NC}"
    echo -e "${BLUE}💡 Value: ${PRIVATE_KEY}${NC}"
else
    echo -e "${RED}❌ Failed to export private key.${NC}"
    echo -e "${BLUE}💡 You'll need to manually export your private key.${NC}"
fi

# Check if we have enough SOL for deployment
BALANCE_NUM=$(echo $BALANCE | sed 's/[^0-9.]//g')
if (( $(echo "$BALANCE_NUM < 2" | bc -l) )); then
    echo -e "${YELLOW}⚠️  Low balance detected. You may need more SOL for deployment.${NC}"
    echo -e "${BLUE}💡 Get testnet SOL: solana airdrop 2${NC}"
    echo -e "${BLUE}💡 Get devnet SOL: solana airdrop 2 --url devnet${NC}"
else
    echo -e "${GREEN}✅ Sufficient balance for deployment.${NC}"
fi

# Check Anchor configuration
echo -e "${BLUE}🔍 Checking Anchor configuration...${NC}"

if ! command -v anchor &> /dev/null; then
    echo -e "${YELLOW}⚠️  Anchor CLI not found.${NC}"
    echo -e "${BLUE}💡 Anchor will be installed in GitHub Actions.${NC}"
else
    ANCHOR_VERSION=$(anchor --version)
    echo -e "${GREEN}✅ Anchor version: ${ANCHOR_VERSION}${NC}"
fi

# Check if Anchor.toml exists
if [ ! -f "Anchor.toml" ]; then
    echo -e "${RED}❌ Anchor.toml not found.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Anchor configuration found.${NC}"

# Display next steps
echo -e "${BLUE}📋 Next Steps:${NC}"
echo -e "1. ${GREEN}Push your code to GitHub:${NC}"
echo -e "   git add ."
echo -e "   git commit -m 'Add GitHub Actions workflows'"
echo -e "   git push origin main"
echo -e ""
echo -e "2. ${GREEN}Configure GitHub Secrets:${NC}"
echo -e "   - Go to your repository on GitHub"
echo -e "   - Settings → Secrets and variables → Actions"
echo -e "   - Add SOLANA_PRIVATE_KEY (if not already added)"
echo -e "   - Add SOLANA_RPC_URL: https://api.testnet.solana.com"
echo -e ""
echo -e "3. ${GREEN}Enable GitHub Actions:${NC}"
echo -e "   - Go to Actions tab"
echo -e "   - Click 'Enable Actions'"
echo -e ""
echo -e "4. ${GREEN}Monitor deployment:${NC}"
echo -e "   - Watch the workflow run"
echo -e "   - Check for any errors"
echo -e "   - Verify deployment on Solana Explorer"
echo -e ""
echo -e "${GREEN}🎉 Setup complete! Your TrustFUN smart contract is ready for automated deployment.${NC}"

# Check if we should create a test commit
read -p "Would you like to create a test commit to trigger the workflow? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${BLUE}📝 Creating test commit...${NC}"
    git add .
    git commit -m "test: Trigger GitHub Actions workflow"
    git push origin main
    echo -e "${GREEN}✅ Test commit pushed. Check the Actions tab for workflow status.${NC}"
fi 