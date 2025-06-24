#![allow(unexpected_cfgs)]

pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;
pub mod utils;

use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::{
    anchor::{commit, delegate, ephemeral},
    cpi::DelegateConfig,
    ephem::commit_and_undelegate_accounts,
};

pub use constants::*;
pub use instructions::*;
pub use state::*;
pub use utils::*;

declare_id!("Bj8b5ZJDNeAmoV8r9mmUnpcjfTEr29fk7gFCuC64r68M");

#[ephemeral]
#[program]
pub mod chess {

    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        initialize::handler(ctx)
    }

    pub fn create_game(
        ctx: Context<CreateGame>,
        entry_fee: u64,
        time_control: Option<TimeControl>,
        rated_game: bool,
        allow_draw_offers: bool,
        auto_accept_draws: bool,
    ) -> Result<()> {
        create_game::handler(
            ctx,
            entry_fee,
            time_control,
            rated_game,
            allow_draw_offers,
            auto_accept_draws,
        )
    }

    pub fn join_game(ctx: Context<JoinGame>) -> Result<()> {
        join_game::handler(ctx)
    }

    // pub fn delegate_game_account(ctx: Context<DelegateGameAccount>) -> Result<()> {
    //     // 🚀 DELEGATE THE GAME ACCOUNT TO EPHEMERAL ROLLUP
    //     let game = &ctx.accounts.game_account;

    //     ctx.accounts.delegate_game_account(
    //         &ctx.accounts.payer, // Payer for delegation
    //         &[GAME_SEED, &game.game_id.to_le_bytes()],
    //         DelegateConfig::default(),
    //     )?;

    //     msg!("⚡ Fast move execution now enabled!");

    //     Ok(())
    // }

    pub fn make_move(
        ctx: Context<MakeMove>,
        from_square: u8,
        to_square: u8,
        promotion_piece: Option<PieceType>,
    ) -> Result<()> {
        make_move::handler(ctx, from_square, to_square, promotion_piece)
    }

    pub fn claim_winnings(ctx: Context<ClaimWinnings>) -> Result<()> {
        claim_winnings::handler(ctx)
    }

    pub fn commit_and_undelegate_game_account(
        ctx: Context<CommitAndUndelegateGameAccount>,
    ) -> Result<()> {
        commit_and_undelegate_accounts(
            &ctx.accounts.payer,
            vec![&ctx.accounts.game_account.to_account_info()],
            &ctx.accounts.magic_context,
            &ctx.accounts.magic_program,
        )?;

        Ok(())
    }

    pub fn close_game(ctx: Context<CloseGame>) -> Result<()> {
        close_game::handler(ctx)
    }
}

#[delegate]
#[derive(Accounts)]
pub struct DelegateGameAccount<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        mut,
        del,
        seeds = [
            GAME_SEED,
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
    )]
    pub game_account: Account<'info, GameAccount>,
}

#[commit]
#[derive(Accounts)]
pub struct CommitAndUndelegateGameAccount<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        mut,
        seeds = [
            GAME_SEED,
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
    )]
    pub game_account: Account<'info, GameAccount>,
}
