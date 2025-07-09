use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace, Debug)]
pub struct PlatformConfig {
    pub fee_basis_points: u16, // 500 = 5%
    pub authority: Pubkey,
    pub fee_vault: Pubkey,
    pub bump: u8,
}

impl PlatformConfig {
    pub fn calculate_fee(&self, amount: u64) -> u64 {
        (amount * self.fee_basis_points as u64) / 10000
    }
}

#[account]
#[derive(InitSpace)]
pub struct IntegratorConfig {
    pub integrator_id: Pubkey,
    pub integrator: Pubkey,
    pub fee_basis_points: u16, // 500 = 5%
    pub fee_vault: Pubkey,
    pub total_games_created: u64,
    pub active_games_count: u32,
    pub total_volume: u64,
    pub platform_fees_collected: u64,
    pub next_game_id: u64,
    pub bump: u8,
}
