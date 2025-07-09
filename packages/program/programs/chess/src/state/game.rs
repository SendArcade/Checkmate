use anchor_lang::prelude::*;

use crate::error::ChessError;

#[derive(AnchorSerialize, AnchorDeserialize, Debug, InitSpace, Default, Clone, PartialEq, Eq)]
pub enum GameStatus {
    #[default]
    WaitingForPlayer,
    InProgress,
    Finished,
    Cancelled,
    Disputed,
    TimedOut,
}

#[derive(AnchorSerialize, AnchorDeserialize, Debug, Default, InitSpace, Clone, PartialEq, Eq)]
pub enum GameResult {
    #[default]
    None,
    Checkmate,
    Stalemate,
    Resignation,
    TimeOut,
    FiftyMoveRule,
    InsufficientMaterial,
    ThreefoldRepetition,
    DrawByAgreement,
    Abandoned,
}

#[derive(AnchorSerialize, AnchorDeserialize, Debug, InitSpace, Copy, Clone, PartialEq, Eq)]
pub enum PlayerColor {
    White,
    Black,
}

#[derive(AnchorSerialize, AnchorDeserialize, Copy, Debug, InitSpace, Clone, PartialEq, Eq)]
pub enum PieceType {
    Empty,
    Pawn,
    Rook,
    Knight,
    Bishop,
    Queen,
    King,
}

impl PieceType {
    pub fn from_u8(value: u8) -> Result<Self> {
        match value {
            0 => Ok(PieceType::Empty),
            1 => Ok(PieceType::Pawn),
            2 => Ok(PieceType::Rook),
            3 => Ok(PieceType::Knight),
            4 => Ok(PieceType::Bishop),
            5 => Ok(PieceType::Queen),
            6 => Ok(PieceType::King),
            _ => err!(ChessError::InvalidPieceType),
        }
    }

    pub fn to_u8(self) -> u8 {
        match self {
            PieceType::Empty => 0,
            PieceType::Pawn => 1,
            PieceType::Rook => 2,
            PieceType::Knight => 3,
            PieceType::Bishop => 4,
            PieceType::Queen => 5,
            PieceType::King => 6,
        }
    }

    pub fn option_from_u8(value: u8) -> Result<Option<Self>> {
        match value {
            255 => Ok(None),
            other => Ok(Some(Self::from_u8(other)?)),
        }
    }

    pub fn option_to_u8(piece: Option<Self>) -> u8 {
        match piece {
            None => 255,
            Some(piece_type) => piece_type.to_u8(),
        }
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Debug, InitSpace, Clone, PartialEq, Eq)]
pub enum SpecialMove {
    None,
    Castling,
    EnPassant,
    Promotion,
}

impl SpecialMove {
    pub fn from_u8(value: u8) -> Result<Self> {
        match value {
            0 => Ok(SpecialMove::None),
            1 => Ok(SpecialMove::Castling),
            2 => Ok(SpecialMove::EnPassant),
            3 => Ok(SpecialMove::Promotion),
            _ => err!(ChessError::InvalidPieceType),
        }
    }

    pub fn to_u8(self) -> u8 {
        match self {
            SpecialMove::None => 0,
            SpecialMove::Castling => 1,
            SpecialMove::EnPassant => 2,
            SpecialMove::Promotion => 3,
        }
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Debug, InitSpace, Clone)]
pub struct CastlingRights {
    pub white_kingside: bool,
    pub white_queenside: bool,
    pub black_kingside: bool,
    pub black_queenside: bool,
}

impl Default for CastlingRights {
    fn default() -> Self {
        Self {
            white_kingside: true,
            white_queenside: true,
            black_kingside: true,
            black_queenside: true,
        }
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Debug, InitSpace, Clone)]
pub struct LastMove {
    pub from_square: u8,
    pub to_square: u8,
    pub piece_moved: u8,
    pub captured_piece: Option<u8>,
    pub special_move: SpecialMove,
}

#[zero_copy]
#[derive(Debug, InitSpace, Default)]
pub struct ChessMove {
    pub from_square: u8,
    pub _padding1: [u8; 3],
    pub to_square: u8,
    pub _padding2: [u8; 3],
    pub piece_moved: u8,
    pub _padding3: [u8; 3],
    pub captured_piece: u8, // PieceType
    pub _padding4: [u8; 3],
    pub promotion_piece: u8, // PieceType
    pub _padding5: [u8; 3],
    pub special_move: u8, // SpecialMove
    pub _padding6: [u8; 3],
    pub timestamp: i64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Debug, InitSpace, Clone)]
pub struct TimeControl {
    pub initial_time: u32, // seconds
    pub increment: u32,    // seconds per move
    pub move_time_limit: Option<u32>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Debug, InitSpace, Clone)]
pub struct RatingChange {
    pub old_rating: u16,
    pub new_rating: u16,
    pub opponent_rating: u16,
    pub timestamp: i64,
    pub game_result: GameResult,
}

#[account]
#[derive(Debug, InitSpace)]
pub struct GameAccount {
    // PDA info
    pub game_id: u64,
    pub integrator_id: Pubkey,
    pub bump: u8,

