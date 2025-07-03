use anchor_lang::prelude::*;

use crate::{GameAccount, GameEscrow, GAME_ESCROW_SEED, GAME_SEED};

#[derive(Accounts)]
pub struct CloseGame<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [
            GAME_SEED,
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        close = creator,
    )]
    pub game_account: Account<'info, GameAccount>,

    #[account(
        mut,
        seeds = [
            GAME_ESCROW_SEED,
            game_account.key().as_ref()
        ],
        bump = game_escrow.escrow_bump,
        close = creator,
    )]
    pub game_escrow: Account<'info, GameEscrow>,
}

pub fn handler(_ctx: Context<CloseGame>) -> Result<()> {
    Ok(())
}
