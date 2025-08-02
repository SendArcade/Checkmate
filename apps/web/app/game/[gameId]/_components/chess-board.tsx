"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import {
  ChessUtils,
  GameAccount,
  PlayerColor,
  GameStatus,
  PieceType,
  LegalMove,
} from "@/lib/sdk";
import { useSdk } from "@/hooks/use-sdk";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { AlertTriangle, Crown, Shield, Clock } from "lucide-react";
import { isSome } from "@solana/kit";

interface ChessBoardProps {
  gameData: GameAccount;
  onMoveComplete?: (success: boolean, error?: string) => void;
  disabled?: boolean;
}

interface ParsedSquare {
  index: number;
  piece: number;
  pieceType: PieceType;
  pieceColor: PlayerColor | null;
  symbol: string;
  notation: string;
}

interface MoveValidationResult {
  isLegal: boolean;
  reason?:
    | "KING_IN_CHECK"
    | "MOVE_EXPOSES_KING"
    | "PINNED_PIECE"
    | "INVALID_MOVE"
    | "NOT_YOUR_TURN";
  description?: string;
}

interface MoveHint {
  show: boolean;
  message: string;
  type: "error" | "warning" | "info";
  position: { x: number; y: number };
}

export default function ChessBoard({
  gameData,
  onMoveComplete,
  disabled = false,
}: ChessBoardProps) {
  const { isConnected, gameWallet } = useGameWallet();
  const { sdk } = useSdk();

  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [legalMoves, setLegalMoves] = useState<LegalMove[]>([]);
  const [illegalMoves, setIllegalMoves] = useState<Set<number>>(new Set());
  const [isProcessingMove, setIsProcessingMove] = useState(false);
  const [highlightedSquares, setHighlightedSquares] = useState<Set<number>>(
    new Set()
  );
  const [kingInCheck, setKingInCheck] = useState<{
    white: boolean;
    black: boolean;
  }>({ white: false, black: false });
  const [moveHint, setMoveHint] = useState<MoveHint>({
    show: false,
    message: "",
    type: "info",
    position: { x: 0, y: 0 },
  });
  const [hoveredSquare, setHoveredSquare] = useState<number | null>(null);
  const [lastMoveError, setLastMoveError] = useState<string>("");

  const utils = useMemo(() => new ChessUtils(), []);

  // Parse the board state from the smart contract
  const parsedBoard = useMemo((): ParsedSquare[] => {
    const squares: ParsedSquare[] = [];

    for (let i = 0; i < 64; i++) {
      const pieceByte = Array.from(gameData.boardState)[i]!;
      squares.push({
        index: i,
        piece: pieceByte,
        pieceType: utils.getPieceType(pieceByte),
        pieceColor: utils.getPieceColor(pieceByte),
        symbol: utils.getPieceSymbol(pieceByte),
        notation: utils.indexToSquare(i),
      });
    }

    return squares;
  }, [gameData.boardState, utils]);

  // console.log("parsedBoard", parsedBoard);

  // Check if current user can make moves
  const canUserMove = useMemo(() => {
    if (
      disabled ||
      gameData.gameStatus !== GameStatus.InProgress ||
      !gameWallet
    )
      return false;

    const isUserWhite = gameData.playerWhite === gameWallet.address;
    const isUserBlack =
      isSome(gameData.playerBlack) &&
      gameData.playerBlack.value === gameWallet.address;

    if (!isUserWhite && !isUserBlack) return false;

    const userColor = isUserWhite ? PlayerColor.White : PlayerColor.Black;
    return gameData.currentTurn === userColor;
  }, [gameData, gameWallet, disabled]);

  // Get current player's color
  const currentPlayerColor = useMemo(() => {
    if (!gameWallet) return null;

    const isUserWhite = gameData.playerWhite === gameWallet.address;

    const isUserBlack =
      isSome(gameData.playerBlack) &&
      gameData.playerBlack.value === gameWallet.address;

    if (isUserWhite) return PlayerColor.White;
    if (isUserBlack) return PlayerColor.Black;
    return null;
  }, [gameData, gameWallet]);

  // Check if kings are in check
  const checkKingStatus = useCallback(() => {
    try {
      const whiteKingSquare = gameData.kingWhiteSquare;
      const blackKingSquare = gameData.kingBlackSquare;

      // You would need to implement these methods in your ChessUtils
      const whiteInCheck =
        utils.isSquareUnderAttack?.(
          gameData.boardState as unknown as number[],
          whiteKingSquare,
          PlayerColor.Black
        ) || false;

      const blackInCheck =
        utils.isSquareUnderAttack?.(
          gameData.boardState as unknown as number[],
          blackKingSquare,
          PlayerColor.White
        ) || false;

      setKingInCheck({ white: whiteInCheck, black: blackInCheck });
    } catch (error) {
      console.error("Error checking king status:", error);
      setKingInCheck({ white: false, black: false });
    }
  }, [gameData, utils]);

  // Validate a potential move
  const validateMove = useCallback(
    (from: number, to: number): MoveValidationResult => {
      if (typeof currentPlayerColor !== "number") {
        return {
          isLegal: false,
          reason: "NOT_YOUR_TURN",
          description: "You are not a player in this game",
        };
      }

      const fromSquare = parsedBoard[from]!;
      const toSquare = parsedBoard[to]!;

      // Check if there's a piece to move
      if (fromSquare.piece === 0) {
        return {
          isLegal: false,
          reason: "INVALID_MOVE",
          description: "No piece at source square",
        };
      }

      // Check if it's the player's piece
      if (fromSquare.pieceColor !== currentPlayerColor) {
        return {
          isLegal: false,
          reason: "INVALID_MOVE",
          description: "Not your piece",
        };
      }

      // Check if it's a legal move according to chess rules
      const legalMove = legalMoves.find(
        (move) => move.from === from && move.to === to
      );
      if (!legalMove) {
        // Try to determine specific reason
        if (
          utils.moveLeavesKingInCheck?.(
            gameData.boardState as unknown as number[],
            from,
            to,
            currentPlayerColor
          )
        ) {
          return {
            isLegal: false,
            reason: "MOVE_EXPOSES_KING",
            description: "This move would expose your king to check",
          };
        }
        return {
          isLegal: false,
          reason: "INVALID_MOVE",
          description: "Invalid move according to chess rules",
        };
      }

      return { isLegal: true };
    },
    [currentPlayerColor, parsedBoard, legalMoves, gameData, utils]
  );

  // Get legal and illegal moves for selected square
  useEffect(() => {
    if (selectedSquare === null) {
      setLegalMoves([]);
      setIllegalMoves(new Set());
      setHighlightedSquares(new Set());
      return;
    }

    try {
      const moves = utils.getLegalMoves(
        gameData.boardState as unknown as number[],
        gameData.currentTurn,
        gameData.castlingRights,
        isSome(gameData.enPassantSquare)
          ? gameData.enPassantSquare.value
          : undefined,
        selectedSquare
      );

      setLegalMoves(moves);
      setHighlightedSquares(new Set(moves.map((move) => move.to)));

      // Calculate illegal moves that would expose king
      if (currentPlayerColor) {
        const fromSquare = parsedBoard[selectedSquare]!;
        if (
          fromSquare.piece !== 0 &&
          fromSquare.pieceColor === currentPlayerColor
        ) {
          const allPossibleMoves =
            utils.generatePossibleMoves?.(
              gameData.boardState as unknown as number[],
              selectedSquare
            ) || [];
          const illegalMoveSquares = allPossibleMoves.filter((to) => {
            return utils.moveLeavesKingInCheck?.(
              gameData.boardState as unknown as number[],
              selectedSquare,
              to,
              currentPlayerColor
            );
          });
          setIllegalMoves(new Set(illegalMoveSquares));
        }
      }
    } catch (error) {
      console.error("Error getting legal moves:", error);
      setLegalMoves([]);
      setIllegalMoves(new Set());
      setHighlightedSquares(new Set());
    }
  }, [selectedSquare, gameData, utils, currentPlayerColor, parsedBoard]);

  // Check king status on board changes
  useEffect(() => {
    checkKingStatus();
  }, [checkKingStatus]);

  // Show move hint
  const showMoveHint = useCallback(
    (
      message: string,
      type: "error" | "warning" | "info",
      event?: React.MouseEvent
    ) => {
      const position = event
        ? { x: event.clientX, y: event.clientY }
        : { x: 0, y: 0 };
      setMoveHint({ show: true, message, type, position });
      setTimeout(() => setMoveHint((prev) => ({ ...prev, show: false })), 3000);
    },
    []
  );

  // Handle square click
  const handleSquareClick = async (
    squareIndex: number,
    event?: React.MouseEvent
  ) => {
    if (!canUserMove || isProcessingMove) return;

    const square = parsedBoard[squareIndex]!;

    // Clear previous error
    setLastMoveError("");

    // If no square is selected
    if (selectedSquare === null) {
      // Only select if there's a piece that belongs to current player
      if (square.piece !== 0 && square.pieceColor === gameData.currentTurn) {
        setSelectedSquare(squareIndex);
      } else if (square.piece !== 0) {
        showMoveHint("That's not your piece!", "error", event);
      }
      return;
    }

    // If clicking the same square, deselect
    if (selectedSquare === squareIndex) {
      setSelectedSquare(null);
      return;
    }

    // If clicking another piece of the same color, select it instead
    if (square.piece !== 0 && square.pieceColor === gameData.currentTurn) {
      setSelectedSquare(squareIndex);
      return;
    }

    // Validate the move
    const validation = validateMove(selectedSquare, squareIndex);

    if (!validation.isLegal) {
      setLastMoveError(validation.description || "Invalid move");

      // Show specific error message
      switch (validation.reason) {
        case "MOVE_EXPOSES_KING":
          showMoveHint(
            "⚠️ This move would expose your king to check!",
            "error",
            event
          );
          break;
        case "KING_IN_CHECK":
          showMoveHint(
            "⚠️ Your king is in check! You must move out of check.",
            "error",
            event
          );
          break;
        case "PINNED_PIECE":
          showMoveHint(
            "⚠️ This piece is pinned and cannot move.",
            "warning",
            event
          );
          break;
        default:
          showMoveHint(
            validation.description || "⚠️ Invalid move",
            "error",
            event
          );
      }

      // Don't deselect immediately, let user see the error
      setTimeout(() => setSelectedSquare(null), 1500);
      return;
    }

    // Legal move - execute it
    await makeMove(selectedSquare, squareIndex);
  };

  // Handle square hover for move preview
  const handleSquareHover = useCallback(
    (squareIndex: number | null) => {
      setHoveredSquare(squareIndex);

      if (
        squareIndex !== null &&
        selectedSquare !== null &&
        squareIndex !== selectedSquare
      ) {
        const validation = validateMove(selectedSquare, squareIndex);
        if (!validation.isLegal && validation.reason === "MOVE_EXPOSES_KING") {
          // Could show preview hint here
        }
      }
    },
    [selectedSquare, validateMove]
  );

  // Make a move via the SDK
  const makeMove = async (fromSquare: number, toSquare: number) => {
    if (!canUserMove || isProcessingMove || !isConnected || !gameWallet) return;

    setIsProcessingMove(true);
    setLastMoveError("");

    try {
      // Find the specific move to check for promotion
      const move = legalMoves.find(
        (m) => m.from === fromSquare && m.to === toSquare
      );

      const moveParams = {
        gameId: Number(gameData.gameId),
        fromSquare,
        toSquare,
        promotionPiece: move?.promotion || undefined,
      };

      const result = await sdk.makeMove(moveParams);
      
      if (result.success) {
        toast.success(
          <a
            href={`https://explorer.solana.com/tx/${result.signature}?cluster=custom&customUrl=https://devnet.magicblock.app`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            {`Move made: ${utils.indexToSquare(
              fromSquare
            )} → ${utils.indexToSquare(toSquare)}`}
          </a>
        );
        setSelectedSquare(null);
        onMoveComplete?.(true);
      } else {
        const errorMessage = result.error || "Unknown error";
        setLastMoveError(errorMessage);
        toast.error(`Move failed: ${errorMessage}`);
        onMoveComplete?.(false, result.error);
      }
    } catch (error: any) {
      console.error("Error making move:", error);
      const errorMessage = error.message || "Unknown error";
      setLastMoveError(errorMessage);

      // Parse specific error messages
      if (errorMessage.includes("MoveExposesKing")) {
        toast.error("❌ Invalid move: This would expose your king to check!");
      } else if (errorMessage.includes("NotPlayerTurn")) {
        toast.error("❌ It's not your turn!");
      } else if (errorMessage.includes("InvalidMove")) {
        toast.error("❌ Invalid chess move!");
      } else {
        toast.error(`❌ Move failed: ${errorMessage}`);
      }

      onMoveComplete?.(false, errorMessage);
    } finally {
      console.log("JJJ make move finally");
      setIsProcessingMove(false);
    }
  };

  // Get square styling
  const getSquareClasses = (
    squareIndex: number,
    square: ParsedSquare
  ): string => {
    const baseClasses =
      "aspect-square flex items-center justify-center cursor-pointer text-4xl sm:text-5xl transition-all duration-200 relative";

    // Board coloring
    const isLight = utils.isLightSquare(squareIndex);
    const colorClasses = isLight ? "bg-amber-100" : "bg-amber-800";

    // Selection and highlighting
    const isSelected = selectedSquare === squareIndex;
    const isHighlighted = highlightedSquares.has(squareIndex);
    const isIllegalMove = illegalMoves.has(squareIndex);
    const isHovered = hoveredSquare === squareIndex;
    const hasLastMove =
      isSome(gameData.lastMove) &&
      (gameData.lastMove.value.fromSquare === squareIndex ||
        gameData.lastMove.value.toSquare === squareIndex);

    // King in check highlighting
    const isKingInCheck =
      square.pieceType === PieceType.King &&
      ((square.pieceColor === PlayerColor.White && kingInCheck.white) ||
        (square.pieceColor === PlayerColor.Black && kingInCheck.black));

    let overlayClasses = "";
    if (isSelected) {
      overlayClasses += " ring-4 ring-blue-500 ring-inset z-10";
    }
    if (isHighlighted) {
      overlayClasses += " ring-2 ring-green-500 ring-inset";
    }
    if (isIllegalMove) {
      overlayClasses += " ring-2 ring-red-500 ring-inset";
    }
    if (hasLastMove) {
      overlayClasses += " bg-yellow-400 bg-opacity-30";
    }
    if (isKingInCheck) {
      overlayClasses += " bg-red-500 bg-opacity-40 animate-pulse";
    }
    if (
      isHovered &&
      selectedSquare !== null &&
      squareIndex !== selectedSquare
    ) {
      overlayClasses += " brightness-110";
    }

    // Interaction states
    let interactionClasses = "";
    if (canUserMove && !isProcessingMove) {
      if (square.piece !== 0 && square.pieceColor === gameData.currentTurn) {
        interactionClasses = " hover:brightness-110 hover:scale-105";
      } else if (isHighlighted) {
        interactionClasses = " hover:brightness-110";
      }
    }

    // Disabled state
    if (!canUserMove || isProcessingMove) {
      interactionClasses += " opacity-75";
    }

    return `${baseClasses} ${colorClasses} ${overlayClasses} ${interactionClasses}`;
  };

  // Get piece styling
  const getPieceClasses = (square: ParsedSquare): string => {
    const baseClasses = "select-none transition-transform duration-200";
    const colorClasses =
      square.pieceColor === PlayerColor.White
        ? "text-white drop-shadow-lg"
        : "text-black";

    const isSelected = selectedSquare === square.index;
    const scaleClasses = isSelected ? "scale-110" : "hover:scale-105";

    return `${baseClasses} ${colorClasses} ${scaleClasses}`;
  };

  // Render the board from white's perspective (rank 8 at top, rank 1 at bottom)
  const renderBoard = () => {
    const rows = [];

    for (let rank = 7; rank >= 0; rank--) {
      const squares = [];

      for (let file = 0; file < 8; file++) {
        const squareIndex = rank * 8 + file;
        const square = parsedBoard[squareIndex]!;
        const isHighlighted = highlightedSquares.has(squareIndex);
        const isIllegalMove = illegalMoves.has(squareIndex);

        squares.push(
          <div
            key={squareIndex}
            className={getSquareClasses(squareIndex, square)}
            onClick={(e) => handleSquareClick(squareIndex, e)}
            onMouseEnter={() => handleSquareHover(squareIndex)}
            onMouseLeave={() => handleSquareHover(null)}
          >
            {/* Piece */}
            {square.piece !== 0 && (
              <span
                className={getPieceClasses(square)}
                style={{
                  filter:
                    square.pieceColor === PlayerColor.White
                      ? "drop-shadow(1px 1px 2px rgba(0,0,0,0.8))"
                      : "drop-shadow(1px 1px 2px rgba(255,255,255,0.3))",
                }}
              >
                {square.symbol}
              </span>
            )}

            {/* Legal move indicators */}
            {isHighlighted && !square.piece && (
              <div className="w-4 h-4 bg-green-500 rounded-full opacity-60" />
            )}

            {isHighlighted && square.piece !== 0 && (
              <div className="absolute inset-0 border-4 border-green-500 rounded-full opacity-60" />
            )}

            {/* Illegal move indicators */}
            {isIllegalMove && (
              <div className="absolute top-1 right-1">
                <AlertTriangle className="w-4 h-4 text-red-500" />
              </div>
            )}

            {/* King in check indicator */}
            {square.pieceType === PieceType.King &&
              ((square.pieceColor === PlayerColor.White && kingInCheck.white) ||
                (square.pieceColor === PlayerColor.Black &&
                  kingInCheck.black)) && (
                <div className="absolute top-1 left-1">
                  <AlertTriangle className="w-4 h-4 text-red-600 animate-pulse" />
                </div>
              )}

            {/* Square coordinates */}
            <div className="absolute bottom-0 right-0 text-xs text-slate-500 opacity-30 pointer-events-none">
              {square.notation}
            </div>

            {/* Processing overlay */}
            {isProcessingMove && selectedSquare === squareIndex && (
              <div className="absolute inset-0 bg-blue-500 bg-opacity-30 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>
        );
      }

      rows.push(
        <div key={rank} className="grid grid-cols-8 gap-0">
          {squares}
        </div>
      );
    }

    return rows;
  };

  return (
    <div className="aspect-square w-full max-w-2xl mx-auto relative">
      {/* Move Hint Tooltip */}
      {moveHint.show && (
        <div
          className={`fixed z-50 px-3 py-2 rounded-lg shadow-lg pointer-events-none transform -translate-x-1/2 -translate-y-full ${
            moveHint.type === "error"
              ? "bg-red-100 border border-red-400 text-red-800"
              : moveHint.type === "warning"
              ? "bg-yellow-100 border border-yellow-400 text-yellow-800"
              : "bg-blue-100 border border-blue-400 text-blue-800"
          }`}
          style={{
            left: moveHint.position.x,
            top: moveHint.position.y - 10,
          }}
        >
          <div className="flex items-center space-x-2 text-sm font-medium">
            <span>{moveHint.message}</span>
          </div>
        </div>
      )}

      {/* Error Display */}
      {lastMoveError && (
        <div className="mb-4 bg-red-100 border-l-4 border-red-500 text-red-700 p-3 rounded-r-lg">
          <div className="flex items-center">
            <AlertTriangle className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">{lastMoveError}</span>
          </div>
        </div>
      )}

      {/* Board */}
      <div className="border-2 border-slate-600 rounded-lg overflow-hidden">
        {renderBoard()}
      </div>

      {/* Game Status */}
      <div className="mt-4 text-center space-y-2">
        {/* Check warning */}
        {(kingInCheck.white || kingInCheck.black) && (
          <div className="flex items-center justify-center space-x-2 px-4 py-2 bg-red-100 border border-red-400 text-red-800 rounded-lg">
            <Crown className="w-4 h-4" />
            <span className="font-medium">
              {kingInCheck.white &&
                gameData.currentTurn === PlayerColor.White &&
                "Your king is in check!"}
              {kingInCheck.black &&
                gameData.currentTurn === PlayerColor.Black &&
                "Your king is in check!"}
              {kingInCheck.white &&
                gameData.currentTurn === PlayerColor.Black &&
                "White king is in check"}
              {kingInCheck.black &&
                gameData.currentTurn === PlayerColor.White &&
                "Black king is in check"}
            </span>
          </div>
        )}

        {/* Turn indicator */}
        <div
          className={`inline-flex items-center px-4 py-2 rounded-full ${
            gameData.currentTurn === PlayerColor.White
              ? "bg-white text-black"
              : "bg-slate-800 text-white"
          }`}
        >
          <div className="w-3 h-3 rounded-full mr-2 bg-current opacity-60" />
          {gameData.currentTurn === PlayerColor.White ? "White" : "Black"} to
          move
        </div>

        {/* User status */}
        {gameData.gameStatus === GameStatus.InProgress && gameWallet && (
          <div className="text-sm text-slate-400">
            {canUserMove ? (
              <span className="text-green-400 flex items-center justify-center gap-1">
                <Shield className="w-4 h-4" />
                Your turn
              </span>
            ) : gameData.playerWhite === gameWallet.address ||
              (isSome(gameData.playerBlack) &&
                gameData.playerBlack.value === gameWallet.address) ? (
              <span className="flex items-center justify-center gap-1">
                <Clock className="w-4 h-4" />
                Waiting for opponent
              </span>
            ) : (
              <span>You are spectating</span>
            )}
          </div>
        )}

        {/* Game status */}
        {gameData.gameStatus !== GameStatus.InProgress && (
          <div className="text-sm">
            <span
              className={`px-2 py-1 rounded ${
                gameData.gameStatus === GameStatus.Finished
                  ? "bg-red-600 text-white"
                  : "bg-yellow-600 text-white"
              }`}
            >
              {gameData.gameStatus === GameStatus.WaitingForPlayer &&
                "Waiting for player"}
              {gameData.gameStatus === GameStatus.Finished &&
                `Game finished: ${gameData.gameResult}`}
              {gameData.gameStatus === GameStatus.Cancelled && "Game cancelled"}
              {gameData.gameStatus === GameStatus.TimedOut && "Game timed out"}
            </span>
          </div>
        )}

        {/* Processing indicator */}
        {isProcessingMove && (
          <div className="text-sm text-blue-400 flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            Processing move...
          </div>
        )}

        {/* Move legend */}
        {selectedSquare !== null &&
          (legalMoves.length > 0 || illegalMoves.size > 0) && (
            <div className="mt-3 text-xs text-slate-500 space-y-1">
              <div className="flex items-center justify-center gap-4">
                {legalMoves.length > 0 && (
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>Legal moves</span>
                  </div>
                )}
                {illegalMoves.size > 0 && (
                  <div className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-red-500" />
                    <span>Exposes king</span>
                  </div>
                )}
              </div>
            </div>
          )}
      </div>
    </div>
  );
}

// "use client";

// import { useState, useEffect, useMemo } from "react";
// import { PublicKey } from "@solana/web3.js";
// import { toast } from "sonner";
// import {
//   GameAccountData,
//   PlayerColor,
//   GameStatus,
//   PieceType,
//   LegalMove,
//   MakeMoveParams,
// } from "@/lib/sdk";
// import { ChessUtils } from "@/lib/sdk/utils";
// import { useWallet } from "@solana/wallet-adapter-react";
// import { useSdk } from "@/hooks/use-sdk";
// import { useGameWallet } from "@/hooks/use-game-wallet";

// interface ChessBoardProps {
//   gameData: GameAccountData;
//   onMoveComplete?: (success: boolean, error?: string) => void;
//   disabled?: boolean;
// }

// interface ParsedSquare {
//   index: number;
//   piece: number;
//   pieceType: PieceType;
//   pieceColor: PlayerColor | null;
//   symbol: string;
//   notation: string;
// }

// export default function ChessBoard({
//   gameData,
//   onMoveComplete,
//   disabled = false,
// }: ChessBoardProps) {
//   const { publicKey } = useWallet();
//   const { gameWallet } = useGameWallet();
//   const { sdk } = useSdk();

//   const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
//   const [legalMoves, setLegalMoves] = useState<LegalMove[]>([]);
//   const [isProcessingMove, setIsProcessingMove] = useState(false);
//   const [highlightedSquares, setHighlightedSquares] = useState<Set<number>>(
//     new Set()
//   );

//   const utils = useMemo(() => new ChessUtils(), []);

//   // Parse the board state from the smart contract
//   const parsedBoard = useMemo((): ParsedSquare[] => {
//     const squares: ParsedSquare[] = [];

//     for (let i = 0; i < 64; i++) {
//       const pieceByte = gameData.boardState[i];
//       squares.push({
//         index: i,
//         piece: pieceByte,
//         pieceType: utils.getPieceType(pieceByte),
//         pieceColor: utils.getPieceColor(pieceByte),
//         symbol: utils.getPieceSymbol(pieceByte),
//         notation: utils.indexToSquare(i),
//       });
//     }

//     return squares;
//   }, [gameData.boardState, utils]);

//   // Check if current user can make moves
//   const canUserMove = useMemo(() => {
//     if (
//       disabled ||
//       gameData.gameStatus !== GameStatus.InProgress ||
//       !gameWallet
//     )
//       return false;

//     const isUserWhite =
//       gameData.playerWhite.toBase58() === gameWallet.publicKey;
//     const isUserBlack =
//       gameData.playerBlack?.toBase58() === gameWallet.publicKey || false;

//     if (!isUserWhite && !isUserBlack) return false;

//     const userColor = isUserWhite ? PlayerColor.White : PlayerColor.Black;
//     return gameData.currentTurn === userColor;
//   }, [gameData, gameWallet, disabled]);

//   // Get legal moves for selected square
//   useEffect(() => {
//     if (selectedSquare === null) {
//       setLegalMoves([]);
//       setHighlightedSquares(new Set());
//       return;
//     }

//     try {
//       const moves = utils.getLegalMoves(
//         gameData.boardState,
//         gameData.currentTurn,
//         gameData.castlingRights,
//         gameData.enPassantSquare,
//         selectedSquare
//       );

//       setLegalMoves(moves);
//       setHighlightedSquares(new Set(moves.map((move) => move.to)));
//     } catch (error) {
//       console.error("Error getting legal moves:", error);
//       setLegalMoves([]);
//       setHighlightedSquares(new Set());
//     }
//   }, [selectedSquare, gameData, utils]);

//   // Handle square click
//   const handleSquareClick = async (squareIndex: number) => {
//     if (!canUserMove || isProcessingMove) return;

//     const square = parsedBoard[squareIndex];

//     // If no square is selected
//     if (selectedSquare === null) {
//       // Only select if there's a piece that belongs to current player
//       if (square.piece !== 0 && square.pieceColor === gameData.currentTurn) {
//         setSelectedSquare(squareIndex);
//       }
//       return;
//     }

//     // If clicking the same square, deselect
//     if (selectedSquare === squareIndex) {
//       setSelectedSquare(null);
//       return;
//     }

//     // If clicking another piece of the same color, select it instead
//     if (square.piece !== 0 && square.pieceColor === gameData.currentTurn) {
//       setSelectedSquare(squareIndex);
//       return;
//     }

//     // Check if this is a legal move
//     const isLegalMove = legalMoves.some((move) => move.to === squareIndex);

//     if (isLegalMove) {
//       await makeMove(selectedSquare, squareIndex);
//     } else {
//       // Invalid move, deselect
//       setSelectedSquare(null);
//     }
//   };

//   // Make a move via the SDK
//   const makeMove = async (fromSquare: number, toSquare: number) => {
//     if (!canUserMove || isProcessingMove || !publicKey || !gameWallet) return;

//     setIsProcessingMove(true);

//     try {
//       // Find the specific move to check for promotion
//       const move = legalMoves.find(
//         (m) => m.from === fromSquare && m.to === toSquare
//       );

//       const moveParams: MakeMoveParams = {
//         gameId: gameData.gameId,
//         fromSquare,
//         toSquare,
//         promotionPiece: move?.promotion || undefined,
//       };

//       const result = await sdk.makeMove(moveParams, true);

//       if (result.success) {
//         toast.success(
//           <a
//             href={`https://explorer.solana.com/tx/${result.signature}?cluster=custom&customUrl=https://devnet.magicblock.app`}
//             target="_blank"
//             rel="noopener noreferrer"
//             className="underline"
//           >
//             {`Move made: ${utils.indexToSquare(
//               fromSquare
//             )} → ${utils.indexToSquare(toSquare)}`}
//           </a>
//         );
//         setSelectedSquare(null);
//         onMoveComplete?.(true);
//       } else {
//         toast.error(`Move failed: ${result.error}`);
//         onMoveComplete?.(false, result.error);
//       }
//     } catch (error: any) {
//       console.error("Error making move:", error);
//       toast.error(`Move failed: ${error.message || "Unknown error"}`);
//       onMoveComplete?.(false, error.message);
//     } finally {
//       setIsProcessingMove(false);
//     }
//   };

//   // Get square styling
//   const getSquareClasses = (
//     squareIndex: number,
//     square: ParsedSquare
//   ): string => {
//     const baseClasses =
//       "aspect-square flex items-center justify-center cursor-pointer text-4xl sm:text-5xl transition-all duration-200 relative";

//     // Board coloring
//     const isLight = utils.isLightSquare(squareIndex);
//     const colorClasses = isLight ? "bg-amber-100" : "bg-amber-800";

//     // Selection and highlighting
//     const isSelected = selectedSquare === squareIndex;
//     const isHighlighted = highlightedSquares.has(squareIndex);
//     const hasLastMove =
//       gameData.lastMove &&
//       (gameData.lastMove.fromSquare === squareIndex ||
//         gameData.lastMove.toSquare === squareIndex);

//     let overlayClasses = "";
//     if (isSelected) {
//       overlayClasses += " ring-4 ring-blue-500 ring-inset";
//     }
//     if (isHighlighted) {
//       overlayClasses += " ring-2 ring-green-500 ring-inset";
//     }
//     if (hasLastMove) {
//       overlayClasses += " bg-yellow-400 bg-opacity-30";
//     }

//     // Interaction states
//     let interactionClasses = "";
//     if (canUserMove && !isProcessingMove) {
//       if (square.piece !== 0 && square.pieceColor === gameData.currentTurn) {
//         interactionClasses = " hover:brightness-110 hover:scale-105";
//       } else if (isHighlighted) {
//         interactionClasses = " hover:brightness-110";
//       }
//     }

//     // Disabled state
//     if (!canUserMove || isProcessingMove) {
//       interactionClasses += " opacity-75";
//     }

//     return `${baseClasses} ${colorClasses} ${overlayClasses} ${interactionClasses}`;
//   };

//   // Get piece styling
//   const getPieceClasses = (square: ParsedSquare): string => {
//     const baseClasses = "select-none transition-transform duration-200";
//     const colorClasses =
//       square.pieceColor === PlayerColor.White
//         ? "text-white drop-shadow-lg"
//         : "text-black";

//     const isSelected = selectedSquare === square.index;
//     const scaleClasses = isSelected ? "scale-110" : "hover:scale-105";

//     return `${baseClasses} ${colorClasses} ${scaleClasses}`;
//   };

//   // Render the board from white's perspective (rank 8 at top, rank 1 at bottom)
//   const renderBoard = () => {
//     const rows = [];

//     for (let rank = 7; rank >= 0; rank--) {
//       const squares = [];

//       for (let file = 0; file < 8; file++) {
//         const squareIndex = rank * 8 + file;
//         const square = parsedBoard[squareIndex];
//         const isHighlighted = highlightedSquares.has(squareIndex);

//         squares.push(
//           <div
//             key={squareIndex}
//             className={getSquareClasses(squareIndex, square)}
//             onClick={() => handleSquareClick(squareIndex)}
//           >
//             {/* Piece */}
//             {square.piece !== 0 && (
//               <span
//                 className={getPieceClasses(square)}
//                 style={{
//                   filter:
//                     square.pieceColor === PlayerColor.White
//                       ? "drop-shadow(1px 1px 2px rgba(0,0,0,0.8))"
//                       : "drop-shadow(1px 1px 2px rgba(255,255,255,0.3))",
//                 }}
//               >
//                 {square.symbol}
//               </span>
//             )}

//             {/* Legal move indicators */}
//             {isHighlighted && !square.piece && (
//               <div className="w-4 h-4 bg-green-500 rounded-full opacity-60" />
//             )}

//             {isHighlighted && square.piece !== 0 && (
//               <div className="absolute inset-0 border-4 border-green-500 rounded-full opacity-60" />
//             )}

//             {/* Square coordinates (for debugging) */}
//             <div className="absolute bottom-0 right-0 text-xs text-slate-500 opacity-30 pointer-events-none">
//               {square.notation}
//             </div>

//             {/* Processing overlay */}
//             {isProcessingMove && selectedSquare === squareIndex && (
//               <div className="absolute inset-0 bg-blue-500 bg-opacity-30 flex items-center justify-center">
//                 <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
//               </div>
//             )}
//           </div>
//         );
//       }

//       rows.push(
//         <div key={rank} className="grid grid-cols-8 gap-0">
//           {squares}
//         </div>
//       );
//     }

//     return rows;
//   };

//   return (
//     <div className="aspect-square w-full max-w-2xl mx-auto">
//       {/* Board */}
//       <div className="border-2 border-slate-600 rounded-lg overflow-hidden">
//         {renderBoard()}
//       </div>

//       {/* Game Status */}
//       <div className="mt-4 text-center space-y-2">
//         {/* Turn indicator */}
//         <div
//           className={`inline-flex items-center px-4 py-2 rounded-full ${
//             gameData.currentTurn === PlayerColor.White
//               ? "bg-white text-black"
//               : "bg-slate-800 text-white"
//           }`}
//         >
//           <div className="w-3 h-3 rounded-full mr-2 bg-current opacity-60" />
//           {gameData.currentTurn === PlayerColor.White ? "White" : "Black"} to
//           move
//         </div>

//         {/* User status */}
//         {gameData.gameStatus === GameStatus.InProgress && gameWallet && (
//           <div className="text-sm text-slate-400">
//             {canUserMove ? (
//               <span className="text-green-400">Your turn</span>
//             ) : gameData.playerWhite.equals(
//                 new PublicKey(gameWallet.publicKey)
//               ) ||
//               gameData.playerBlack?.equals(
//                 new PublicKey(gameWallet.publicKey)
//               ) ? (
//               <span>Waiting for opponent</span>
//             ) : (
//               <span>You are spectating</span>
//             )}
//           </div>
//         )}

//         {/* Game status */}
//         {gameData.gameStatus !== GameStatus.InProgress && (
//           <div className="text-sm">
//             <span
//               className={`px-2 py-1 rounded ${
//                 gameData.gameStatus === GameStatus.Finished
//                   ? "bg-red-600 text-white"
//                   : "bg-yellow-600 text-white"
//               }`}
//             >
//               {gameData.gameStatus === GameStatus.WaitingForPlayer &&
//                 "Waiting for player"}
//               {gameData.gameStatus === GameStatus.Finished &&
//                 `Game finished: ${gameData.gameResult}`}
//               {gameData.gameStatus === GameStatus.Cancelled && "Game cancelled"}
//               {gameData.gameStatus === GameStatus.TimedOut && "Game timed out"}
//             </span>
//           </div>
//         )}

//         {/* Processing indicator */}
//         {isProcessingMove && (
//           <div className="text-sm text-blue-400 flex items-center justify-center gap-2">
//             <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
//             Processing move...
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }
