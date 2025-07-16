use anchor_lang::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use crate::{
    error::ChessError, transfer_from_pool, GameAccount, GameResult, GameStatus, IntegratorConfig,
    GAME_AUTHORITY_SEED, GAME_SEED, INTEGRATOR_SEED,
};

#[derive(Accounts)]
pub struct CancelGame<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [INTEGRATOR_SEED, integrator_config.integrator_id.as_ref()],
        bump = integrator_config.bump,
    )]
    pub integrator_config: Account<'info, IntegratorConfig>,

    /// CHECK: game authority
    #[account(
        seeds = [
            GAME_AUTHORITY_SEED.as_ref(),
        ],
        bump,
    )]
    pub game_authority: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [
            GAME_SEED,
            game_account.integrator_id.as_ref(),
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        constraint = game_account.game_status == GameStatus::WaitingForPlayer @ ChessError::GameNotWaiting,
        constraint = game_account.player_white == creator.key() @ ChessError::Unauthorized
    )]
    pub game_account: Account<'info, GameAccount>,

    #[account(
        mint::token_program = token_program,
    )]
    pub token_mint: Box<InterfaceAccount<'info, Mint>>,

    #[account(
        mut,
        token::mint = token_mint,
        token::authority = game_authority,
        token::token_program = token_program,
    )]
    pub token_vault: Box<InterfaceAccount<'info, TokenAccount>>,

    #[account(
        mut,
        associated_token::mint = token_mint,
        associated_token::authority = creator,
        associated_token::token_program = token_program
    )]
    pub player_token_account: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Interface<'info, TokenInterface>,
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
    let integrator_config = &mut ctx.accounts.integrator_config;
    let clock = Clock::get()?;
    let entry_fee = game_account.entry_fee;

    if entry_fee > 0 && game_account.white_deposit > 0 {
        transfer_from_pool(
            ctx.accounts.game_authority.to_account_info(),
            &ctx.accounts.token_mint,
            &ctx.accounts.token_vault,
            &ctx.accounts.player_token_account,
            &ctx.accounts.token_program,
            entry_fee,
            ctx.bumps.game_authority,
        )?;

        game_account.white_deposit = 0;
        game_account.total_deposited = 0;

        integrator_config.total_volume = integrator_config
            .total_volume
            .saturating_sub(game_account.entry_fee);
    }

    game_account.game_status = GameStatus::Cancelled;
    game_account.game_result = GameResult::Abandoned;
    game_account.finished_at = Some(clock.unix_timestamp);

    integrator_config.active_games_count = integrator_config.active_games_count.saturating_sub(1);

    game_account.clear_draw_offer();

    Ok(())
}
