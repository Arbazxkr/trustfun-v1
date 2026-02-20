#!/bin/bash

# Prepare Trustfun for Solana Playground deployment
echo "🎮 Preparing Trustfun for Solana Playground..."

# Create a playground-ready directory
mkdir -p playground-deploy
cd playground-deploy

# Copy the program source
cp -r ../programs/Trustfun/src ./src
cp ../programs/Trustfun/Cargo.toml ./Cargo.toml

# Copy Anchor.toml
cp ../Anchor.toml ./

# Copy the IDL
cp ../programs/Trustfun/target/idl/Trustfun.json ./target/idl/Trustfun.json

# Create a deployment guide
cat > DEPLOYMENT_GUIDE.md << 'EOF'
# Trustfun Solana Playground Deployment Guide

## Steps to Deploy on Solana Playground

1. **Go to Solana Playground**: https://playground.solana.com

2. **Create New Project**:
   - Click "Create New Project"
   - Choose "Anchor" template
   - Name it "Trustfun"

3. **Upload Files**:
   - Upload the `src/lib.rs` file
   - Upload the `Cargo.toml` file
   - Upload the `Anchor.toml` file

4. **Build the Program**:
   - Click "Build" in the playground
   - Wait for the build to complete

5. **Deploy to Devnet**:
   - Switch to "Devnet" in the cluster selector
   - Click "Deploy"
   - Copy the program ID: `ki2nStzL9WqAmUQjpfw35fJbKqXETCz1z3p9ppCUdp3`

6. **Initialize IDL**:
   - In the terminal, run:
   ```bash
   anchor idl init ki2nStzL9WqAmUQjpfw35fJbKqXETCz1z3p9ppCUdp3 --filepath target/idl/Trustfun.json
   ```

7. **Set Upgrade Authority**:
   ```bash
   solana program set-upgrade-authority ki2nStzL9WqAmUQjpfw35fJbKqXETCz1z3p9ppCUdp3 --new-upgrade-authority YOUR_WALLET_ADDRESS
   ```

## Program Features

- ✅ Bonding curve with quadratic pricing
- ✅ Buy/sell tokens with fee distribution
- ✅ Security features (rate limiting, whitelist, blacklist)
- ✅ Admin controls for parameters
- ✅ DEX migration capability
- ✅ **Program upgrade functionality**

## Testing

After deployment, you can test the program using the playground's test interface or by calling instructions directly.

## Next Steps

1. Test all instructions on devnet
2. Deploy to mainnet when ready
3. Use the upgrade_program instruction for future updates
EOF

# Create a simple test script
cat > test-program.js << 'EOF'
const anchor = require("@coral-xyz/anchor");
const { Keypair, SystemProgram } = require("@solana/web3.js");

async function testProgram() {
  // This is a basic test structure
  // You'll need to adapt it for your specific needs
  
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  
  const program = anchor.workspace.Trustfun;
  
  console.log("Testing Trustfun program...");
  console.log("Program ID:", program.programId.toString());
  
  // Add your test logic here
}

testProgram().catch(console.error);
EOF

echo "✅ Playground preparation complete!"
echo ""
echo "📁 Files prepared in: playground-deploy/"
echo "📖 See DEPLOYMENT_GUIDE.md for instructions"
echo ""
echo "🚀 Next steps:"
echo "1. Go to https://playground.solana.com"
echo "2. Create new Anchor project"
echo "3. Upload the files from playground-deploy/"
echo "4. Build and deploy to devnet"
echo ""
echo "🔗 Program will be deployed to: ki2nStzL9WqAmUQjpfw35fJbKqXETCz1z3p9ppCUdp3" 