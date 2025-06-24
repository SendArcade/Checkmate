use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::{anchor::commit, ephem::commit_and_undelegate_accounts};

use crate::{
    error::ChessError, utils, GameAccount, GameStatus, LastMove, PieceType, PlayerColor, GAME_SEED,
};

#[commit]
#[derive(Accounts)]
pub struct MakeMove<'info> {
    #[account(mut)]
    pub player: Signer<'info>,

    #[account(
        mut,
        seeds = [
            GAME_SEED,
            game_account.game_id.to_le_bytes().as_ref()
        ],
        bump = game_account.bump,
        constraint = game_account.game_status == GameStatus::InProgress @ ChessError::GameNotActive,
        constraint = game_account.is_player(&player.key()) @ ChessError::NotGamePlayer
    )]
    pub game_account: Account<'info, GameAccount>,
    // #[account(
    //     mut,
    //     seeds = [
    //         MOVE_HISTORY_SEED,
    //         game_account.key().as_ref()
    //     ],
    //     bump = move_history.history_bump
    // )]
    // pub move_history: Account<'info, MoveHistory>,
}

impl<'info> MakeMove<'info> {
    pub fn validate(&self, from_square: u8, to_square: u8) -> Result<()> {
        require!(from_square < 64, ChessError::InvalidSquare);
        require!(to_square < 64, ChessError::InvalidSquare);
        require!(from_square != to_square, ChessError::InvalidMove);

        // Check time limits if applicable
        let game_account = &self.game_account;
        let player_color = game_account.get_player_color(&self.player.key()).unwrap();

        if let (Some(time_limit), Some(last_move_time)) = (
            game_account.get_time_limit_for_player(player_color.clone()),
            game_account.last_move_at,
        ) {
            let current_time = Clock::get()?.unix_timestamp;
            let time_used = match player_color {
                PlayerColor::White => game_account.time_used_white,
                PlayerColor::Black => game_account.time_used_black,
            };

            let elapsed_this_move = (current_time - last_move_time) as u32;
            let total_time_used = time_used + elapsed_this_move;

            require!(total_time_used <= time_limit, ChessError::TimeExpired);
        }

        Ok(())
    }
}

