use anchor_lang::prelude::*;

#[error_code]
pub enum ChessError {
    #[msg("Invalid admin")]
    InvalidAdmin,

    #[msg("Invalid time control")]
    InvalidTimeControl,

    #[msg("Entry fee is too low")]
    EntryFeeTooLow,

    #[msg("Insufficient funds to create game")]
    InsufficientFunds,

    #[msg("Game is not in waiting state")]
    GameNotWaiting,

    #[msg("Player is not part of this game")]
    NotGamePlayer,

    #[msg("Game is not active")]
    GameNotActive,

    #[msg("Not player's turn")]
    NotPlayerTurn,

    #[msg("Invalid move")]
    InvalidMove,

    #[msg("Game already finished")]
    GameAlreadyFinished,

    #[msg("Player already deposited")]
    PlayerAlreadyDeposited,

    #[msg("Entry fee required")]
    EntryFeeRequired,

    #[msg("Unauthorized action")]
    Unauthorized,

    #[msg("Invalid game state")]
    InvalidGameState,

    #[msg("Time limit exceeded")]
    TimeExpired,

    #[msg("Invalid piece promotion")]
    InvalidPromotion,

    #[msg("King in check")]
    KingInCheck,

    #[msg("Move would leave king in check")]
    MoveExposesKing,

    #[msg("Draw offer not pending")]
    NoDrawOffer,

    #[msg("Cannot offer draw")]
    CannotOfferDraw,

    #[msg("Cannot join your own game")]
    CannotJoinOwnGame,

    #[msg("Game is already full")]
    GameAlreadyFull,

    #[msg("Invalid square")]
    InvalidSquare,

    #[msg("No piece at source square")]
    NoPieceAtSquare,

    #[msg("Not your piece")]
    NotYourPiece,

    #[msg("Promotion required")]
    PromotionRequired,

    #[msg("King not found")]
    KingNotFound,

    #[msg("Game is not finished yet")]
    GameNotFinished,

    #[msg("Winnings have already been distributed")]
    WinningsAlreadyDistributed,

    #[msg("No funds available to distribute")]
    NoFundsToDistribute,

    #[msg("No winner has been determined")]
    NoWinnerDetermined,

    #[msg("Invalid game result for distribution")]
    InvalidGameResult,

    #[msg("Player is already claiming winnings")]
    Claiming,

    #[msg("Player has already claimed winnings")]
    AlreadyClaimed,

    #[msg("Draw offers are not allowed in this game")]
    DrawOffersNotAllowed,

    #[msg("Draw offer already pending")]
    DrawOfferAlreadyPending,

    #[msg("No draw offer pending")]
    NoDrawOfferPending,

    #[msg("Cannot accept your own draw offer")]
    CannotAcceptOwnDrawOffer,

    #[msg("Cannot reject your own draw offer")]
    CannotRejectOwnDrawOffer,

    #[msg("Only the player who didn't offer can accept/reject")]
    NotDrawOfferRecipient,

    #[msg("Invalid piece type")]
    InvalidPieceType,

    #[msg("Too many moves made in this game")]
    TooManyMoves,
}
