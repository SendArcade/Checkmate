use anchor_lang::prelude::*;

use crate::{IntegratorConfig, INTEGRATOR_SEED};

#[derive(Accounts)]
pub struct UpdateIntegratorConfig<'info> {
    #[account(mut)]
    pub integrator: Signer<'info>,

    #[account(
        mut,
        seeds = [INTEGRATOR_SEED, integrator_config.integrator_id.as_ref()],
        bump = integrator_config.bump,
        has_one = integrator
    )]
    pub integrator_config: Account<'info, IntegratorConfig>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<UpdateIntegratorConfig>,
    fee_basis_points: Option<u16>,
    fee_vault: Option<Pubkey>,
) -> Result<()> {
    let config = &mut ctx.accounts.integrator_config;

    if let Some(fee) = fee_basis_points {
        config.fee_basis_points = fee;
    }

    if let Some(fee_vault) = fee_vault {
        config.fee_vault = fee_vault;
    }

    Ok(())
}
