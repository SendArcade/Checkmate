use anchor_lang::{prelude::*, solana_program::program::invoke_signed};
use anchor_spl::{
    token_2022::spl_token_2022,
    token_interface::{transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked},
};

use crate::{
    error::ChessError, CastlingRights, GameAccount, GameResult, GameStatus, PieceType, PlayerColor,
    SpecialMove, BOARD_SIZE,
};

/// Get piece type from encoded piece byte
pub fn get_piece_type(piece_byte: u8) -> PieceType {
    match piece_byte & 0x0F {
        0 => PieceType::Empty,
        1 => PieceType::Pawn,
        2 => PieceType::Knight,
        3 => PieceType::Bishop,
        4 => PieceType::Rook,
        5 => PieceType::Queen,
        6 => PieceType::King,
        _ => PieceType::Empty,
    }
}

/// Extract piece color from encoded piece byte
pub fn get_piece_color(piece_byte: u8) -> PlayerColor {
    if (piece_byte & 0x10) != 0 {
        PlayerColor::White
    } else {
        PlayerColor::Black
    }
}

/// Validate if a chess move is legal
pub fn is_valid_chess_move(
    board: &[u8; BOARD_SIZE],
    from: u8,
    to: u8,
    piece_type: PieceType,
    castling_rights: &CastlingRights,
    en_passant_square: Option<u8>,
    promotion_piece: Option<PieceType>,
) -> Result<bool> {
    if from >= (BOARD_SIZE as u8) || to >= (BOARD_SIZE as u8) || from == to {
        return Ok(false);
    }

    let piece_at_from = board[from as usize];
    let piece_at_to = board[to as usize];

    // Can't capture own piece
    if piece_at_to != 0 && get_piece_color(piece_at_from) == get_piece_color(piece_at_to) {
        return Ok(false);
    }

    match piece_type {
        PieceType::Pawn => validate_pawn_move(
            board,
            from,
            to,
            get_piece_color(piece_at_from),
            en_passant_square,
            promotion_piece,
        ),
        PieceType::Rook => validate_rook_move(board, from, to),
        PieceType::Knight => validate_knight_move(from, to),
        PieceType::Bishop => validate_bishop_move(board, from, to),
        PieceType::Queen => validate_queen_move(board, from, to),
        PieceType::King => validate_king_move(board, from, to, castling_rights),
        _ => Ok(false),
    }
}

