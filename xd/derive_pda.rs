use solana_program::pubkey::Pubkey;

fn main() {
    // Pump.fun program ID
    let program_id = Pubkey::from_str_const("6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P");
    
    // Token mint
    let mint = Pubkey::from_str_const("7m5ck6UDyf781kg9AMufW3AzJjw6XXmD28i1eD1qpump");
    
    // Derive bonding curve PDA
    let (bonding_curve_pda, _) = Pubkey::find_program_address(
        &[b"bonding-curve", mint.as_ref()],
        &program_id
    );
    
    println!("Bonding Curve PDA: {}", bonding_curve_pda);
    
    // Derive associated token account for bonding curve
    let associated_token_program = Pubkey::from_str_const("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
    let token_program = Pubkey::from_str_const("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
    
    let (ata, _) = Pubkey::find_program_address(
        &[
            bonding_curve_pda.as_ref(),
            token_program.as_ref(),
            mint.as_ref()
        ],
        &associated_token_program
    );
    
    println!("Associated Bonding Curve (ATA): {}", ata);
}
