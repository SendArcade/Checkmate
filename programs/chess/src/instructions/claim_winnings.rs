use anchor_lang::prelude::*;

use crate::{
    error::ChessError, GameAccount, GameEscrow, GameRegistry, GameResult, GameStatus, PlayerColor,
    GAME_ESCROW_SEED, GAME_REGISTRY_SEED, GAME_SEED,
};

#[derive(Accounts)]
pub struct ClaimWinnings<'info> {
    #[account(mut)]
    pub claimer: Signer<'info>,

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
        constraint = game_account.game_status == GameStatus::Finished @ ChessError::GameNotFinished
    )]
    pub game_account: Account<'info, GameAccount>,

    #[account(
        mut,
        seeds = [
            GAME_ESCROW_SEED,
            game_account.key().as_ref()
        ],
        bump = game_escrow.escrow_bump,
        // constraint = !game_escrow.winnings_distributed @ ChessError::WinningsAlreadyDistributed
    )]
    pub game_escrow: Account<'info, GameEscrow>,

    pub system_program: Program<'info, System>,
}

impl<'info> ClaimWinnings<'info> {
    fn calculate_player_winnings(&self, player_color: &PlayerColor) -> Result<u64> {
        let game_account = &self.game_account;
        let game_escrow = &self.game_escrow;

        let total_pool = game_escrow.total_deposited;
        let platform_fee = (total_pool * game_account.platform_fee_percentage as u64) / 100;
        let distributable_amount = total_pool.saturating_sub(platform_fee);

        let player_amount = match game_account.game_result {
            GameResult::Checkmate | GameResult::Resignation | GameResult::TimeOut => {
                if let Some(winner) = game_account.winner {
                    let winner_color = game_account.get_player_color(&winner);
                    if winner_color == Some(*player_color) {
                        distributable_amount
                    } else {
                        0
                    }
                } else {
                    return err!(ChessError::NoWinnerDetermined);
                }
            }

            GameResult::Stalemate
            | GameResult::DrawByAgreement
            | GameResult::FiftyMoveRule
            | GameResult::ThreefoldRepetition
            | GameResult::InsufficientMaterial => distributable_amount / 2,

            GameResult::Abandoned => match player_color {
                PlayerColor::White => game_escrow.white_deposit,
                PlayerColor::Black => game_escrow.black_deposit,
            },

            _ => {
                return err!(ChessError::InvalidGameResult);
            }
        };

        Ok(player_amount)
    }

    fn finalize_distribution(&mut self) -> Result<()> {
        let game_account = &self.game_account;
        let game_escrow = &mut self.game_escrow;
        let game_registry = &mut self.game_registry;

        let platform_fee = if game_account.game_result == GameResult::Abandoned {
            0
        } else {
            let total_pool = game_escrow.total_deposited;
            (total_pool * game_account.platform_fee_percentage as u64) / 100
        };

        if platform_fee > 0 {
            // Self::transfer_from_escrow(
            //     escrow_info,
            //     platform_fee_account,
            //     platform_fee,
            //     game_escrow.escrow_bump,
            //     game_account.key(),
            // )?;

            game_registry.platform_fees_collected += platform_fee;
            msg!("Platform fee collected: {} lamports", platform_fee);
        }

        game_escrow.distribution_complete = true;
        // game_account.distribution_completed_at = Some(Clock::get()?.unix_timestamp);

        // Update active games count
        game_registry.active_games_count = game_registry.active_games_count.saturating_sub(1);

        msg!("Distribution finalized for game {}", game_account.game_id);
        Ok(())
    }
}

pub fn handler(ctx: Context<ClaimWinnings>) -> Result<()> {
    require!(
        ctx.accounts.game_account.game_status == GameStatus::Finished,
        ChessError::GameNotFinished
    );

    let claimer_color = ctx
        .accounts
        .game_account
        .get_player_color(&ctx.accounts.claimer.key());

    require!(claimer_color.is_some(), ChessError::NotGamePlayer);

    let player_color = claimer_color.unwrap();

    let already_claimed = match player_color {
        PlayerColor::White => ctx.accounts.game_escrow.white_claimed,
        PlayerColor::Black => ctx.accounts.game_escrow.black_claimed,
    };

    require!(!already_claimed, ChessError::AlreadyClaimed);

    let claimer_amount = ctx.accounts.calculate_player_winnings(&player_color)?;

    msg!(
        "Player {:?} claiming {} lamports from game {}",
        player_color,
        claimer_amount,
        ctx.accounts.game_account.game_id
    );

    let claimer = &mut ctx.accounts.claimer;
    let game_escrow = &mut ctx.accounts.game_escrow;

    if claimer_amount > 0 {
        let pda_balance_before = game_escrow.get_lamports();
        game_escrow.sub_lamports(claimer_amount)?;
        claimer.add_lamports(claimer_amount)?;
        let pda_balance_after = game_escrow.get_lamports();
        require_eq!(pda_balance_after, pda_balance_before - claimer_amount);
    }

    match player_color {
        PlayerColor::White => {
            game_escrow.white_claimed = true;
            game_escrow.white_claimed_amount = claimer_amount;
        }
        PlayerColor::Black => {
            game_escrow.black_claimed = true;
            game_escrow.black_claimed_amount = claimer_amount;
        }
    }

    if game_escrow.white_claimed && game_escrow.black_claimed {
        ctx.accounts.finalize_distribution()?;
    }

    msg!("Claim successful: {} lamports transferred", claimer_amount);

    Ok(())
}
