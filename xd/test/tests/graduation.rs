use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};
use solana_program::system_program;
use Trustfun::*;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_successful_graduation() {
        // Test successful graduation when market cap >= $65k
        let mut context = setup_test_context();
        
        // Set market cap to $70k (above $65k threshold)
        context.curve.volume = 500_000_000_000; // 500 SOL
        context.curve.current_supply = 800_000_000_000_000; // 800M tokens sold
        
        // Call graduation
        let result = context.program.graduate_to_raydium(context.accounts);
        
        assert!(result.is_ok());
        
        // Verify graduation state
        assert!(context.curve.graduated);
        assert!(context.curve.graduation_timestamp > 0);
        assert_eq!(context.curve.total_minted, 200_000_000_000_000); // 200M tokens minted
        
        // Verify authorities are revoked
        assert_eq!(context.token_mint.mint_authority, None);
        assert_eq!(context.token_mint.freeze_authority, None);
    }

    #[test]

    #[test]
    fn test_unauthorized_caller() {
        // Test that non-platform signer cannot call graduation
        let mut context = setup_test_context();
        
        // Set market cap above threshold
        context.curve.volume = 500_000_000_000;
        context.curve.current_supply = 800_000_000_000_000;
        
        // Change signer to non-platform wallet
        context.accounts.platform = Keypair::new();
        
        let result = context.program.graduate_to_raydium(context.accounts);
        assert!(result.is_err());
        
        if let Err(Error::Custom(code)) = result {
            assert_eq!(code, ErrorCode::Unauthorized as u32);
        }
    }

    #[test]
    fn test_market_cap_threshold() {
        // Test that graduation fails when market cap < $65k
        let mut context = setup_test_context();
        
        // Set market cap to $60k (below $65k threshold)
        context.curve.volume = 428_571_428_571; // ~428 SOL = $60k at $140/SOL
        context.curve.current_supply = 800_000_000_000_000;
        
        let result = context.program.graduate_to_raydium(context.accounts);
        assert!(result.is_err());
        
        if let Err(Error::Custom(code)) = result {
            assert_eq!(code, ErrorCode::MarketCapTooLow as u32);
        }
    }

    #[test]
    fn test_edge_case_fewer_than_500m_remaining() {
        // Test graduation when fewer than 500M tokens remain
        let mut context = setup_test_context();
        
        // Set market cap above threshold
        context.curve.volume = 500_000_000_000;
        
        // Set current supply to 950M (only 50M remaining)
        context.curve.current_supply = 950_000_000_000_000;
        
        let result = context.program.graduate_to_raydium(context.accounts);
        assert!(result.is_ok());
        
        // Should only mint 50M tokens (remaining supply)
        assert_eq!(context.curve.total_minted, 50_000_000_000_000);
    }

    #[test]
    fn test_lp_tokens_preserved() {
        // Test that LP tokens are preserved after pool creation for fee distribution
        let mut context = setup_test_context();

        context.curve.volume = 500_000_000_000;
        context.curve.current_supply = 800_000_000_000_000;

        let initial_lp_supply = context.lp_mint.supply;

        let result = context.program.graduate_to_raydium(context.accounts);
        assert!(result.is_ok());

        // LP tokens should be preserved (supply should remain unchanged)
        // This allows the platform to maintain control for LP fee distribution
        assert_eq!(context.lp_mint.supply, initial_lp_supply);
    }

    #[test]
    fn test_graduation_event_emitted() {
        // Test that GraduatedEvent is emitted with correct data
        let mut context = setup_test_context();
        
        context.curve.volume = 500_000_000_000;
        context.curve.current_supply = 800_000_000_000_000;
        
        let result = context.program.graduate_to_raydium(context.accounts);
        assert!(result.is_ok());
        
        // In a real test, you would verify the event was emitted
        // This is a placeholder for event verification
        assert!(context.curve.graduated);
    }

    // Helper function to set up test context
    fn setup_test_context() -> TestContext {
        let program = Program::new(/* program ID */);
        let curve = BondingCurveParams {
            platform: Keypair::new().public_key,
            graduated: false,
            volume: 0,
            current_supply: 0,
            total_supply: 1_000_000_000_000_000, // 1B tokens
            bump: 0,
            // ... other fields
        };
        
        let token_mint = Mint {
            mint_authority: Some(curve.key()),
            freeze_authority: Some(curve.key()),
            supply: 0,
            decimals: 6,
            is_initialized: true,
        };
        
        let lp_mint = Mint {
            mint_authority: Some(curve.key()),
            freeze_authority: None,
            supply: 0,
            decimals: 6,
            is_initialized: true,
        };
        
        let accounts = GraduateToRaydium {
            curve: curve.clone(),
            token_mint: token_mint.clone(),
            Trustfun_token_account: TokenAccount::default(),
            platform: Keypair::new(),
            treasury: AccountInfo::default(),
            migration_fee_payer: AccountInfo::default(),
            platform_treasury: AccountInfo::default(),
            base_mint: AccountInfo::default(),
            base_vault: AccountInfo::default(),
            token_vault: AccountInfo::default(),
            lp_mint: lp_mint.clone(),
            lp_vault: TokenAccount::default(),
            creator_token_account: TokenAccount::default(),
            platform_token_account: TokenAccount::default(),
            token_program: Token::id(),
            system_program: system_program::ID,
            rent: Rent::default(),
            clock: Clock::default(),
        };
        
        TestContext {
            program,
            curve,
            token_mint,
            lp_mint,
            accounts,
        }
    }

    struct TestContext {
        program: Program,
        curve: BondingCurveParams,
        token_mint: Mint,
        lp_mint: Mint,
        accounts: GraduateToRaydium,
    }
} 