pub fn validate_pawn_move(
    board: &[u8; BOARD_SIZE],
    from: u8,
    to: u8,
    color: PlayerColor,
    en_passant_square: Option<u8>,
    promotion_piece: Option<PieceType>,
) -> Result<bool> {
    let from_rank = from / 8;
    let from_file = from % 8;
    let to_rank = to / 8;
    let to_file = to % 8;

    let direction = match color {
        PlayerColor::White => 1i8,
        PlayerColor::Black => -1i8,
    };

    let rank_diff = (to_rank as i8) - (from_rank as i8);
    let file_diff = (to_file as i8) - (from_file as i8);

    let promotion_rank = match color {
        PlayerColor::White => 7,
        PlayerColor::Black => 0,
    };

    let mut is_valid_move = false;

    // Forward moves
    if file_diff == 0 {
        // Single step forward
        if rank_diff == direction && board[to as usize] == 0 {
            is_valid_move = true;
        }
        // Double step from starting position
        else {
            let starting_rank = match color {
                PlayerColor::White => 1,
                PlayerColor::Black => 6,
            };
            if from_rank == starting_rank && rank_diff == direction * 2 && board[to as usize] == 0 {
                // Check that the square in between is also empty
                let middle_square = (from as i8 + direction * 8) as usize;
                if board[middle_square] == 0 {
                    is_valid_move = true;
                }
            }
        }
    }
    // Diagonal captures
    else if file_diff.abs() == 1 && rank_diff == direction {
        // Regular capture
        if board[to as usize] != 0 {
            is_valid_move = true;
        }
        // En passant capture
        else if let Some(ep_square) = en_passant_square {
            if to == ep_square {
                // Verify the captured pawn is adjacent and moved two squares last turn
                let captured_pawn_square = match color {
                    PlayerColor::White => ep_square - 8,
                    PlayerColor::Black => ep_square + 8,
                };

                let captured_piece = board[captured_pawn_square as usize];
                require!(
                    captured_piece != 0
                        && get_piece_type(captured_piece) == PieceType::Pawn
                        && get_piece_color(captured_piece) != color,
                    ChessError::InvalidMove
                );

                is_valid_move = true;
            }
        }
    }

    // If the move is not valid, return false immediately
    if !is_valid_move {
        return Ok(false);
    }

    if to_rank == promotion_rank {
        require!(promotion_piece.is_some(), ChessError::PromotionRequired);
        if let Some(promo) = promotion_piece {
            require!(
                matches!(
                    promo,
                    PieceType::Queen | PieceType::Rook | PieceType::Bishop | PieceType::Knight
                ),
                ChessError::InvalidPromotion
            );
        }
    }

    // Forward moves
    if file_diff == 0 {
        // Single step forward
        if rank_diff == direction && board[to as usize] == 0 {
            return Ok(true);
        }
        // Double step from starting position
        let starting_rank = match color {
            PlayerColor::White => 1,
            PlayerColor::Black => 6,
        };
        if from_rank == starting_rank && rank_diff == direction * 2 && board[to as usize] == 0 {
            // Check that the square in between is also empty
            let middle_square = (from as i8 + direction * 8) as usize;
            if board[middle_square] == 0 {
                return Ok(true);
            }
        }
    }
    // Diagonal captures
    else if file_diff.abs() == 1 && rank_diff == direction {
        // Regular capture
        if board[to as usize] != 0 {
            return Ok(true);
        }
        // En passant capture
        if let Some(ep_square) = en_passant_square {
            if to == ep_square {
                // Verify the captured pawn is adjacent and moved two squares last turn
                let captured_pawn_square = match color {
                    PlayerColor::White => ep_square - 8,
                    PlayerColor::Black => ep_square + 8,
                };

                let captured_piece = board[captured_pawn_square as usize];
                require!(
                    captured_piece != 0
                        && get_piece_type(captured_piece) == PieceType::Pawn
                        && get_piece_color(captured_piece) != color,
                    ChessError::InvalidMove
                );

                return Ok(true);
            }
        }
    }

    Ok(false)
}

/// Validate rook move
pub fn validate_rook_move(board: &[u8; BOARD_SIZE], from: u8, to: u8) -> Result<bool> {
    let from_rank = from / 8;
    let from_file = from % 8;
    let to_rank = to / 8;
    let to_file = to % 8;

    // Must move in straight line
    if from_rank != to_rank && from_file != to_file {
        return Ok(false);
    }

    Ok(is_path_clear(board, from, to))
}

/// Validate knight move
pub fn validate_knight_move(from: u8, to: u8) -> Result<bool> {
    let from_rank = (from / 8) as i8;
    let from_file = (from % 8) as i8;
    let to_rank = (to / 8) as i8;
    let to_file = (to % 8) as i8;

    let rank_diff = (to_rank - from_rank).abs();
    let file_diff = (to_file - from_file).abs();

    // L-shaped move: 2+1 or 1+2
    Ok((rank_diff == 2 && file_diff == 1) || (rank_diff == 1 && file_diff == 2))
}

/// Validate bishop move
pub fn validate_bishop_move(board: &[u8; BOARD_SIZE], from: u8, to: u8) -> Result<bool> {
    let from_rank = (from / 8) as i8;
    let from_file = (from % 8) as i8;
    let to_rank = (to / 8) as i8;
    let to_file = (to % 8) as i8;

    let rank_diff = (to_rank - from_rank).abs();
    let file_diff = (to_file - from_file).abs();

    // Must move diagonally
    if rank_diff != file_diff {
        return Ok(false);
    }

    Ok(is_path_clear(board, from, to))
}

/// Validate queen move
pub fn validate_queen_move(board: &[u8; BOARD_SIZE], from: u8, to: u8) -> Result<bool> {
    // Queen moves like rook or bishop
    let rook_valid = validate_rook_move(board, from, to)?;
    let bishop_valid = validate_bishop_move(board, from, to)?;
    Ok(rook_valid || bishop_valid)
}

