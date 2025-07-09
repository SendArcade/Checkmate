use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token_interface::{Mint, TokenAccount, TokenInterface},
};

use crate::{
    error::ChessError, transfer_from_pool, GameAccount, GameResult, GameStatus, IntegratorConfig,
    PlatformConfig, PlayerColor, GAME_AUTHORITY_SEED, GAME_SEED, INTEGRATOR_SEED,
    PLATFORM_CONFIG_SEED,
};

#[derive(Accounts)]
pub struct ClaimWinnings<'info> {
    #[account(mut)]
    pub claimer: Signer<'info>,

    #[account(
        seeds = [PLATFORM_CONFIG_SEED.as_ref()],
        bump = platform_config.bump,
    )]
    pub platform_config: Account<'info, PlatformConfig>,

    #[account(
        mut,
        associated_token::authority = platform_config.fee_vault,
        associated_token::mint = token_mint,
        associated_token::token_program = token_program,
    )]
    pub platform_token_account: Box<InterfaceAccount<'info, TokenAccount>>,

    #[account(
        mut,
        seeds = [INTEGRATOR_SEED, integrator_config.integrator_id.as_ref()],
        bump = integrator_config.bump,
    )]
    pub integrator_config: Account<'info, IntegratorConfig>,

    #[account(
        mut,
        associated_token::authority = integrator_config.fee_vault,
        associated_token::mint = token_mint,
        associated_token::token_program = token_program,
    )]
    pub integrator_token_account: Box<InterfaceAccount<'info, TokenAccount>>,

    /// CHECK: game authority
    #[account(
        seeds = [
            GAME_AUTHORITY_SEED.as_ref(),
        ],
        bump,
    )]
    pub game_authority: UncheckedAccount<'info>,

    #[account(
        mint::token_program = token_program,
    )]
    pub token_mint: Box<InterfaceAccount<'info, Mint>>,

    #[account(
        token::mint = token_mint,
        token::authority = game_authority,
        token::token_program = token_program,
    )]
    pub token_vault: Box<InterfaceAccount<'info, TokenAccount>>,

    #[account(
        mut,
        associated_token::mint = token_mint,
        associated_token::authority = claimer,
        associated_token::token_program = token_program
    )]
    pub player_token_account: InterfaceAccount<'info, TokenAccount>,

    #[account(
        mut,
        seeds = [
            GAME_SEED,
            game_account.integrator_id.as_ref(),
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        constraint = game_account.game_status == GameStatus::Finished @ ChessError::GameNotFinished
    )]
    pub game_account: Account<'info, GameAccount>,

    pub associated_token_program: Program<'info, AssociatedToken>,
    pub token_program: Interface<'info, TokenInterface>,
    pub system_program: Program<'info, System>,
}

impl<'info> ClaimWinnings<'info> {
    fn calculate_player_winnings(&self, player_color: &PlayerColor) -> Result<u64> {
        let game_account = &self.game_account;
        let platform_config = &self.platform_config;
        let integrator_config = &self.integrator_config;

        let total_pool = game_account.total_deposited;
        let platform_fee = (total_pool * platform_config.fee_basis_points as u64) / 10000;
        let integrator_fee = (total_pool * integrator_config.fee_basis_points as u64) / 10000;

        let distributable_amount = total_pool
            .saturating_sub(platform_fee)
            .saturating_sub(integrator_fee);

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
                PlayerColor::White => game_account.white_deposit,
                PlayerColor::Black => game_account.black_deposit,
            },

            _ => {
                return err!(ChessError::InvalidGameResult);
            }
        };

        Ok(player_amount)
    }

    fn finalize_distribution(&mut self, game_authority_bump: u8) -> Result<()> {
        let game_account = &mut self.game_account;
        let platform_config = &self.platform_config;
        let integrator_config = &mut self.integrator_config;

        let (platform_fee, integrator_fee) = if game_account.game_result == GameResult::Abandoned {
            (0, 0)
        } else {
            let total_pool = game_account.total_deposited;
            let platform_fee = (total_pool * platform_config.fee_basis_points as u64) / 10000;
            let integrator_fee = (total_pool * integrator_config.fee_basis_points as u64) / 10000;

            (platform_fee, integrator_fee)
        };

        if platform_fee > 0 {
            transfer_from_pool(
                self.game_authority.to_account_info(),
                &self.token_mint,
                &self.token_vault,
                &self.platform_token_account,
                &self.token_program,
                platform_fee,
                game_authority_bump,
            )?;

            integrator_config.platform_fees_collected += platform_fee;
        }

        if integrator_fee > 0 {
            transfer_from_pool(
                self.game_authority.to_account_info(),
                &self.token_mint,
                &self.token_vault,
                &self.integrator_token_account,
                &self.token_program,
                platform_fee,
                game_authority_bump,
            )?;

            integrator_config.platform_fees_collected += integrator_fee;
        }

        game_account.distribution_complete = true;

        integrator_config.active_games_count =
            integrator_config.active_games_count.saturating_sub(1);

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
        PlayerColor::White => ctx.accounts.game_account.white_claimed,
        PlayerColor::Black => ctx.accounts.game_account.black_claimed,
    };

    require!(!already_claimed, ChessError::AlreadyClaimed);

    let claimer_amount = ctx.accounts.calculate_player_winnings(&player_color)?;

    if claimer_amount > 0 {
        transfer_from_pool(
            ctx.accounts.game_account.to_account_info(),
            &ctx.accounts.token_mint,
            &ctx.accounts.token_vault,
            &ctx.accounts.player_token_account,
            &ctx.accounts.token_program,
            claimer_amount,
            ctx.bumps.game_authority,
        )?;
    }

    let game_account = &mut ctx.accounts.game_account;

    match player_color {
        PlayerColor::White => {
            game_account.white_claimed = true;
            game_account.white_claimed_amount = claimer_amount;
        }
        PlayerColor::Black => {
            game_account.black_claimed = true;
            game_account.black_claimed_amount = claimer_amount;
        }
    }

    if game_account.white_claimed && game_account.black_claimed {
        ctx.accounts
            .finalize_distribution(ctx.bumps.game_authority)?;
    }

    Ok(())
}
