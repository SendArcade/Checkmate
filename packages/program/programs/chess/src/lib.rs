#![allow(unexpected_cfgs)]

#[macro_use]
pub mod macros;

pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;
pub mod utils;

use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::anchor::ephemeral;

pub use constants::*;
pub use instructions::*;
pub use state::*;
pub use utils::*;

declare_id!("Bj8b5ZJDNeAmoV8r9mmUnpcjfTEr29fk7gFCuC64r68M");

#[ephemeral]
#[program]
pub mod chess {

    use super::*;

    pub fn create_platform_config(
        ctx: Context<CreatePlatformConfig>,
        fee_basis_points: u16,
        fee_vault: Pubkey,
    ) -> Result<()> {
        platform::create_platform_config(ctx, fee_basis_points, fee_vault)
    }

    pub fn update_platform_config(
        ctx: Context<UpdatePlatformConfig>,
        fee_basis_points: Option<u16>,
        fee_vault: Option<Pubkey>,
    ) -> Result<()> {
        platform::update_platform_config(ctx, fee_basis_points, fee_vault)
    }

    pub fn initialize_integrator(
        ctx: Context<InitializeIntegrator>,
        integrator_id: Pubkey,
        fee_basis_points: u16,
        fee_vault: Pubkey,
    ) -> Result<()> {
        initialize_integrator::handler(ctx, integrator_id, fee_basis_points, fee_vault)
    }

    pub fn update_integrator_config(
        ctx: Context<UpdateIntegratorConfig>,
        fee_basis_points: Option<u16>,
        fee_vault: Option<Pubkey>,
    ) -> Result<()> {
        update_integrator_config::handler(ctx, fee_basis_points, fee_vault)
    }

    pub fn create_game(
        ctx: Context<CreateGame>,
        entry_fee: u64,
        time_control: Option<TimeControl>,
        rated_game: bool,
        allow_draw_offers: bool,
    ) -> Result<()> {
        create_game::handler(ctx, entry_fee, time_control, rated_game, allow_draw_offers)
    }

    pub fn cancel_game(ctx: Context<CancelGame>) -> Result<()> {
        cancel_game::handler(ctx)
    }

    pub fn join_game(ctx: Context<JoinGame>) -> Result<()> {
        join_game::handler(ctx)
    }

    pub fn forfeit_game(ctx: Context<ForfeitGame>) -> Result<()> {
        forfeit_game::handler(ctx)
    }

    pub fn offer_draw(ctx: Context<OfferDraw>) -> Result<()> {
        offer_draw::handler(ctx)
    }

    pub fn reject_draw(ctx: Context<RejectDraw>) -> Result<()> {
        reject_draw::handler(ctx)
    }

    pub fn accept_draw(ctx: Context<AcceptDraw>) -> Result<()> {
        accept_draw::handler(ctx)
    }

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

    pub fn close_game(ctx: Context<CloseGame>) -> Result<()> {
        close_game::handler(ctx)
    }
}