/// Validate king move
pub fn validate_king_move(
    board: &[u8; BOARD_SIZE],
    from: u8,
    to: u8,
    castling_rights: &CastlingRights,
) -> Result<bool> {
    let from_rank = (from / 8) as i8;
    let from_file = (from % 8) as i8;
    let to_rank = (to / 8) as i8;
    let to_file = (to % 8) as i8;

    let rank_diff = (to_rank - from_rank).abs();
    let file_diff = (to_file - from_file).abs();

    // Regular king move (one square)
    if rank_diff <= 1 && file_diff <= 1 {
        return Ok(true);
    }

    // Castling
    if rank_diff == 0 && file_diff == 2 {
        return validate_castling(board, from, to, castling_rights);
    }

    Ok(false)
}

/// Validate castling move
pub fn validate_castling(
    board: &[u8; BOARD_SIZE],
    king_from: u8,
    king_to: u8,
    castling_rights: &CastlingRights,
) -> Result<bool> {
    let color = get_piece_color(board[king_from as usize]);

    let can_castle = match (color, king_to % 8) {
        (PlayerColor::White, 6) => castling_rights.white_kingside, // Kingside
        (PlayerColor::White, 2) => castling_rights.white_queenside, // Queenside
        (PlayerColor::Black, 6) => castling_rights.black_kingside,
        (PlayerColor::Black, 2) => castling_rights.black_queenside,
        _ => false,
    };

    if !can_castle {
        return Ok(false);
    }

    // Check path is clear between king and rook
    let (start, end) = if king_to % 8 == 6 {
        // Kingside: check squares 5, 6
        (king_from + 1, king_from + 2)
    } else {
        // Queenside: check squares 1, 2, 3
        (king_from - 2, king_from - 1)
    };

    for square in start..=end {
        if board[square as usize] != 0 {
            return Ok(false);
        }
    }

    // Check that king is not currently in check
    if is_square_under_attack(board, king_from, &color) {
        return Ok(false);
    }

    // Check that king doesn't pass through check
    // For kingside castling: check f1/f8 (king_from + 1)
    // For queenside castling: check d1/d8 (king_from - 1)
    let intermediate_square = if king_to % 8 == 6 {
        king_from + 1 // f1 for white, f8 for black
    } else {
        king_from - 1 // d1 for white, d8 for black
    };

    if is_square_under_attack(board, intermediate_square, &color) {
        return Ok(false);
    }

    // Check that king doesn't end up in check
    if is_square_under_attack(board, king_to, &color) {
        return Ok(false);
    }

    Ok(true)
}

/// Check if path between two squares is clear
pub fn is_path_clear(board: &[u8; BOARD_SIZE], from: u8, to: u8) -> bool {
    let from_rank = (from / 8) as i8;
    let from_file = (from % 8) as i8;
    let to_rank = (to / 8) as i8;
    let to_file = (to % 8) as i8;

    let rank_step = (to_rank - from_rank).signum();
    let file_step = (to_file - from_file).signum();

    let mut current_rank = from_rank + rank_step;
    let mut current_file = from_file + file_step;

    while current_rank != to_rank || current_file != to_file {
        let square = (current_rank * 8 + current_file) as u8;
        if board[square as usize] != 0 {
            return false;
        }
        current_rank += rank_step;
        current_file += file_step;
    }

    true
}

/// Check if a move would leave the king in check
pub fn move_leaves_king_in_check(
    board: &[u8; BOARD_SIZE],
    from: u8,
    to: u8,
    player_color: &PlayerColor,
    _castling_rights: &CastlingRights,
) -> Result<bool> {
    let mut temp_board = *board;
    temp_board[to as usize] = temp_board[from as usize];
    temp_board[from as usize] = 0;

    let king_square = find_king_position(&temp_board, &player_color)?;

    Ok(is_square_under_attack(
        &temp_board,
        king_square,
        &player_color,
    ))
}

/// Find the king position for a given color
pub fn find_king_position(board: &[u8; BOARD_SIZE], color: &PlayerColor) -> Result<u8> {
    let king_piece = match color {
        PlayerColor::White => 0x16, // White king
        PlayerColor::Black => 0x26, // Black king
    };

    for (i, &piece) in board.iter().enumerate() {
        if piece == king_piece {
            return Ok(i as u8);
        }
    }

    err!(ChessError::KingNotFound)
}

