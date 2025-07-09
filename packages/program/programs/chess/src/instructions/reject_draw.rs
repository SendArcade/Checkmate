use anchor_lang::prelude::*;

use crate::{error::ChessError, GameAccount, GameStatus, GAME_SEED};

#[derive(Accounts)]
pub struct RejectDraw<'info> {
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

impl<'info> RejectDraw<'info> {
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

        // Validate the player is not rejecting their own draw offer
        require!(
            &player_color != offering_player_color,
            ChessError::CannotRejectOwnDrawOffer
        );

        Ok(())
    }
}

pub fn handler(ctx: Context<RejectDraw>) -> Result<()> {
    ctx.accounts.validate()?;

    let game_account = &mut ctx.accounts.game_account;
    let player = &ctx.accounts.player;

    let player_color = game_account.get_player_color(&player.key()).unwrap();

    game_account.draw_offer_pending = false;
    game_account.draw_offered_by = None;
    game_account.draw_offered_at = None;

    msg!(
        "Draw rejected by {:?} player {} in game {}",
        player_color,
        player.key(),
        game_account.game_id
    );

    Ok(())
}
