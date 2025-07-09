use anchor_lang::prelude::*;

use crate::{error::ChessError, GameAccount, GameStatus, GAME_SEED};

#[derive(Accounts)]
pub struct OfferDraw<'info> {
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

impl<'info> OfferDraw<'info> {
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
            game_account.allow_draw_offers,
            ChessError::DrawOffersNotAllowed
        );

        require!(
            !game_account.draw_offer_pending,
            ChessError::DrawOfferAlreadyPending
        );

        require!(
            game_account.player_black.is_some(),
            ChessError::GameNotActive
        );

        Ok(())
    }
}

pub fn handler(ctx: Context<OfferDraw>) -> Result<()> {
    ctx.accounts.validate()?;

    let game_account = &mut ctx.accounts.game_account;
    let player = &ctx.accounts.player;
    let clock = Clock::get()?;

    let player_color = game_account.get_player_color(&player.key()).unwrap();

    game_account.draw_offer_pending = true;
    game_account.draw_offered_by = Some(player_color.clone());
    game_account.draw_offered_at = Some(clock.unix_timestamp);

    Ok(())
}