/// Check if a square is under attack by the opponent
pub fn is_square_under_attack(
    board: &[u8; BOARD_SIZE],
    square: u8,
    defending_color: &PlayerColor,
) -> bool {
    let attacking_color = match defending_color {
        PlayerColor::White => PlayerColor::Black,
        PlayerColor::Black => PlayerColor::White,
    };

    for (i, &piece) in board.iter().enumerate() {
        if piece != 0 && get_piece_color(piece) == attacking_color {
            let piece_type = get_piece_type(piece);

            if can_piece_attack(board, i as u8, square, piece_type).unwrap_or(false) {
                return true;
            }
        }
    }

    false
}

/// Check if a piece can attack a target square
pub fn can_piece_attack(
    board: &[u8; BOARD_SIZE],
    from: u8,
    to: u8,
    piece_type: PieceType,
) -> Result<bool> {
    match piece_type {
        PieceType::Pawn => can_pawn_attack(from, to, get_piece_color(board[from as usize])),
        PieceType::Rook => validate_rook_move(board, from, to),
        PieceType::Knight => validate_knight_move(from, to),
        PieceType::Bishop => validate_bishop_move(board, from, to),
        PieceType::Queen => validate_queen_move(board, from, to),
        PieceType::King => can_king_attack(from, to),
        _ => Ok(false),
    }
}

/// Check if pawn can attack a square
pub fn can_pawn_attack(from: u8, to: u8, color: PlayerColor) -> Result<bool> {
    let from_rank = from / 8;
    let from_file = from % 8;
    let to_rank = to / 8;
    let to_file = to % 8;

    let direction = match color {
        PlayerColor::White => 1i8,
        PlayerColor::Black => -1i8,
    };

    let rank_diff = (to_rank as i8) - (from_rank as i8);
    let file_diff = ((to_file as i8) - (from_file as i8)).abs();

    Ok(rank_diff == direction && file_diff == 1)
}

/// Check if king can attack a square
pub fn can_king_attack(from: u8, to: u8) -> Result<bool> {
    let from_rank = (from / 8) as i8;
    let from_file = (from % 8) as i8;
    let to_rank = (to / 8) as i8;
    let to_file = (to % 8) as i8;

    let rank_diff = (to_rank - from_rank).abs();
    let file_diff = (to_file - from_file).abs();

    Ok(rank_diff <= 1 && file_diff <= 1 && (rank_diff + file_diff) > 0)
}

/// Determine the type of special move
pub fn determine_special_move(
    board: &[u8; BOARD_SIZE],
    from: u8,
    to: u8,
    piece_type: PieceType,
    _castling_rights: &CastlingRights,
    en_passant_square: Option<u8>,
) -> SpecialMove {
    match piece_type {
        PieceType::King => {
            let file_diff = ((to % 8) as i8 - (from % 8) as i8).abs();
            if file_diff == 2 {
                SpecialMove::Castling
            } else {
                SpecialMove::None
            }
        }
        PieceType::Pawn => {
            if let Some(ep_square) = en_passant_square {
                if to == ep_square && board[to as usize] == 0 {
                    return SpecialMove::EnPassant;
                }
            }

            let to_rank = to / 8;
            if to_rank == 0 || to_rank == 7 {
                SpecialMove::Promotion
            } else {
                SpecialMove::None
            }
        }
        _ => SpecialMove::None,
    }
}

/// Apply a move to the board
pub fn apply_move_to_board(
    board: &mut [u8; BOARD_SIZE],
    from: u8,
    to: u8,
    piece: u8,
    special_move: SpecialMove,
    promotion_piece: Option<PieceType>,
) -> Result<()> {
    match special_move {
        SpecialMove::Castling => {
            // Move king
            board[to as usize] = piece;
            board[from as usize] = 0;

            // Move rook
            let (rook_from, rook_to) = if to % 8 == 6 {
                // Kingside castling
                (from + 3, from + 1)
            } else {
                // Queenside castling
                (from - 4, from - 1)
            };

            board[rook_to as usize] = board[rook_from as usize];
            board[rook_from as usize] = 0;
        }
        SpecialMove::EnPassant => {
            // Move pawn
            board[to as usize] = piece;
            board[from as usize] = 0;

            // Remove captured pawn
            let captured_square = if get_piece_color(piece) == PlayerColor::White {
                to - 8 // Black pawn was one rank below
            } else {
                to + 8 // White pawn was one rank above
            };
            board[captured_square as usize] = 0;
        }
        SpecialMove::Promotion => {
            board[from as usize] = 0;
            if let Some(promo_piece) = promotion_piece {
                let color_bits = piece & 0xF0;
                let piece_bits = match promo_piece {
                    PieceType::Queen => 5,
                    PieceType::Rook => 4,
                    PieceType::Bishop => 3,
                    PieceType::Knight => 2,
                    _ => return err!(ChessError::InvalidPromotion),
                };
                board[to as usize] = color_bits | piece_bits;
            } else {
                return err!(ChessError::PromotionRequired);
            }
        }
        SpecialMove::None => {
            // Regular move
            board[to as usize] = piece;
            board[from as usize] = 0;
        }
    }

    Ok(())
}

