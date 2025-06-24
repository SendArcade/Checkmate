use anchor_lang::prelude::*;

use crate::{
    error::ChessError, GameAccount, GameEscrow, GameRegistry, TimeControl, GAME_ESCROW_SEED,
    GAME_REGISTRY_SEED, GAME_SEED,
};

#[derive(Accounts)]
#[instruction(entry_fee: u64)]
pub struct CreateGame<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [GAME_REGISTRY_SEED],
        bump = game_registry.registry_bump
    )]
    pub game_registry: Box<Account<'info, GameRegistry>>,

    #[account(
        init,
        payer = creator,
        space = GameAccount::LEN,
        seeds = [
            GAME_SEED,
            &game_registry.next_game_id.to_le_bytes()
        ],
        bump
    )]
    pub game_account: Box<Account<'info, GameAccount>>,

    /// CHECK: This account will be initialized as a system account to hold SOL
    #[account(
        init,
        payer = creator,
        space = 8+ GameEscrow::INIT_SPACE,
        seeds = [
            GAME_ESCROW_SEED,
            game_account.key().as_ref()
        ],
        bump
    )]
    pub game_escrow: Box<Account<'info, GameEscrow>>,

    // #[account(
    //     init,
    //     payer = creator,
    //     space = MoveHistory::LEN,
    //     seeds = [
    //         MOVE_HISTORY_SEED,
    //         game_account.key().as_ref()
    //     ],
    //     bump
    // )]
    // pub move_history: Box<Account<'info, MoveHistory>>,
    pub system_program: Program<'info, System>,
}

impl<'info> CreateGame<'info> {
    pub fn validate(&self, entry_fee: u64) -> Result<()> {
        // Validate entry fee is reasonable (not too high to prevent accidents)
        require!(
            entry_fee <= 10_000_000_000, // 10 SOL max
            ChessError::EntryFeeTooHigh
        );

        Ok(())
    }
}

pub fn handler(
    ctx: Context<CreateGame>,
    entry_fee: u64,
    time_control: Option<TimeControl>,
    rated_game: bool,
    allow_draw_offers: bool,
    auto_accept_draws: bool,
) -> Result<()> {
    ctx.accounts.validate(entry_fee)?;

    let game_registry = &mut ctx.accounts.game_registry;
    let game_account = &mut ctx.accounts.game_account;
    let game_escrow = &mut ctx.accounts.game_escrow;
    // let move_history = &mut ctx.accounts.move_history;
    let creator = &ctx.accounts.creator;

    let game_id = game_registry.next_game_id;
    game_registry.next_game_id += 1;
    game_registry.total_games_created += 1;
    game_registry.active_games_count += 1;

    game_account.set_inner(GameAccount::new(
        game_id,
        ctx.bumps.game_account,
        creator.key(),
        entry_fee,
        time_control,
        rated_game,
    ));

    game_account.allow_draw_offers = allow_draw_offers;
    game_account.auto_accept_draws = auto_accept_draws;

    // Initialize game escrow
    game_escrow.game_account = game_account.key();
    game_escrow.escrow_bump = ctx.bumps.game_escrow;
    game_escrow.total_deposited = 0;
    game_escrow.white_deposit = 0;
    game_escrow.black_deposit = 0;
    game_escrow.platform_fee_reserved = 0;
    game_escrow.is_locked = false;

    // // Initialize move history
    // move_history.game_account = game_account.key();
    // move_history.history_bump = ctx.bumps.move_history;
    // move_history.moves = Vec::new();
    // move_history.pgn_notation = String::from("1. ");

    // If entry fee is required, handle the deposit from creator (white player)
    if entry_fee > 0 {
        let transfer_instruction = anchor_lang::system_program::Transfer {
            from: creator.to_account_info(),
            to: game_escrow.to_account_info(),
        };

        let cpi_context = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            transfer_instruction,
        );

        anchor_lang::system_program::transfer(cpi_context, entry_fee)?;

        game_escrow.white_deposit = entry_fee;
        game_escrow.total_deposited = entry_fee;
        game_account.player_white_deposited = true;
        game_account.total_prize_pool = entry_fee;

        game_registry.total_volume += entry_fee;
    }

    msg!("Game created successfully with ID: {}", game_id);

    Ok(())
}