    // Players
    pub player_white: Pubkey,
    pub player_black: Option<Pubkey>,
    pub player_white_deposited: bool,
    pub player_black_deposited: bool,

    // Game State
    pub game_status: GameStatus,
    pub current_turn: PlayerColor,
    pub board_state: [u8; 64], // 8x8 board encoding
    pub move_count: u16,
    pub halfmove_clock: u8, // for 50-move rule
    pub fullmove_number: u16,

    // Chess-specific state
    pub castling_rights: CastlingRights,
    pub en_passant_square: Option<u8>,
    pub king_white_square: u8,
    pub king_black_square: u8,
    pub last_move: Option<LastMove>,

    // Financial
    pub token_mint: Pubkey,
    pub token_vault: Pubkey,
    pub entry_fee: u64,
    pub total_prize_pool: u64,

    // Game Outcome
    pub winner: Option<Pubkey>,
    pub game_result: GameResult,

    // Timing
    pub created_at: i64,
    pub started_at: Option<i64>,
    pub last_move_at: Option<i64>,
    pub finished_at: Option<i64>,
    pub move_time_limit: Option<u32>, // seconds per move
    pub total_time_limit_white: Option<u32>,
    pub total_time_limit_black: Option<u32>,
    pub time_used_white: u32,
    pub time_used_black: u32,

    // Game Settings
    pub rated_game: bool,
    pub allow_draw_offers: bool,

    // draw
    pub draw_offer_pending: bool,
    pub draw_offered_by: Option<PlayerColor>,
    pub draw_offered_at: Option<i64>,

    // game escrow
    pub total_deposited: u64,
    pub white_deposit: u64,
    pub black_deposit: u64,
    pub is_locked: bool,
    pub white_claimed: bool,
    pub black_claimed: bool,
    pub white_claimed_amount: u64,
    pub black_claimed_amount: u64,
    pub distribution_complete: bool,
}

impl GameAccount {
    pub fn new(
        game_id: u64,
        integrator_id: Pubkey,
        bump: u8,
        player_white: Pubkey,
        entry_fee: u64,
        token_mint: Pubkey,
        token_vault: Pubkey,
        time_control: Option<TimeControl>,
        rated_game: bool,
    ) -> Self {
        let initial_board = Self::initialize_chess_board();

        Self {
            game_id,
            integrator_id,
            bump,
            player_white,
            player_black: None,
            player_white_deposited: false,
            player_black_deposited: false,
            game_status: GameStatus::WaitingForPlayer,
            current_turn: PlayerColor::White,
            board_state: initial_board,
            move_count: 0,
            halfmove_clock: 0,
            fullmove_number: 1,
            castling_rights: CastlingRights::default(),
            en_passant_square: None,
            king_white_square: 4,  // e1
            king_black_square: 60, // e8
            last_move: None,
            entry_fee,
            token_mint,
            token_vault,
            total_prize_pool: 0,
            winner: None,
            game_result: GameResult::None,
            created_at: Clock::get().unwrap().unix_timestamp,
            started_at: None,
            last_move_at: None,
            finished_at: None,
            move_time_limit: time_control.as_ref().map(|tc| tc.move_time_limit).flatten(),
            total_time_limit_white: time_control.as_ref().map(|tc| tc.initial_time),
            total_time_limit_black: time_control.as_ref().map(|tc| tc.initial_time),
            time_used_white: 0,
            time_used_black: 0,
            rated_game,
            allow_draw_offers: true,
            draw_offer_pending: false,
            draw_offered_by: None,
            draw_offered_at: None,
            // Game escrow
            total_deposited: 0,
            white_deposit: 0,
            black_deposit: 0,
            is_locked: false,
            white_claimed: false,
            black_claimed: false,
            white_claimed_amount: 0,
            black_claimed_amount: 0,
            distribution_complete: false,
        }
    }

    fn initialize_chess_board() -> [u8; 64] {
        let mut board = [0u8; 64];

        // White pieces (bottom ranks)
        board[0] = 0x14; // White Rook
        board[1] = 0x12; // White Knight
        board[2] = 0x13; // White Bishop
        board[3] = 0x15; // White Queen
        board[4] = 0x16; // White King
        board[5] = 0x13; // White Bishop
        board[6] = 0x12; // White Knight
        board[7] = 0x14; // White Rook

        // White pawns
        for i in 8..16 {
            board[i] = 0x11; // White Pawn
        }

        // Empty squares
        for i in 16..48 {
            board[i] = 0x00; // Empty
        }

        // Black pawns
        for i in 48..56 {
            board[i] = 0x21; // Black Pawn
        }

        // Black pieces (top ranks)
        board[56] = 0x24; // Black Rook
        board[57] = 0x22; // Black Knight
        board[58] = 0x23; // Black Bishop
        board[59] = 0x25; // Black Queen
        board[60] = 0x26; // Black King
        board[61] = 0x23; // Black Bishop
        board[62] = 0x22; // Black Knight
        board[63] = 0x24; // Black Rook

        board
    }