pub fn update_castling_rights_after_move(
    castling_rights: &mut CastlingRights,
    from: u8,
    to: u8,
    piece_type: PieceType,
) {
    // King moves remove all castling rights for that color
    if piece_type == PieceType::King {
        if from == 4 {
            // White king
            castling_rights.white_kingside = false;
            castling_rights.white_queenside = false;
        } else if from == 60 {
            // Black king
            castling_rights.black_kingside = false;
            castling_rights.black_queenside = false;
        }
    }

    // Rook moves remove castling rights for that side
    if piece_type == PieceType::Rook {
        match from {
            0 => castling_rights.white_queenside = false,  // a1
            7 => castling_rights.white_kingside = false,   // h1
            56 => castling_rights.black_queenside = false, // a8
            63 => castling_rights.black_kingside = false,  // h8
            _ => {}
        }
    }

    // Rook captures remove castling rights
    match to {
        0 => castling_rights.white_queenside = false,
        7 => castling_rights.white_kingside = false,
        56 => castling_rights.black_queenside = false,
        63 => castling_rights.black_kingside = false,
        _ => {}
    }
}

/// Calculate en passant square after a move
pub fn calculate_en_passant_square(from: u8, to: u8, piece_type: PieceType) -> Option<u8> {
    if piece_type == PieceType::Pawn {
        let rank_diff = ((to / 8) as i8 - (from / 8) as i8).abs();
        if rank_diff == 2 {
            // Double pawn move, set en passant square
            return Some((from + to) / 2);
        }
    }
    None
}

/// Convert move to algebraic notation
// pub fn move_to_algebraic_notation(
//     from: u8,
//     to: u8,
//     piece_type: PieceType,
//     captured_piece: Option<PieceType>,
//     special_move: SpecialMove,
//     promotion_piece: Option<PieceType>,
// ) -> String {
//     match special_move {
//         SpecialMove::Castling => {
//             if to % 8 == 6 {
//                 "O-O".to_string()
//             } else {
//                 "O-O-O".to_string()
//             }
//         }
//         _ => {
//             let mut notation = String::new();

//             // Piece symbol (except for pawns)
//             if piece_type != PieceType::Pawn {
//                 notation.push(match piece_type {
//                     PieceType::King => 'K',
//                     PieceType::Queen => 'Q',
//                     PieceType::Rook => 'R',
//                     PieceType::Bishop => 'B',
//                     PieceType::Knight => 'N',
//                     _ => '?',
//                 });
//             }

//             // Capture notation
//             if captured_piece.is_some() || special_move == SpecialMove::EnPassant {
//                 if piece_type == PieceType::Pawn {
//                     notation.push((b'a' + (from % 8)) as char);
//                 }
//                 notation.push('x');
//             }

//             // Destination square
//             notation.push_str(&square_to_notation(to));

//             // Promotion
//             if let Some(promo) = promotion_piece {
//                 notation.push('=');
//                 notation.push(match promo {
//                     PieceType::Queen => 'Q',
//                     PieceType::Rook => 'R',
//                     PieceType::Bishop => 'B',
//                     PieceType::Knight => 'N',
//                     _ => '?',
//                 });
//             }

//             notation
//         }
//     }
// }

/// Helper to get piece color from a move (simplified)
// pub fn get_piece_color_from_move(_chess_move: &ChessMove) -> PlayerColor {
//     // This would need to be implemented based on the move context
//     // For now, return White as placeholder
//     PlayerColor::White
// }

/// Convert square index to algebraic notation
pub fn square_to_notation(square: u8) -> String {
    let file = (b'a' + (square % 8)) as char;
    let rank = (b'1' + (square / 8)) as char;
    format!("{}{}", file, rank)
}

