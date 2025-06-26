use anchor_lang::prelude::*;

use crate::{
    error::ChessError, GameAccount, GameEscrow, GameRegistry, GameResult, GameStatus,
    GAME_ESCROW_SEED, GAME_REGISTRY_SEED, GAME_SEED,
};

#[derive(Accounts)]
pub struct CancelGame<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [GAME_REGISTRY_SEED],
        bump = game_registry.registry_bump
    )]
    pub game_registry: Account<'info, GameRegistry>,

    #[account(
        mut,
        seeds = [
            GAME_SEED,
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        constraint = game_account.game_status == GameStatus::WaitingForPlayer @ ChessError::GameNotWaiting,
        constraint = game_account.player_white == creator.key() @ ChessError::Unauthorized
    )]
    pub game_account: Account<'info, GameAccount>,

    #[account(
        mut,
        seeds = [
            GAME_ESCROW_SEED,
            game_account.key().as_ref()
        ],
        bump = game_escrow.escrow_bump
    )]
    pub game_escrow: Account<'info, GameEscrow>,

    pub system_program: Program<'info, System>,
}

impl<'info> CancelGame<'info> {
    pub fn validate(&self) -> Result<()> {
        let game_account = &self.game_account;
        let creator = &self.creator;

        require!(
            game_account.game_status == GameStatus::WaitingForPlayer,
            ChessError::GameNotWaiting
        );

        require!(
            game_account.player_white == creator.key(),
            ChessError::Unauthorized
        );

        require!(
            game_account.player_black.is_none(),
            ChessError::GameAlreadyFull
        );

        Ok(())
    }
}

pub fn handler(ctx: Context<CancelGame>) -> Result<()> {
    ctx.accounts.validate()?;

    let game_account = &mut ctx.accounts.game_account;
    let game_escrow = &mut ctx.accounts.game_escrow;
    let game_registry = &mut ctx.accounts.game_registry;
    let creator = &ctx.accounts.creator;
    let clock = Clock::get()?;
    let entry_fee = game_account.entry_fee;

    if entry_fee > 0 && game_escrow.white_deposit > 0 {
        let pda_balance_before = game_escrow.get_lamports();
        game_escrow.sub_lamports(entry_fee)?;
        creator.add_lamports(entry_fee)?;
        let pda_balance_after = game_escrow.get_lamports();
        require_eq!(pda_balance_after, pda_balance_before - entry_fee);

        game_escrow.white_deposit = 0;
        game_escrow.total_deposited = 0;

        game_registry.total_volume = game_registry
            .total_volume
            .saturating_sub(game_account.entry_fee);

        msg!("Entry fee refunded: {} lamports", game_account.entry_fee);
    }

    game_account.game_status = GameStatus::Cancelled;
    game_account.game_result = GameResult::Abandoned;
    game_account.finished_at = Some(clock.unix_timestamp);

    game_registry.active_games_count = game_registry.active_games_count.saturating_sub(1);

    // Clear any pending draw offers (just in case)
    game_account.clear_draw_offer();

    msg!(
        "Game {} cancelled by creator: {}",
        game_account.game_id,
        creator.key()
    );

    Ok(())
}
