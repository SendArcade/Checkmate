use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::{anchor::delegate, cpi::DelegateConfig};

use crate::{
    error::ChessError, GameAccount, GameEscrow, GameRegistry, GameStatus, MoveHistory,
    GAME_ESCROW_SEED, GAME_REGISTRY_SEED, GAME_SEED, MOVE_HISTORY_SEED,
};

#[delegate]
#[derive(Accounts)]
pub struct JoinGame<'info> {
    #[account(mut)]
    pub joiner: Signer<'info>,

    #[account(
        mut,
        seeds = [GAME_REGISTRY_SEED],
        bump = game_registry.registry_bump
    )]
    pub game_registry: Account<'info, GameRegistry>,

    #[account(
        mut,
        del,
        seeds = [
            GAME_SEED,
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        constraint = game_account.can_accept_player() @ ChessError::GameNotWaiting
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

    #[account(mut, del)]
    pub move_history: AccountLoader<'info, MoveHistory>,

    pub system_program: Program<'info, System>,
}

impl<'info> JoinGame<'info> {
    pub fn validate(&self) -> Result<()> {
        let game_account = &self.game_account;
        let joiner = &self.joiner;

        // Validate joiner is not the white player
        require!(
            game_account.player_white != joiner.key(),
            ChessError::CannotJoinOwnGame
        );

        // Validate game state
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
        let game_escrow = &mut ctx.accounts.game_escrow;
        let game_registry = &mut ctx.accounts.game_registry;
        let joiner = &ctx.accounts.joiner;

        require!(game_account.can_accept_player(), ChessError::GameNotWaiting);

        // Ensure joiner is not the same as white player
        require!(
            game_account.player_white != joiner.key(),
            ChessError::CannotJoinOwnGame
        );

        game_account.player_black = Some(joiner.key());

        if game_account.entry_fee > 0 {
            let transfer_instruction = anchor_lang::system_program::Transfer {
                from: joiner.to_account_info(),
                to: game_escrow.to_account_info(),
            };

            let cpi_context = CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                transfer_instruction,
            );

            anchor_lang::system_program::transfer(cpi_context, game_account.entry_fee)?;

            game_escrow.black_deposit = game_account.entry_fee;
            game_escrow.total_deposited += game_account.entry_fee;
            game_account.player_black_deposited = true;
            game_account.total_prize_pool += game_account.entry_fee;

            game_registry.total_volume += game_account.entry_fee;
        } else {
            game_account.player_black_deposited = true;
        }

        if game_account.both_players_deposited() {
            game_account.game_status = GameStatus::InProgress;
            game_account.started_at = Some(Clock::get()?.unix_timestamp);
            game_account.last_move_at = Some(Clock::get()?.unix_timestamp);

            game_escrow.is_locked = true;

            msg!(
                "Game started! White: {}, Black: {}",
                game_account.player_white,
                game_account.player_black.unwrap()
            );
        }

        msg!(
            "Player {} joined game {} as Black",
            joiner.key(),
            game_account.game_id
        );
        msg!("Entry fee deposited: {} lamports", game_account.entry_fee);
    }

    {
        let game_account = &ctx.accounts.game_account;
        let move_history = &ctx.accounts.move_history;

        if game_account.both_players_deposited() {
            game_account.exit(&crate::ID)?;
            ctx.accounts.delegate_game_account(
                &ctx.accounts.joiner,
                &[GAME_SEED, &game_account.game_id.to_le_bytes()],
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