/// Check for game end conditions
pub fn check_game_end_conditions(game_account: &mut GameAccount) -> Result<bool> {
    if is_checkmate(
        &game_account.board_state,
        game_account.current_turn.clone(),
        game_account,
    )? {
        game_account.game_status = GameStatus::Finished;
        game_account.game_result = GameResult::Checkmate;
        game_account.winner = match game_account.current_turn {
            PlayerColor::White => game_account.player_black,
            PlayerColor::Black => Some(game_account.player_white),
        };
        return Ok(true);
    }

    if is_stalemate(
        &game_account.board_state,
        game_account.current_turn.clone(),
        game_account,
    )? {
        game_account.game_status = GameStatus::Finished;
        game_account.game_result = GameResult::Stalemate;
        return Ok(true);
    }

    if game_account.halfmove_clock >= 100 {
        // 50 full moves = 100 half moves
        game_account.game_status = GameStatus::Finished;
        game_account.game_result = GameResult::FiftyMoveRule;
        return Ok(true);
    }

    if is_insufficient_material(&game_account.board_state)? {
        game_account.game_status = GameStatus::Finished;
        game_account.game_result = GameResult::InsufficientMaterial;
        return Ok(true);
    }

    Ok(false)
}

/// Check if position is checkmate
pub fn is_checkmate(
    board: &[u8; BOARD_SIZE],
    color: PlayerColor,
    game_account: &GameAccount,
) -> Result<bool> {
    let king_square = find_king_position(board, &color)?;
    if !is_square_under_attack(board, king_square, &color) {
        return Ok(false);
    }

    // No legal moves available
    Ok(count_legal_moves(board, color, game_account) == 0)
}

/// Check if position is stalemate
pub fn is_stalemate(
    board: &[u8; BOARD_SIZE],
    color: PlayerColor,
    game_account: &GameAccount,
) -> Result<bool> {
    // King must NOT be in check
    let king_square = find_king_position(board, &color)?;
    if is_square_under_attack(board, king_square, &color) {
        return Ok(false);
    }

    // No legal moves available
    Ok(count_legal_moves(board, color, game_account) == 0)
}

pub fn count_legal_moves(
    board: &[u8; BOARD_SIZE],
    color: PlayerColor,
    game_account: &GameAccount,
) -> u32 {
    let mut count = 0;

    for from in 0..64 {
        let piece = board[from];
        if piece != 0 && get_piece_color(piece) == color {
            let piece_type = get_piece_type(piece);

            for to in 0..64 {
                if from != to {
                    let is_valid = is_valid_chess_move(
                        board,
                        from as u8,
                        to as u8,
                        piece_type,
                        &game_account.castling_rights,
                        game_account.en_passant_square,
                        None, // We'll handle promotions separately
                    )
                    .unwrap_or(false);

                    if is_valid {
                        // For pawn moves to back rank, we need to check all promotion pieces
                        if piece_type == PieceType::Pawn {
                            let to_rank = (to as u8) / 8;
                            let promotion_rank = match color {
                                PlayerColor::White => 7,
                                PlayerColor::Black => 0,
                            };

                            if to_rank == promotion_rank {
                                // Try all promotion pieces
                                let promotion_pieces = [
                                    PieceType::Queen,
                                    PieceType::Rook,
                                    PieceType::Bishop,
                                    PieceType::Knight,
                                ];

                                for &promo_piece in &promotion_pieces {
                                    let promo_valid = is_valid_chess_move(
                                        board,
                                        from as u8,
                                        to as u8,
                                        piece_type,
                                        &game_account.castling_rights,
                                        game_account.en_passant_square,
                                        Some(promo_piece),
                                    )
                                    .unwrap_or(false);

                                    if promo_valid {
                                        let leaves_check = move_leaves_king_in_check(
                                            board,
                                            from as u8,
                                            to as u8,
                                            &color,
                                            &game_account.castling_rights,
                                        )
                                        .unwrap_or(true);

                                        if !leaves_check {
                                            count += 1;
                                            break; // One valid promotion is enough to count this move
                                        }
                                    }
                                }
                            } else {
                                // Regular pawn move (not promotion)
                                let leaves_check = move_leaves_king_in_check(
                                    board,
                                    from as u8,
                                    to as u8,
                                    &color,
                                    &game_account.castling_rights,
                                )
                                .unwrap_or(true);

                                if !leaves_check {
                                    count += 1;
                                }
                            }
                        } else {
                            // Non-pawn piece move
                            let leaves_check = move_leaves_king_in_check(
                                board,
                                from as u8,
                                to as u8,
                                &color,
                                &game_account.castling_rights,
                            )
                            .unwrap_or(true);

                            if !leaves_check {
                                count += 1;
                            }
                        }
                    }
                }
            }
        }
    }

    count
}

