use anchor_lang::prelude::*;

use crate::{IntegratorConfig, INTEGRATOR_SEED};

#[derive(Accounts)]
#[instruction(integrator_id: Pubkey)]
pub struct InitializeIntegrator<'info> {
    #[account(mut)]
    pub integrator: Signer<'info>,

    #[account(
        init,
        payer = integrator,
        space = 8 + IntegratorConfig::INIT_SPACE,
        seeds = [INTEGRATOR_SEED, integrator_id.as_ref()],
        bump
    )]
    pub integrator_config: Account<'info, IntegratorConfig>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<InitializeIntegrator>,
    integrator_id: Pubkey,
    fee_basis_points: u16,
    fee_vault: Pubkey,
) -> Result<()> {
    let integrator_config = &mut ctx.accounts.integrator_config;

    integrator_config.integrator_id = integrator_id;
    integrator_config.integrator = ctx.accounts.integrator.key();
    integrator_config.fee_basis_points = fee_basis_points;
    integrator_config.fee_vault = fee_vault;
    integrator_config.total_games_created = 0;
    integrator_config.active_games_count = 0;
    integrator_config.total_volume = 0;
    integrator_config.platform_fees_collected = 0;
    integrator_config.next_game_id = 1; // Start game IDs from 1
    integrator_config.bump = ctx.bumps.integrator_config;

    Ok(())
}
