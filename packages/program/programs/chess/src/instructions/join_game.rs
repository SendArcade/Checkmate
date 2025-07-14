use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token_interface::{Mint, TokenAccount, TokenInterface},
};
use ephemeral_rollups_sdk::{anchor::delegate, cpi::DelegateConfig};

use crate::{
    error::ChessError, transfer_from_user, GameAccount, GameStatus, IntegratorConfig, MoveHistory,
    GAME_AUTHORITY_SEED, GAME_SEED, INTEGRATOR_SEED, MOVE_HISTORY_SEED,
};

#[delegate]
#[derive(Accounts)]
pub struct JoinGame<'info> {
    #[account(mut)]
    pub joiner: Signer<'info>,

    #[account(
        mut,
        seeds = [INTEGRATOR_SEED, integrator_config.integrator_id.as_ref()],
        bump = integrator_config.bump,
    )]
    pub integrator_config: Box<Account<'info, IntegratorConfig>>,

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
        del,
        seeds = [
            GAME_SEED,
            game_account.integrator_id.as_ref(),
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        has_one = token_mint,
        constraint = game_account.can_accept_player() @ ChessError::GameNotWaiting
    )]
    pub game_account: Box<Account<'info, GameAccount>>,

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
        associated_token::authority = joiner,
        associated_token::token_program = token_program
    )]
    pub player_token_account: Box<InterfaceAccount<'info, TokenAccount>>,

    #[account(mut, del)]
    pub move_history: AccountLoader<'info, MoveHistory>,

    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

impl<'info> JoinGame<'info> {
    pub fn validate(&self) -> Result<()> {
        let game_account = &self.game_account;
        let joiner = &self.joiner;

        require!(
            game_account.player_white != joiner.key(),
            ChessError::CannotJoinOwnGame
        );

        require!(
            game_account.game_status == GameStatus::WaitingForPlayer,
            ChessError::GameNotWaiting
        );

        require!(
            game_account.player_black.is_none(),
            ChessError::GameAlreadyFull
        );

        Ok(())
    }
}

pub fn handler(ctx: Context<JoinGame>) -> Result<()> {
    {
        ctx.accounts.validate()?;

        let game_account = &mut ctx.accounts.game_account;
        let integrator_config = &mut ctx.accounts.integrator_config;
        let joiner = &ctx.accounts.joiner;

        require!(game_account.can_accept_player(), ChessError::GameNotWaiting);

        require!(
            game_account.player_white != joiner.key(),
            ChessError::CannotJoinOwnGame
        );

        game_account.player_black = Some(joiner.key());

        if game_account.entry_fee > 0 {
            transfer_from_user(
                &ctx.accounts.joiner,
                &ctx.accounts.token_mint,
                &ctx.accounts.player_token_account,
                &ctx.accounts.token_vault,
                &ctx.accounts.token_program,
                game_account.entry_fee,
            )?;

            game_account.black_deposit = game_account.entry_fee;
            game_account.total_deposited += game_account.entry_fee;
            game_account.player_black_deposited = true;
            game_account.total_prize_pool += game_account.entry_fee;

            integrator_config.total_volume += game_account.entry_fee;
        } else {
            game_account.player_black_deposited = true;
        }

        if game_account.both_players_deposited() {
            game_account.game_status = GameStatus::InProgress;
            game_account.started_at = Some(Clock::get()?.unix_timestamp);
            game_account.last_move_at = Some(Clock::get()?.unix_timestamp);

            game_account.is_locked = true;
        }
    }

    #[cfg(not(feature = "local"))]
    {
        let game_account = &ctx.accounts.game_account;
        let move_history = &ctx.accounts.move_history;

        if game_account.both_players_deposited() {
            game_account.exit(&crate::ID)?;
            ctx.accounts.delegate_game_account(
                &ctx.accounts.joiner,
                &[
                    GAME_SEED,
                    game_account.integrator_id.as_ref(),
                    &game_account.game_id.to_le_bytes(),
                ],
                DelegateConfig::default(),
            )?;

            move_history.exit(&crate::ID)?;
            ctx.accounts.delegate_move_history(
                &ctx.accounts.joiner,
                &[MOVE_HISTORY_SEED, &game_account.key().as_ref()],
                DelegateConfig::default(),
            )?;
        }
    }

    Ok(())
}
