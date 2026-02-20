#!/bin/bash

# Complete Agave Solana Environment Setup
echo "🚀 Setting up complete Agave Solana environment..."

# Set up PATH
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"

# Unset problematic environment variables
unset RUSTC
unset CARGO_TARGET_DIR
unset SOLANA_ROOT

# Set up Rust toolchain
rustup default 1.84.0

echo "✅ Environment setup complete!"
echo "📍 Cargo: $(which cargo)"
echo "📍 Rust: $(rustc --version)"
echo ""
echo "💡 To use this environment, run: source setup-env.sh"
