use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::{anchor::commit, ephem::commit_and_undelegate_accounts};

use crate::{error::ChessError, GameAccount, GameResult, GameStatus, GAME_SEED};

#[commit]
#[derive(Accounts)]
pub struct AcceptDraw<'info> {
    #[account(mut)]
    pub player: Signer<'info>,

    #[account(
        mut,
        seeds = [
            GAME_SEED,
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        constraint = game_account.game_status == GameStatus::InProgress @ ChessError::GameNotActive,
        constraint = game_account.is_player(&player.key()) @ ChessError::NotGamePlayer
    )]
    pub game_account: Account<'info, GameAccount>,
}

impl<'info> AcceptDraw<'info> {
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
            game_account.draw_offer_pending,
            ChessError::NoDrawOfferPending
        );

        let player_color = game_account.get_player_color(&player.key()).unwrap();
        let offering_player_color = game_account.draw_offered_by.as_ref().unwrap();

        require!(
            &player_color != offering_player_color,
            ChessError::CannotAcceptOwnDrawOffer
        );

        Ok(())
    }
}

pub fn handler(ctx: Context<AcceptDraw>) -> Result<()> {
    ctx.accounts.validate()?;

    let game_account = &mut ctx.accounts.game_account;
    let player = &ctx.accounts.player;
    let clock = Clock::get()?;

    let player_color = game_account.get_player_color(&player.key()).unwrap();

    // Finish the game as a draw
    game_account.game_status = GameStatus::Finished;
    game_account.game_result = GameResult::DrawByAgreement;
    game_account.finished_at = Some(clock.unix_timestamp);
    game_account.winner = None;

    // Clear draw offer state
    game_account.draw_offer_pending = false;
    game_account.draw_offered_by = None;
    game_account.draw_offered_at = None;

    game_account.exit(&crate::ID)?;
    commit_and_undelegate_accounts(
        &ctx.accounts.player,
        vec![&game_account.to_account_info()],
        &ctx.accounts.magic_context,
        &ctx.accounts.magic_program,
    )?;

    msg!(
        "Draw accepted by {:?} player {} in game {}",
        player_color,
        player.key(),
        game_account.game_id
    );

    Ok(())
}
