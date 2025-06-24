use anchor_lang::prelude::*;

use crate::{GameRegistry, GAME_REGISTRY_SEED};

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        init,
        payer = authority,
        space = 8 + GameRegistry::INIT_SPACE,
        seeds = [GAME_REGISTRY_SEED],
        bump
    )]
    pub game_registry: Account<'info, GameRegistry>,

    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<Initialize>) -> Result<()> {
    let game_registry = &mut ctx.accounts.game_registry;

    game_registry.total_games_created = 0;
    game_registry.active_games_count = 0;
    game_registry.total_volume = 0;
    game_registry.platform_fees_collected = 0;
    game_registry.next_game_id = 1; // Start game IDs from 1
    game_registry.registry_bump = ctx.bumps.game_registry;

    msg!("Chess game program initialized successfully");
    Ok(())
}
