pub const PLATFORM_CONFIG_SEED: &[u8] = b"platform_config";
pub const GAME_SEED: &[u8] = b"chess_game";
pub const PLAYER_PROFILE_SEED: &[u8] = b"player_profile";
pub const MOVE_HISTORY_SEED: &[u8] = b"move_history";
pub const INTEGRATOR_SEED: &[u8] = b"integrator";
pub const TOKEN_VAULT_SEED: &[u8] = b"token_vault";
pub const GAME_AUTHORITY_SEED: &[u8] = b"game_authority";

// Maximum sizes for dynamic data
pub const MAX_USERNAME_LENGTH: usize = 32;
pub const MAX_COUNTRY_CODE_LENGTH: usize = 2;
pub const MAX_MOVE_HISTORY_SIZE: usize = 500;
pub const MAX_RATING_HISTORY_SIZE: usize = 100;
pub const MAX_PGN_LENGTH: usize = 2000;
pub const MAX_MOVE_NOTATION_LENGTH: usize = 4;

pub mod treasury {
    use anchor_lang::{prelude::Pubkey, solana_program::pubkey};
    pub const ID: Pubkey = pubkey!("6Bs6sz85RQtBVRsnsH11qSxmuR326S5jguEQVK7T73NJ");
}
