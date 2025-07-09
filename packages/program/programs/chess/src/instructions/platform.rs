use anchor_lang::prelude::*;

use crate::{error::ChessError, PlatformConfig, PLATFORM_CONFIG_SEED};

#[cfg(feature = "mainnet")]
pub mod admin {
    use anchor_lang::{prelude::Pubkey, solana_program::pubkey};

    pub const ADMINS: [Pubkey; 2] = [];
}

#[cfg(not(feature = "mainnet"))]
pub mod admin {
    use anchor_lang::{prelude::Pubkey, solana_program::pubkey};

    pub const ADMINS: [Pubkey; 2] = [
        pubkey!("6Bs6sz85RQtBVRsnsH11qSxmuR326S5jguEQVK7T73NJ"),
        pubkey!("6Bs6sz85RQtBVRsnsH11qSxmuR326S5jguEQVK7T73NJ"),
    ];
}

#[cfg(feature = "local")]
pub fn assert_eq_admin(_admin: Pubkey) -> bool {
    true
}

#[cfg(not(feature = "local"))]
pub fn assert_eq_admin(admin: Pubkey) -> bool {
    crate::platform::admin::ADMINS
        .iter()
        .any(|predefined_admin| predefined_admin.eq(&admin))
}

#[derive(Accounts)]
pub struct CreatePlatformConfig<'info> {
    #[account(mut, constraint = assert_eq_admin(admin.key()) @ ChessError::InvalidAdmin)]
    pub admin: Signer<'info>,

    #[account(
        init,
        seeds = [PLATFORM_CONFIG_SEED.as_ref()],
        bump,
        payer = admin,
        space = 8 + PlatformConfig::INIT_SPACE
    )]
    pub config: Account<'info, PlatformConfig>,

    pub system_program: Program<'info, System>,
}

pub fn create_platform_config(
    ctx: Context<CreatePlatformConfig>,
    fee_basis_points: u16,
    fee_vault: Pubkey,
) -> Result<()> {
    let config = &mut ctx.accounts.config;

    config.fee_basis_points = fee_basis_points;
    config.fee_vault = fee_vault;
    config.bump = ctx.bumps.config;
    config.authority = ctx.accounts.admin.key();

    Ok(())
}

#[derive(Accounts)]
pub struct UpdatePlatformConfig<'info> {
    #[account(mut, constraint = assert_eq_admin(admin.key()) @ ChessError::InvalidAdmin)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [PLATFORM_CONFIG_SEED.as_ref()],
        bump = config.bump,
        // constraint = config.authority == admin.key() @ ChessError::InvalidAdmin
    )]
    pub config: Account<'info, PlatformConfig>,
}

pub fn update_platform_config(
    ctx: Context<UpdatePlatformConfig>,
    fee_basis_points: Option<u16>,
    fee_vault: Option<Pubkey>,
) -> Result<()> {
    let config = &mut ctx.accounts.config;

    if let Some(fee) = fee_basis_points {
        config.fee_basis_points = fee;
    }

    if let Some(fee_vault) = fee_vault {
        config.fee_vault = fee_vault;
    }

    Ok(())
}
