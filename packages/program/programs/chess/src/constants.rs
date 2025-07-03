use anchor_lang::prelude::*;

#[constant]
pub const SEED: &str = "anchor";

pub const GAME_SEED: &[u8] = b"chess_game";
pub const GAME_ESCROW_SEED: &[u8] = b"game_escrow";
pub const PLAYER_PROFILE_SEED: &[u8] = b"player_profile";
pub const MOVE_HISTORY_SEED: &[u8] = b"move_history";
pub const GAME_REGISTRY_SEED: &[u8] = b"game_registry";

// Maximum sizes for dynamic data
pub const MAX_USERNAME_LENGTH: usize = 32;
pub const MAX_COUNTRY_CODE_LENGTH: usize = 2;
pub const MAX_MOVE_HISTORY_SIZE: usize = 500;
pub const MAX_RATING_HISTORY_SIZE: usize = 100;
pub const MAX_PGN_LENGTH: usize = 2000;
pub const MAX_MOVE_NOTATION_LENGTH: usize = 4;