    pub fn get_piece_at(&self, square: u8) -> u8 {
        if square < 64 {
            self.board_state[square as usize]
        } else {
            0 // Invalid square
        }
    }

    pub fn set_piece_at(&mut self, square: u8, piece: u8) {
        if square < 64 {
            self.board_state[square as usize] = piece;
        }
    }

    pub fn is_player_turn(&self, player: &Pubkey) -> bool {
        match self.current_turn {
            PlayerColor::White => self.player_white == *player,
            PlayerColor::Black => {
                if let Some(black_player) = self.player_black {
                    black_player == *player
                } else {
                    false
                }
            }
        }
    }

    pub fn switch_turn(&mut self) {
        self.current_turn = match self.current_turn {
            PlayerColor::White => PlayerColor::Black,
            PlayerColor::Black => PlayerColor::White,
        };
    }

    /// Check if the game is in a state where it can accept a second player
    pub fn can_accept_player(&self) -> bool {
        self.game_status == GameStatus::WaitingForPlayer && self.player_black.is_none()
    }

    /// Check if both players have deposited their entry fees
    pub fn both_players_deposited(&self) -> bool {
        if self.entry_fee == 0 {
            return true; // No deposit required
        }
        self.player_white_deposited && self.player_black.is_some() && self.player_black_deposited
    }

    /// Get the opponent of a given player
    pub fn get_opponent(&self, player: &Pubkey) -> Option<Pubkey> {
        if self.player_white == *player {
            self.player_black
        } else if let Some(black_player) = self.player_black {
            if black_player == *player {
                Some(self.player_white)
            } else {
                None
            }
        } else {
            None
        }
    }

    /// Check if a player is part of this game
    pub fn is_player(&self, player: &Pubkey) -> bool {
        self.player_white == *player
            || (self.player_black.is_some() && self.player_black.unwrap() == *player)
    }

    /// Get the color of a player in this game
    pub fn get_player_color(&self, player: &Pubkey) -> Option<PlayerColor> {
        if self.player_white == *player {
            Some(PlayerColor::White)
        } else if let Some(black_player) = self.player_black {
            if black_player == *player {
                Some(PlayerColor::Black)
            } else {
                None
            }
        } else {
            None
        }
    }

    /// Check if the game is ready to start (both players joined and deposited)
    pub fn is_ready_to_start(&self) -> bool {
        self.player_black.is_some() && self.both_players_deposited()
    }

    /// Get current player (whose turn it is)
    pub fn get_current_player(&self) -> Option<Pubkey> {
        match self.current_turn {
            PlayerColor::White => Some(self.player_white),
            PlayerColor::Black => self.player_black,
        }
    }

    // /// Calculate total prize pool minus platform fees
    // pub fn calculate_winner_prize(&self) -> u64 {
    //     let platform_fee = (self.total_prize_pool * self.platform_fee_percentage as u64) / 100;
    //     self.total_prize_pool.saturating_sub(platform_fee)
    // }

    // /// Calculate platform fee amount
    // pub fn calculate_platform_fee(&self) -> u64 {
    //     (self.total_prize_pool * self.platform_fee_percentage as u64) / 100
    // }

    /// Get time limit for a specific player
    pub fn get_time_limit_for_player(&self, color: PlayerColor) -> Option<u32> {
        match color {
            PlayerColor::White => self.total_time_limit_white,
            PlayerColor::Black => self.total_time_limit_black,
        }
    }

    /// Get time increment for this game
    pub fn get_time_increment(&self) -> Option<u32> {
        // This would be stored in time control settings if implemented
        None // Placeholder
    }

    pub fn clear_draw_offer(&mut self) {
        self.draw_offer_pending = false;
        self.draw_offered_by = None;
        self.draw_offered_at = None;
    }
}

// #[account]
// #[derive(Debug, Default, InitSpace)]
// pub struct GameEscrow {
//     pub game_account: Pubkey,
//     pub escrow_bump: u8,
//     pub total_deposited: u64,
//     pub white_deposit: u64,
//     pub black_deposit: u64,
//     pub platform_fee_reserved: u64,
//     pub is_locked: bool,

//     pub white_claimed: bool,
//     pub black_claimed: bool,
//     pub white_claimed_amount: u64,
//     pub black_claimed_amount: u64,
//     pub distribution_complete: bool,
// }

// impl GameEscrow {}

#[account(zero_copy)]
#[derive(Debug, InitSpace)]
pub struct MoveHistory {
    pub game_account: Pubkey,
    pub history_bump: u8,
    pub _padding1: [u8; 3],
    pub move_count: u8,
    pub _padding2: [u8; 3],
    pub moves: [ChessMove; 50],
}

impl MoveHistory {
    pub fn add_move(&mut self, chess_move: ChessMove) -> Result<()> {
        if self.move_count >= 50 {
            return err!(ChessError::TooManyMoves);
        }

        self.moves[self.move_count as usize] = chess_move;
        self.move_count += 1;
        Ok(())
    }
}
