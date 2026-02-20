#!/bin/bash

# Simple Agave Solana Setup - Use Pre-built Binaries
set -e

echo "🚀 Setting up Agave Solana environment with pre-built binaries..."

# Create local bin directory
LOCAL_BIN="$HOME/.local/bin"
mkdir -p "$LOCAL_BIN"

echo "📦 Downloading pre-built Agave binaries..."

# Download the latest Agave release
cd /tmp
curl -sSfL https://release.anza.xyz/edge/solana-release-aarch64-apple-darwin.tar.bz2 -o solana-release.tar.bz2

echo "📦 Extracting binaries..."
tar -xjf solana-release.tar.bz2

echo "📦 Installing binaries to $LOCAL_BIN..."

# Copy essential binaries
cp solana-release/bin/agave-install "$LOCAL_BIN/"
cp solana-release/bin/agave-install-init "$LOCAL_BIN/"
cp solana-release/bin/agave-ledger-tool "$LOCAL_BIN/"
cp solana-release/bin/cargo-build-sbf "$LOCAL_BIN/"
cp solana-release/bin/cargo-test-sbf "$LOCAL_BIN/"

# Create symlinks for common names
ln -sf "$LOCAL_BIN/agave-install" "$LOCAL_BIN/solana"
ln -sf "$LOCAL_BIN/agave-install" "$LOCAL_BIN/solana-keygen"
ln -sf "$LOCAL_BIN/agave-install" "$LOCAL_BIN/solana-test-validator"
ln -sf "$LOCAL_BIN/agave-install" "$LOCAL_BIN/solana-validator"

# Clean up
rm -rf solana-release.tar.bz2 solana-release/

echo "🔧 Setting up Solana configuration..."

# Create Solana config directory
mkdir -p "$HOME/.config/solana"

# Generate a new keypair if none exists
if [ ! -f "$HOME/.config/solana/id.json" ]; then
    echo "🔑 Generating new keypair..."
    "$LOCAL_BIN/solana-keygen" new --no-bip39-passphrase --outfile "$HOME/.config/solana/id.json"
fi

# Set up Solana config
"$LOCAL_BIN/solana" config set --url https://api.devnet.solana.com
"$LOCAL_BIN/solana" config set --keypair "$HOME/.config/solana/id.json"

echo "🔧 Setting up PATH..."

# Add to PATH in shell profile
if ! grep -q "$LOCAL_BIN" "$HOME/.zshrc"; then
    echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.zshrc"
fi

# Add to current session
export PATH="$LOCAL_BIN:$PATH"

echo "📦 Installing Anchor CLI..."

# Install Anchor CLI using the working method
cargo install --git https://github.com/coral-xyz/anchor anchor-cli --tag v0.29.0 --force

echo "✅ Setup complete!"
echo ""
echo "🔍 Verifying installation..."

# Verify installation
"$LOCAL_BIN/solana" --version
"$LOCAL_BIN/solana" config get
"$LOCAL_BIN/solana" balance

echo ""
echo "🎉 Agave Solana environment is ready!"
echo "📍 Solana CLI: $LOCAL_BIN/solana"
echo "📍 Anchor CLI: $(which anchor)"
echo ""
echo "💡 To use in new terminal sessions, run: source ~/.zshrc"