pub fn handler(
    ctx: Context<MakeMove>,
    from_square: u8,
    to_square: u8,
    promotion_piece: Option<PieceType>,
) -> Result<()> {
    ctx.accounts.validate(from_square, to_square)?;

    let game_account = &mut ctx.accounts.game_account;
    // let move_history = &mut ctx.accounts.move_history;
    let player = &ctx.accounts.player;
    let clock = Clock::get()?;

    // Validate it's the player's turn
    require!(
        game_account.is_player_turn(&player.key()),
        ChessError::NotPlayerTurn
    );

    // Validate game is in progress
    require!(
        game_account.game_status == GameStatus::InProgress,
        ChessError::GameNotActive
    );

    // Get the piece being moved
    let piece_at_from = game_account.get_piece_at(from_square);
    require!(piece_at_from != 0, ChessError::NoPieceAtSquare);

    let piece_type = utils::get_piece_type(piece_at_from);
    let piece_color = utils::get_piece_color(piece_at_from);

    // Ensure player is moving their own piece
    let player_color = game_account.get_player_color(&player.key()).unwrap();
    require!(piece_color == player_color, ChessError::NotYourPiece);

    // Validate the chess move is legal
    let captured_piece = game_account.get_piece_at(to_square);
    let captured_piece_type = if captured_piece != 0 {
        Some(utils::get_piece_type(captured_piece))
    } else {
        None
    };

    // Perform move validation
    require!(
        utils::is_valid_chess_move(
            &game_account.board_state,
            from_square,
            to_square,
            piece_type,
            &game_account.castling_rights,
            game_account.en_passant_square,
            promotion_piece.clone()
        )?,
        ChessError::InvalidMove
    );

    // Check if move leaves king in check (not allowed)
    require!(
        !utils::move_leaves_king_in_check(
            &game_account.board_state,
            from_square,
            to_square,
            &player_color,
            &game_account.castling_rights
        )?,
        ChessError::MoveExposesKing
    );

    // Calculate time taken for this move
    let time_taken = if let Some(last_move_time) = game_account.last_move_at {
        (clock.unix_timestamp - last_move_time) as u32
    } else {
        0
    };

    // Update time used by current player
    match player_color {
        PlayerColor::White => {
            game_account.time_used_white += time_taken;
            // Add time increment if applicable
            if let Some(increment) = game_account.get_time_increment() {
                game_account.time_used_white =
                    game_account.time_used_white.saturating_sub(increment);
            }
        }
        PlayerColor::Black => {
            game_account.time_used_black += time_taken;
            if let Some(increment) = game_account.get_time_increment() {
                game_account.time_used_black =
                    game_account.time_used_black.saturating_sub(increment);
            }
        }
    }

    // Determine special move type
    let special_move = utils::determine_special_move(
        &game_account.board_state,
        from_square,
        to_square,
        piece_type,
        &game_account.castling_rights,
        game_account.en_passant_square,
        // promotion_piece.clone(),
    );

    // Apply the move to the board
    utils::apply_move_to_board(
        &mut game_account.board_state,
        from_square,
        to_square,
        piece_at_from,
        special_move.clone(),
        promotion_piece.clone(),
    )?;

    // Update castling rights
    utils::update_castling_rights_after_move(
        &mut game_account.castling_rights,
        from_square,
        to_square,
        piece_type,
    );

    // Update en passant square
    game_account.en_passant_square =
        utils::calculate_en_passant_square(from_square, to_square, piece_type);

    // Update king positions if king moved
    if piece_type == PieceType::King {
        match player_color {
            PlayerColor::White => game_account.king_white_square = to_square,
            PlayerColor::Black => game_account.king_black_square = to_square,
        }
    }

    // Update game state
    game_account.move_count += 1;
    game_account.last_move_at = Some(clock.unix_timestamp);

    // Update halfmove clock (for 50-move rule)
    if piece_type == PieceType::Pawn || captured_piece_type.is_some() {
        game_account.halfmove_clock = 0;
    } else {
        game_account.halfmove_clock += 1;
    }

    // Update fullmove number (increments after black's move)
    if player_color == PlayerColor::Black {
        game_account.fullmove_number += 1;
    }

    // Store the last move
    game_account.last_move = Some(LastMove {
        from_square,
        to_square,
        piece_moved: piece_at_from,
        captured_piece: if captured_piece != 0 {
            Some(captured_piece)
        } else {
            None
        },
        special_move: special_move.clone(),
    });

    // Create move record for history
    // let chess_move = ChessMove {
    //     from_square,
    //     to_square,
    //     piece_moved: piece_type,
    //     captured_piece: captured_piece_type,
    //     promotion_piece: promotion_piece.clone(),
    //     special_move: special_move.clone(),
    //     timestamp: clock.unix_timestamp,
    //     move_notation: utils::move_to_algebraic_notation(
    //         from_square,
    //         to_square,
    //         piece_type,
    //         captured_piece_type,
    //         special_move,
    //         promotion_piece,
    //     ),
    //     time_taken,
    // };

    // Add to move history
    // move_history.moves.push(chess_move.clone());

    // Update PGN notation
    // utils::update_pgn_notation(
    //     &mut move_history.pgn_notation,
    //     &chess_move,
    //     game_account.fullmove_number,
    // );

    // Switch turns
    game_account.switch_turn();

    // Check for game end conditions
    let game_over = utils::check_game_end_conditions(game_account)?;

    if game_over {
        game_account.finished_at = Some(clock.unix_timestamp);
        msg!("Game ended: {:?}", &game_account.game_result);

        game_account.exit(&crate::ID)?;

        commit_and_undelegate_accounts(
            &ctx.accounts.player,
            vec![&game_account.to_account_info()],
            &ctx.accounts.magic_context,
            &ctx.accounts.magic_program,
        )?;

        msg!("commit_and_undelegate_accounts called successfully");

        return Ok(());
    }

    msg!(
        "Move made: {} -> {} by {:?}",
        utils::square_to_notation(from_square),
        utils::square_to_notation(to_square),
        player_color
    );

    Ok(())
}
