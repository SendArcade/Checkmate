use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token_interface::{Mint, TokenAccount, TokenInterface},
};

use crate::{
    error::ChessError, transfer_from_user, ChessMove, GameAccount, IntegratorConfig, MoveHistory,
    TimeControl, GAME_AUTHORITY_SEED, GAME_SEED, INTEGRATOR_SEED, MAX_MOVE_COUNT, MAX_TIME_CONTROL,
    MOVE_HISTORY_SEED, TOKEN_VAULT_SEED,
};

#[derive(Accounts)]
#[instruction(entry_fee: u64)]
pub struct CreateGame<'info> {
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
        init,
        payer = creator,
        space = 8 + GameAccount::INIT_SPACE,
        seeds = [
            GAME_SEED,
            integrator_config.integrator_id.as_ref(),
            &integrator_config.next_game_id.to_le_bytes()
        ],
        bump
    )]
    pub game_account: Box<Account<'info, GameAccount>>,

    #[account(
        mint::token_program = token_program,
    )]
    pub token_mint: Box<InterfaceAccount<'info, Mint>>,

    #[account(
        mut,
        associated_token::mint = token_mint,
        associated_token::authority = creator,
        associated_token::token_program = token_program
    )]
    pub creator_token_account: InterfaceAccount<'info, TokenAccount>,

    #[account(
        init,
        seeds = [
            TOKEN_VAULT_SEED.as_ref(),
            token_mint.key().as_ref(),
            game_account.key().as_ref(),
        ],
        token::mint = token_mint,
        token::authority = game_authority,
        token::token_program = token_program,
        payer = creator,
        bump
    )]
    pub token_vault: Box<InterfaceAccount<'info, TokenAccount>>,

    #[account(
        init,
        payer = creator,
        space = 8 + MoveHistory::INIT_SPACE,
        seeds = [
            MOVE_HISTORY_SEED,
            game_account.key().as_ref()
        ],
        bump
    )]
    pub move_history: AccountLoader<'info, MoveHistory>,

    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

impl<'info> CreateGame<'info> {
    pub fn validate(&self, time_control: &Option<TimeControl>) -> Result<()> {
        // require!(entry_fee <= MAX_ENTRY_FEE, ChessError::EntryFeeTooHigh);

        if let Some(tc) = time_control {
            require!(
                tc.initial_time <= MAX_TIME_CONTROL && tc.increment <= MAX_TIME_CONTROL,
                ChessError::InvalidTimeControl
            );
        }

        Ok(())
    }
}

pub fn handler(
    ctx: Context<CreateGame>,
    entry_fee: u64,
    time_control: Option<TimeControl>,
    allow_draw_offers: bool,
) -> Result<()> {
    ctx.accounts.validate(&time_control)?;

    let integrator_config = &mut ctx.accounts.integrator_config;
    let game_account = &mut ctx.accounts.game_account;
    let move_history = &mut ctx.accounts.move_history.load_init()?;
    let creator = &ctx.accounts.creator;

    let game_id = integrator_config.next_game_id;
    integrator_config.next_game_id += 1;
    integrator_config.total_games_created += 1;
    integrator_config.active_games_count += 1;

    game_account.set_inner(GameAccount::new(
        game_id,
        integrator_config.integrator_id,
        ctx.bumps.game_account,
        creator.key(),
        entry_fee,
        ctx.accounts.token_mint.key(),
        ctx.accounts.token_vault.key(),
        time_control,
    ));

    game_account.allow_draw_offers = allow_draw_offers;

    move_history.game_account = game_account.key();
    move_history.history_bump = ctx.bumps.move_history;
    move_history.moves = [ChessMove::default(); MAX_MOVE_COUNT as usize];
    move_history.move_count = 0;

    if entry_fee > 0 {
        transfer_from_user(
            &ctx.accounts.creator,
            &ctx.accounts.token_mint,
            &ctx.accounts.creator_token_account,
            &ctx.accounts.token_vault,
            &ctx.accounts.token_program,
            entry_fee,
        )?;

        game_account.white_deposit = entry_fee;
        game_account.total_deposited = entry_fee;
        game_account.player_white_deposited = true;
        game_account.total_prize_pool = entry_fee;

        integrator_config.total_volume += entry_fee;
    }

    Ok(())
}