/// Check for insufficient material
pub fn is_insufficient_material(board: &[u8; BOARD_SIZE]) -> Result<bool> {
    let mut white_pieces = Vec::new();
    let mut black_pieces = Vec::new();

    for &piece in board.iter() {
        if piece != 0 {
            let piece_type = get_piece_type(piece);
            let color = get_piece_color(piece);

            match color {
                PlayerColor::White => white_pieces.push(piece_type),
                PlayerColor::Black => black_pieces.push(piece_type),
            }
        }
    }

    // Remove kings from consideration
    white_pieces.retain(|&p| p != PieceType::King);
    black_pieces.retain(|&p| p != PieceType::King);

    // King vs King
    if white_pieces.is_empty() && black_pieces.is_empty() {
        return Ok(true);
    }

    // King and Bishop/Knight vs King
    if (white_pieces.len() == 1 && black_pieces.is_empty())
        || (black_pieces.len() == 1 && white_pieces.is_empty())
    {
        let piece = if !white_pieces.is_empty() {
            white_pieces[0]
        } else {
            black_pieces[0]
        };
        if matches!(piece, PieceType::Bishop | PieceType::Knight) {
            return Ok(true);
        }
    }

    Ok(false)
}

pub fn transfer_tokens<'info>(
    from: &InterfaceAccount<'info, TokenAccount>,
    to: &InterfaceAccount<'info, TokenAccount>,
    amount: &u64,
    mint: &InterfaceAccount<'info, Mint>,
    authority: &Signer<'info>,
    token_program: &Interface<'info, TokenInterface>,
) -> Result<()> {
    let transfer_accounts = TransferChecked {
        from: from.to_account_info(),
        mint: mint.to_account_info(),
        to: to.to_account_info(),
        authority: authority.to_account_info(),
    };

    let cpi_context = CpiContext::new(token_program.to_account_info(), transfer_accounts);

    transfer_checked(cpi_context, *amount, mint.decimals)
}

pub fn transfer_from_user<'a, 'c: 'info, 'info>(
    authority: &'a Signer<'info>,
    token_mint: &'a InterfaceAccount<'info, Mint>,
    token_owner_account: &'a InterfaceAccount<'info, TokenAccount>,
    destination_token_account: &'a InterfaceAccount<'info, TokenAccount>,
    token_program: &'a Interface<'info, TokenInterface>,
    amount: u64,
) -> Result<()> {
    let destination_account = destination_token_account.to_account_info();

    let instruction = spl_token_2022::instruction::transfer_checked(
        token_program.key,
        &token_owner_account.key(),
        &token_mint.key(),
        destination_account.key,
        authority.key,
        &[],
        amount,
        token_mint.decimals,
    )?;

    let account_infos = vec![
        token_owner_account.to_account_info(),
        token_mint.to_account_info(),
        destination_account.to_account_info(),
        authority.to_account_info(),
    ];

    invoke_signed(&instruction, &account_infos, &[])?;

    Ok(())
}

pub fn transfer_from_pool<'c: 'info, 'info>(
    pool_authority: AccountInfo<'info>,
    token_mint: &InterfaceAccount<'info, Mint>,
    token_vault: &InterfaceAccount<'info, TokenAccount>,
    token_owner_account: &InterfaceAccount<'info, TokenAccount>,
    token_program: &Interface<'info, TokenInterface>,
    amount: u64,
    bump: u8,
) -> Result<()> {
    let signer_seeds = game_authority_seeds!(bump);

    let instruction = spl_token_2022::instruction::transfer_checked(
        token_program.key,
        &token_vault.key(),
        &token_mint.key(),
        &token_owner_account.key(),
        &pool_authority.key(),
        &[],
        amount,
        token_mint.decimals,
    )?;

    let account_infos = vec![
        token_vault.to_account_info(),
        token_mint.to_account_info(),
        token_owner_account.to_account_info(),
        pool_authority.to_account_info(),
    ];

    invoke_signed(&instruction, &account_infos, &[&signer_seeds[..]])?;

    Ok(())
}
