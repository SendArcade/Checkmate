use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::{anchor::commit, ephem::commit_and_undelegate_accounts};

use crate::{error::ChessError, GameAccount, GameResult, GameStatus, PlayerColor, GAME_SEED};

#[commit]
#[derive(Accounts)]
pub struct ForfeitGame<'info> {
    #[account(mut)]
    pub player: Signer<'info>,

    #[account(
        mut,
        seeds = [
            GAME_SEED,
            game_account.integrator_id.as_ref(),
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        constraint = game_account.game_status == GameStatus::InProgress @ ChessError::GameNotActive,
        constraint = game_account.is_player(&player.key()) @ ChessError::NotGamePlayer
    )]
    pub game_account: Account<'info, GameAccount>,
}

impl<'info> ForfeitGame<'info> {
    pub fn validate(&self) -> Result<()> {
        let game_account = &self.game_account;
        let player = &self.player;

        require!(
            game_account.game_status == GameStatus::InProgress,
            ChessError::GameNotActive
        );

        require!(
            game_account.is_player(&player.key()),
            ChessError::NotGamePlayer
        );

        require!(
            game_account.player_black.is_some(),
            ChessError::GameNotActive
        );

        Ok(())
    }
}

pub fn handler(ctx: Context<ForfeitGame>) -> Result<()> {
    ctx.accounts.validate()?;

    let game_account = &mut ctx.accounts.game_account;
    let player = &ctx.accounts.player;
    let clock = Clock::get()?;

    let forfeiting_player_color = game_account.get_player_color(&player.key()).unwrap();

    game_account.winner = match forfeiting_player_color {
        PlayerColor::White => game_account.player_black,
        PlayerColor::Black => Some(game_account.player_white),
    };

    game_account.game_status = GameStatus::Finished;
    game_account.game_result = GameResult::Resignation;
    game_account.finished_at = Some(clock.unix_timestamp);

    game_account.exit(&crate::ID)?;
    commit_and_undelegate_accounts(
        &ctx.accounts.player,
        vec![&game_account.to_account_info()],
        &ctx.accounts.magic_context,
        &ctx.accounts.magic_program,
    )?;

    msg!(
        "Game {} forfeited by {:?} player: {}",
        game_account.game_id,
        forfeiting_player_color,
        player.key()
    );

    if let Some(winner) = game_account.winner {
        msg!("Winner: {}", winner);
    }

    Ok(())
}
