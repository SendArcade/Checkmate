// import {
//   GameAccountData,
//   PlayerColor,
//   PieceType,
//   SpecialMove,
//   GameState,
//   LegalMove,
//   Piece,
//   CastlingRights,
//   CHESS_CONSTANTS,
//   PIECE_SYMBOLS,
// } from "./types";

// export class ChessUtils {
//   /**
//    * Convert chess square notation to index (e.g., "e4" -> 28)
//    */
//   squareToIndex(square: string): number {
//     if (square.length !== 2) {
//       throw new Error(`Invalid square notation: ${square}`);
//     }

//     const file = square.charCodeAt(0) - "a".charCodeAt(0);
//     const rank = parseInt(square[1]) - 1;

//     if (file < 0 || file > 7 || rank < 0 || rank > 7) {
//       throw new Error(`Invalid square notation: ${square}`);
//     }

//     return rank * 8 + file;
//   }

//   /**
//    * Convert index to chess square notation (e.g., 28 -> "e4")
//    */
//   indexToSquare(index: number): string {
//     if (index < 0 || index > 63) {
//       throw new Error(`Invalid square index: ${index}`);
//     }

//     const file = String.fromCharCode("a".charCodeAt(0) + (index % 8));
//     const rank = Math.floor(index / 8) + 1;

//     return `${file}${rank}`;
//   }

//   /**
//    * Get file and rank from square index
//    */
//   getFileRank(index: number): { file: number; rank: number } {
//     return {
//       file: index % 8,
//       rank: Math.floor(index / 8),
//     };
//   }

//   /**
//    * Check if square is light or dark
//    */
//   isLightSquare(index: number): boolean {
//     const { file, rank } = this.getFileRank(index);
//     return (file + rank) % 2 === 0;
//   }

//   // =============================================================================
//   // PIECE UTILITIES
//   // =============================================================================

//   /**
//    * Extract piece type from encoded piece byte
//    */
//   getPieceType(pieceByte: number): PieceType {
//     const type = pieceByte & 0x0f;
//     switch (type) {
//       case 0:
//         return PieceType.Empty;
//       case 1:
//         return PieceType.Pawn;
//       case 2:
//         return PieceType.Knight;
//       case 3:
//         return PieceType.Bishop;
//       case 4:
//         return PieceType.Rook;
//       case 5:
//         return PieceType.Queen;
//       case 6:
//         return PieceType.King;
//       default:
//         return PieceType.Empty;
//     }
//   }

//   /**
//    * Extract piece color from encoded piece byte
//    */
//   getPieceColor(pieceByte: number): PlayerColor | null {
//     if (pieceByte === 0) return null;
//     return (pieceByte & 0x10) !== 0 ? PlayerColor.White : PlayerColor.Black;
//   }

//   /**
//    * Get piece symbol for display
//    */
//   getPieceSymbol(pieceByte: number): string {
//     if (pieceByte === 0) return PIECE_SYMBOLS[PieceType.Empty].white;

//     const type = this.getPieceType(pieceByte);
//     const color = this.getPieceColor(pieceByte);

//     if (!color || !PIECE_SYMBOLS[type]) return "?";

//     return PIECE_SYMBOLS[type][color];
//   }

//   /**
//    * Get piece name for display
//    */
//   getPieceName(pieceByte: number): string {
//     if (pieceByte === 0) return "empty";

//     const type = this.getPieceType(pieceByte);
//     const color = this.getPieceColor(pieceByte);

//     return `${color} ${type}`;
//   }

//   /**
//    * Encode piece type and color into byte
//    */
//   encodePiece(type: PieceType, color: PlayerColor): number {
//     const typeBits = this.getPieceTypeValue(type);
//     const colorBits = color === PlayerColor.White ? 0x10 : 0x20;
//     return colorBits | typeBits;
//   }

//   private getPieceTypeValue(type: PieceType): number {
//     switch (type) {
//       case PieceType.Empty:
//         return 0;
//       case PieceType.Pawn:
//         return 1;
//       case PieceType.Knight:
//         return 2;
//       case PieceType.Bishop:
//         return 3;
//       case PieceType.Rook:
//         return 4;
//       case PieceType.Queen:
//         return 5;
//       case PieceType.King:
//         return 6;
//       default:
//         return 0;
//     }
//   }

//   // =============================================================================
//   // BOARD UTILITIES
//   // =============================================================================

//   /**
//    * Parse board state into structured pieces array
//    */
//   parseBoard(boardState: number[]): Piece[] {
//     const pieces: Piece[] = [];

//     for (let i = 0; i < boardState.length; i++) {
//       const pieceByte = boardState[i];
//       if (pieceByte !== 0) {
//         pieces.push({
//           type: this.getPieceType(pieceByte),
//           color: this.getPieceColor(pieceByte)!,
//           square: i,
//           symbol: this.getPieceSymbol(pieceByte),
//           unicodeSymbol: this.getPieceSymbol(pieceByte),
//         });
//       }
//     }

//     return pieces;
//   }

//   /**
//    * Get piece at specific square
//    */
//   getPieceAt(boardState: number[], square: number): Piece | null {
//     if (square < 0 || square > 63) return null;

//     const pieceByte = boardState[square];
//     if (pieceByte === 0) return null;

//     return {
//       type: this.getPieceType(pieceByte),
//       color: this.getPieceColor(pieceByte)!,
//       square,
//       symbol: this.getPieceSymbol(pieceByte),
//       unicodeSymbol: this.getPieceSymbol(pieceByte),
//     };
//   }

//   /**
//    * Display board in console (useful for debugging)
//    */
//   displayBoard(boardState: number[], title?: string): void {
//     if (title) {
//       console.log(`\n${title}`);
//     }

//     console.log("  ┌─────────────────────────────────┐");

//     for (let rank = 7; rank >= 0; rank--) {
//       let rankDisplay = `${rank + 1} │ `;

//       for (let file = 0; file < 8; file++) {
//         const square = rank * 8 + file;
//         const piece = this.getPieceSymbol(boardState[square]);
//         rankDisplay += `${piece} `;

//         if (file < 7) {
//           rankDisplay += " ";
//         }
//       }

//       rankDisplay += "│";
//       console.log(rankDisplay);
//     }

//     console.log("  └─────────────────────────────────┘");
//     console.log("    a  b  c  d  e  f  g  h");
//   }

//   /**
//    * Convert board to FEN notation
//    */
//   boardToFen(
//     boardState: number[],
//     currentTurn: PlayerColor,
//     castlingRights: CastlingRights,
//     enPassantSquare?: number,
//     halfmoveClock: number = 0,
//     fullmoveNumber: number = 1
//   ): string {
//     // Board position
//     let fen = "";
//     for (let rank = 7; rank >= 0; rank--) {
//       let emptyCount = 0;

//       for (let file = 0; file < 8; file++) {
//         const square = rank * 8 + file;
//         const pieceByte = boardState[square];

//         if (pieceByte === 0) {
//           emptyCount++;
//         } else {
//           if (emptyCount > 0) {
//             fen += emptyCount.toString();
//             emptyCount = 0;
//           }
//           fen += this.pieceToFenChar(pieceByte);
//         }
//       }

//       if (emptyCount > 0) {
//         fen += emptyCount.toString();
//       }

//       if (rank > 0) {
//         fen += "/";
//       }
//     }

//     // Active color
//     fen += ` ${currentTurn === PlayerColor.White ? "w" : "b"}`;

//     // Castling availability
//     let castling = "";
//     if (castlingRights.whiteKingside) castling += "K";
//     if (castlingRights.whiteQueenside) castling += "Q";
//     if (castlingRights.blackKingside) castling += "k";
//     if (castlingRights.blackQueenside) castling += "q";
//     fen += ` ${castling || "-"}`;

//     // En passant target square
//     const enPassant =
//       enPassantSquare !== undefined ? this.indexToSquare(enPassantSquare) : "-";
//     fen += ` ${enPassant}`;

//     // Halfmove clock and fullmove number
//     fen += ` ${halfmoveClock} ${fullmoveNumber}`;

//     return fen;
//   }

//   private pieceToFenChar(pieceByte: number): string {
//     const type = this.getPieceType(pieceByte);
//     const color = this.getPieceColor(pieceByte);

//     const fenChars = {
//       [PieceType.Pawn]: "p",
//       [PieceType.Rook]: "r",
//       [PieceType.Knight]: "n",
//       [PieceType.Bishop]: "b",
//       [PieceType.Queen]: "q",
//       [PieceType.King]: "k",
//     };

//     // @ts-expect-error
//     const char = fenChars[type] || "";
//     return color === PlayerColor.White ? char.toUpperCase() : char;
//   }

//   // =============================================================================
//   // GAME STATE PARSING
//   // =============================================================================

//   /**
//    * Parse game account data into structured game state
//    */
//   parseGameState(gameData: GameAccountData): GameState {
//     const pieces = this.parseBoard(gameData.boardState);

//     return {
//       board: pieces,
//       currentTurn: gameData.currentTurn,
//       moveCount: gameData.moveCount,
//       lastMove: gameData.lastMove
//         ? {
//             fromSquare: gameData.lastMove.fromSquare,
//             toSquare: gameData.lastMove.toSquare,
//             pieceMoved: this.getPieceType(gameData.lastMove.pieceMoved),
//             capturedPiece: gameData.lastMove.capturedPiece
//               ? this.getPieceType(gameData.lastMove.capturedPiece)
//               : undefined,
//             promotionPiece: undefined, // Would need to be added to LastMove structure
//             specialMove: gameData.lastMove.specialMove,
//             timestamp: Date.now(), // Would need actual timestamp
//             moveNotation: "", // Would need to generate
//             timeTaken: 0, // Would need actual time
//           }
//         : undefined,
//       castlingRights: gameData.castlingRights,
//       enPassantSquare: gameData.enPassantSquare,
//       inCheck: this.isKingInCheck(gameData.boardState, gameData.currentTurn),
//       gameOver: gameData.gameStatus === "finished",
//       result: gameData.gameResult !== "none" ? gameData.gameResult : undefined,
//       winner: gameData.winner
//         ? gameData.playerWhite.equals(gameData.winner)
//           ? PlayerColor.White
//           : PlayerColor.Black
//         : undefined,
//     };
//   }

//   // =============================================================================
//   // MOVE VALIDATION
//   // =============================================================================

//   /**
//    * Check if a move is valid
//    */
//   isValidMove(
//     boardState: number[],
//     fromSquare: number,
//     toSquare: number,
//     playerColor: PlayerColor,
//     castlingRights: CastlingRights,
//     enPassantSquare?: number
//   ): boolean {
//     // Basic bounds checking
//     if (fromSquare < 0 || fromSquare > 63 || toSquare < 0 || toSquare > 63) {
//       return false;
//     }

//     if (fromSquare === toSquare) {
//       return false;
//     }

//     // Check if there's a piece at the from square
//     const piece = boardState[fromSquare];
//     if (piece === 0) {
//       return false;
//     }

//     // Check if piece belongs to current player
//     const pieceColor = this.getPieceColor(piece);
//     if (pieceColor !== playerColor) {
//       return false;
//     }

//     // Check if destination has own piece
//     const targetPiece = boardState[toSquare];
//     if (targetPiece !== 0) {
//       const targetColor = this.getPieceColor(targetPiece);
//       if (targetColor === playerColor) {
//         return false;
//       }
//     }

//     // Validate move based on piece type
//     const pieceType = this.getPieceType(piece);
//     return this.isValidPieceMove(
//       boardState,
//       fromSquare,
//       toSquare,
//       pieceType,
//       playerColor,
//       castlingRights,
//       enPassantSquare
//     );
//   }

//   moveLeavesKingInCheck(
//     boardState: number[],
//     from: number,
//     to: number,
//     playerColor: PlayerColor
//   ): boolean {
//     // Create a temporary board with the move applied
//     const tempBoard = [...boardState];
//     const piece = tempBoard[from];
//     tempBoard[to] = piece;
//     tempBoard[from] = 0;

//     // Find the king position after the move
//     let kingSquare = -1;

//     // If the moving piece is the king, use the destination square
//     if (this.getPieceType(piece) === PieceType.King) {
//       kingSquare = to;
//     } else {
//       // Find the king on the board
//       for (let i = 0; i < 64; i++) {
//         const boardPiece = tempBoard[i];
//         if (
//           boardPiece !== 0 &&
//           this.getPieceType(boardPiece) === PieceType.King &&
//           this.getPieceColor(boardPiece) === playerColor
//         ) {
//           kingSquare = i;
//           break;
//         }
//       }
//     }

//     if (kingSquare === -1) return true; // King not found, assume in check

//     // Check if the king is under attack
//     const opponentColor =
//       playerColor === PlayerColor.White ? PlayerColor.Black : PlayerColor.White;
//     return this.isSquareUnderAttack(tempBoard, kingSquare, opponentColor);
//   }

//   isSquareUnderAttack(
//     boardState: number[],
//     square: number,
//     attackingColor: PlayerColor
//   ): boolean {
//     for (let i = 0; i < 64; i++) {
//       const piece = boardState[i];
//       if (piece === 0) continue;

//       const pieceColor = this.getPieceColor(piece);
//       const pieceType = this.getPieceType(piece);

//       if (pieceColor !== attackingColor) continue;

//       if (this.canPieceAttackSquare(boardState, i, square, pieceType)) {
//         return true;
//       }
//     }
//     return false;
//   }

//   generatePossibleMoves(boardState: number[], fromSquare: number): number[] {
//     const possibleMoves: number[] = [];
//     const piece = boardState[fromSquare];

//     if (piece === 0) return possibleMoves;

//     const pieceType = this.getPieceType(piece);
//     const pieceColor = this.getPieceColor(piece);

//     for (let toSquare = 0; toSquare < 64; toSquare++) {
//       if (toSquare === fromSquare) continue;

//       const targetPiece = boardState[toSquare];

//       // Can't capture own pieces
//       if (
//         targetPiece !== 0 &&
//         this.getPieceColor(targetPiece) === pieceColor
//       ) {
//         continue;
//       }

//       // Check if this piece can theoretically move to this square
//       if (this.canPieceAttackSquare(boardState, fromSquare, toSquare, pieceType)) {
//         // For pawns, handle special move logic
//         if (pieceType === PieceType.Pawn) {
//           const fromRow = Math.floor(fromSquare / 8);
//           const toRow = Math.floor(toSquare / 8);
//           const fromCol = fromSquare % 8;
//           const toCol = toSquare % 8;
//           const direction = pieceColor === PlayerColor.White ? 1 : -1;

//           // Forward moves
//           if (fromCol === toCol) {
//             if (targetPiece === 0) {
//               // One square forward
//               if (toRow === fromRow + direction) {
//                 possibleMoves.push(toSquare);
//               }
//               // Two squares forward from starting position
//               else if (
//                 (pieceColor === PlayerColor.White &&
//                   fromRow === 1 &&
//                   toRow === 3) ||
//                 (pieceColor === PlayerColor.Black &&
//                   fromRow === 6 &&
//                   toRow === 4)
//               ) {
//                 possibleMoves.push(toSquare);
//               }
//             }
//           }
//           // Diagonal captures
//           else if (
//             Math.abs(fromCol - toCol) === 1 &&
//             toRow === fromRow + direction
//           ) {
//             if (targetPiece !== 0) {
//               possibleMoves.push(toSquare);
//             }
//             // En passant would be handled separately
//           }
//         } else {
//           possibleMoves.push(toSquare);
//         }
//       }
//     }

//     return possibleMoves;
//   }

//   private canPieceAttackSquare(
//     boardState: number[],
//     fromSquare: number,
//     toSquare: number,
//     pieceType: PieceType
//   ): boolean {
//     const fromRow = Math.floor(fromSquare / 8);
//     const fromCol = fromSquare % 8;
//     const toRow = Math.floor(toSquare / 8);
//     const toCol = toSquare % 8;

//     const rowDiff = toRow - fromRow;
//     const colDiff = toCol - fromCol;
//     const absRowDiff = Math.abs(rowDiff);
//     const absColDiff = Math.abs(colDiff);

//     switch (pieceType) {
//       case PieceType.Pawn: {
//         const piece = boardState[fromSquare];
//         const pieceColor = this.getPieceColor(piece);
//         const direction = pieceColor === PlayerColor.White ? 1 : -1;

//         // Pawn attacks diagonally
//         return absColDiff === 1 && rowDiff === direction;
//       }

//       case PieceType.Rook:
//         // Rook attacks horizontally or vertically
//         if (fromRow !== toRow && fromCol !== toCol) return false;
//         return this.isPathClear(boardState, fromSquare, toSquare);

//       case PieceType.Bishop:
//         // Bishop attacks diagonally
//         if (absRowDiff !== absColDiff) return false;
//         return this.isPathClear(boardState, fromSquare, toSquare);

//       case PieceType.Queen:
//         // Queen combines rook and bishop attacks
//         if (fromRow !== toRow && fromCol !== toCol && absRowDiff !== absColDiff)
//           return false;
//         return this.isPathClear(boardState, fromSquare, toSquare);

//       case PieceType.Knight:
//         // Knight attacks in L-shape
//         return (
//           (absRowDiff === 2 && absColDiff === 1) ||
//           (absRowDiff === 1 && absColDiff === 2)
//         );

//       case PieceType.King:
//         // King attacks adjacent squares
//         return (
//           absRowDiff <= 1 && absColDiff <= 1 && !!(absRowDiff || absColDiff)
//         );

//       default:
//         return false;
//     }
//   }

//   private isValidPieceMove(
//     boardState: number[],
//     from: number,
//     to: number,
//     pieceType: PieceType,
//     color: PlayerColor,
//     castlingRights: CastlingRights,
//     enPassantSquare?: number
//   ): boolean {
//     switch (pieceType) {
//       case PieceType.Pawn:
//         return this.isValidPawnMove(
//           boardState,
//           from,
//           to,
//           color,
//           enPassantSquare
//         );
//       case PieceType.Rook:
//         return this.isValidRookMove(boardState, from, to);
//       case PieceType.Knight:
//         return this.isValidKnightMove(from, to);
//       case PieceType.Bishop:
//         return this.isValidBishopMove(boardState, from, to);
//       case PieceType.Queen:
//         return this.isValidQueenMove(boardState, from, to);
//       case PieceType.King:
//         return this.isValidKingMove(
//           boardState,
//           from,
//           to,
//           color,
//           castlingRights
//         );
//       default:
//         return false;
//     }
//   }

//   private isValidPawnMove(
//     boardState: number[],
//     from: number,
//     to: number,
//     color: PlayerColor,
//     enPassantSquare?: number
//   ): boolean {
//     const fromRank = Math.floor(from / 8);
//     const fromFile = from % 8;
//     const toRank = Math.floor(to / 8);
//     const toFile = to % 8;

//     const direction = color === PlayerColor.White ? 1 : -1;
//     const startingRank = color === PlayerColor.White ? 1 : 6;

//     const rankDiff = toRank - fromRank;
//     const fileDiff = Math.abs(toFile - fromFile);

//     // Forward moves
//     if (fileDiff === 0) {
//       // Single step
//       if (rankDiff === direction && boardState[to] === 0) {
//         return true;
//       }
//       // Double step from starting position
//       if (
//         fromRank === startingRank &&
//         rankDiff === direction * 2 &&
//         boardState[to] === 0
//       ) {
//         return true;
//       }
//     }
//     // Diagonal captures
//     else if (fileDiff === 1 && rankDiff === direction) {
//       // Regular capture
//       if (boardState[to] !== 0) {
//         return true;
//       }
//       // En passant
//       if (enPassantSquare === to) {
//         return true;
//       }
//     }

//     return false;
//   }

//   private isValidRookMove(
//     boardState: number[],
//     from: number,
//     to: number
//   ): boolean {
//     const fromRank = Math.floor(from / 8);
//     const fromFile = from % 8;
//     const toRank = Math.floor(to / 8);
//     const toFile = to % 8;

//     // Must move in straight line
//     if (fromRank !== toRank && fromFile !== toFile) {
//       return false;
//     }

//     return this.isPathClear(boardState, from, to);
//   }

//   private isValidKnightMove(from: number, to: number): boolean {
//     const fromRank = Math.floor(from / 8);
//     const fromFile = from % 8;
//     const toRank = Math.floor(to / 8);
//     const toFile = to % 8;

//     const rankDiff = Math.abs(toRank - fromRank);
//     const fileDiff = Math.abs(toFile - fromFile);

//     return (
//       (rankDiff === 2 && fileDiff === 1) || (rankDiff === 1 && fileDiff === 2)
//     );
//   }

//   private isValidBishopMove(
//     boardState: number[],
//     from: number,
//     to: number
//   ): boolean {
//     const fromRank = Math.floor(from / 8);
//     const fromFile = from % 8;
//     const toRank = Math.floor(to / 8);
//     const toFile = to % 8;

//     const rankDiff = Math.abs(toRank - fromRank);
//     const fileDiff = Math.abs(toFile - fromFile);

//     // Must move diagonally
//     if (rankDiff !== fileDiff) {
//       return false;
//     }

//     return this.isPathClear(boardState, from, to);
//   }

//   private isValidQueenMove(
//     boardState: number[],
//     from: number,
//     to: number
//   ): boolean {
//     return (
//       this.isValidRookMove(boardState, from, to) ||
//       this.isValidBishopMove(boardState, from, to)
//     );
//   }

//   private isValidKingMove(
//     boardState: number[],
//     from: number,
//     to: number,
//     color: PlayerColor,
//     castlingRights: CastlingRights
//   ): boolean {
//     const fromRank = Math.floor(from / 8);
//     const fromFile = from % 8;
//     const toRank = Math.floor(to / 8);
//     const toFile = to % 8;

//     const rankDiff = Math.abs(toRank - fromRank);
//     const fileDiff = Math.abs(toFile - fromFile);

//     // Regular king move (one square)
//     if (rankDiff <= 1 && fileDiff <= 1) {
//       return true;
//     }

//     // Castling
//     if (rankDiff === 0 && fileDiff === 2) {
//       return this.isValidCastling(boardState, from, to, color, castlingRights);
//     }

//     return false;
//   }

//   private isValidCastling(
//     boardState: number[],
//     kingFrom: number,
//     kingTo: number,
//     color: PlayerColor,
//     castlingRights: CastlingRights
//   ): boolean {
//     const rank = Math.floor(kingFrom / 8);
//     const expectedRank = color === PlayerColor.White ? 0 : 7;

//     if (rank !== expectedRank) {
//       return false;
//     }

//     const kingside = kingTo % 8 === 6;
//     const canCastle = kingside
//       ? color === PlayerColor.White
//         ? castlingRights.whiteKingside
//         : castlingRights.blackKingside
//       : color === PlayerColor.White
//       ? castlingRights.whiteQueenside
//       : castlingRights.blackQueenside;

//     if (!canCastle) {
//       return false;
//     }

//     // Check path is clear
//     const start = Math.min(kingFrom, kingTo);
//     const end = Math.max(kingFrom, kingTo);

//     for (let square = start + 1; square < end; square++) {
//       if (boardState[square] !== 0) {
//         return false;
//       }
//     }

//     // TODO: Check that king is not in check and doesn't pass through check

//     return true;
//   }

//   private isPathClear(boardState: number[], from: number, to: number): boolean {
//     const fromRank = Math.floor(from / 8);
//     const fromFile = from % 8;
//     const toRank = Math.floor(to / 8);
//     const toFile = to % 8;

//     const rankStep = toRank === fromRank ? 0 : toRank > fromRank ? 1 : -1;
//     const fileStep = toFile === fromFile ? 0 : toFile > fromFile ? 1 : -1;

//     let currentRank = fromRank + rankStep;
//     let currentFile = fromFile + fileStep;

//     while (currentRank !== toRank || currentFile !== toFile) {
//       const square = currentRank * 8 + currentFile;
//       if (boardState[square] !== 0) {
//         return false;
//       }
//       currentRank += rankStep;
//       currentFile += fileStep;
//     }

//     return true;
//   }

//   // =============================================================================
//   // GAME ANALYSIS
//   // =============================================================================

//   /**
//    * Check if king is in check
//    */
//   isKingInCheck(boardState: number[], color: PlayerColor): boolean {
//     const kingSquare = this.findKing(boardState, color);
//     if (kingSquare === -1) return false;

//     return this.isSquareAttacked(boardState, kingSquare, color);
//   }

//   /**
//    * Find king position for given color
//    */
//   findKing(boardState: number[], color: PlayerColor): number {
//     const kingPiece = this.encodePiece(PieceType.King, color);

//     for (let i = 0; i < boardState.length; i++) {
//       if (boardState[i] === kingPiece) {
//         return i;
//       }
//     }

//     return -1;
//   }

//   /**
//    * Check if square is attacked by opponent
//    */
//   isSquareAttacked(
//     boardState: number[],
//     square: number,
//     defendingColor: PlayerColor
//   ): boolean {
//     const attackingColor =
//       defendingColor === PlayerColor.White
//         ? PlayerColor.Black
//         : PlayerColor.White;

//     // Check all squares for attacking pieces
//     for (let i = 0; i < boardState.length; i++) {
//       const piece = boardState[i];
//       if (piece !== 0) {
//         const pieceColor = this.getPieceColor(piece);
//         if (pieceColor === attackingColor) {
//           const pieceType = this.getPieceType(piece);
//           if (
//             this.canPieceAttack(
//               boardState,
//               i,
//               square,
//               pieceType,
//               attackingColor
//             )
//           ) {
//             return true;
//           }
//         }
//       }
//     }

//     return false;
//   }

//   private canPieceAttack(
//     boardState: number[],
//     from: number,
//     to: number,
//     pieceType: PieceType,
//     color: PlayerColor
//   ): boolean {
//     // Simplified attack checking (doesn't consider en passant, castling, etc.)
//     switch (pieceType) {
//       case PieceType.Pawn:
//         return this.canPawnAttack(from, to, color);
//       case PieceType.Rook:
//         return this.isValidRookMove(boardState, from, to);
//       case PieceType.Knight:
//         return this.isValidKnightMove(from, to);
//       case PieceType.Bishop:
//         return this.isValidBishopMove(boardState, from, to);
//       case PieceType.Queen:
//         return this.isValidQueenMove(boardState, from, to);
//       case PieceType.King:
//         return this.isValidKingMove(boardState, from, to, color, {
//           whiteKingside: false,
//           whiteQueenside: false,
//           blackKingside: false,
//           blackQueenside: false,
//         });
//       default:
//         return false;
//     }
//   }

//   private canPawnAttack(from: number, to: number, color: PlayerColor): boolean {
//     const fromRank = Math.floor(from / 8);
//     const fromFile = from % 8;
//     const toRank = Math.floor(to / 8);
//     const toFile = to % 8;

//     const direction = color === PlayerColor.White ? 1 : -1;
//     const rankDiff = toRank - fromRank;
//     const fileDiff = Math.abs(toFile - fromFile);

//     return rankDiff === direction && fileDiff === 1;
//   }

//   /**
//    * Get legal moves for a position (simplified)
//    */
//   getLegalMoves(
//     boardState: number[],
//     currentTurn: PlayerColor,
//     castlingRights: CastlingRights,
//     enPassantSquare?: number,
//     fromSquare?: number
//   ): LegalMove[] {
//     const moves: LegalMove[] = [];

//     const squares =
//       fromSquare !== undefined
//         ? [fromSquare]
//         : Array.from({ length: 64 }, (_, i) => i);

//     for (const from of squares) {
//       const piece = boardState[from];
//       if (piece === 0) continue;

//       const pieceColor = this.getPieceColor(piece);
//       if (pieceColor !== currentTurn) continue;

//       const pieceType = this.getPieceType(piece);

//       // Check all possible destination squares
//       for (let to = 0; to < 64; to++) {
//         if (from === to) continue;

//         if (
//           this.isValidMove(
//             boardState,
//             from,
//             to,
//             currentTurn,
//             castlingRights,
//             enPassantSquare
//           )
//         ) {
//           const capturedPiece =
//             boardState[to] !== 0
//               ? this.getPieceType(boardState[to])
//               : undefined;

//           moves.push({
//             from,
//             to,
//             piece: pieceType,
//             captured: capturedPiece,
//             notation: this.moveToAlgebraicNotation(
//               from,
//               to,
//               pieceType,
//               capturedPiece
//             ),
//           });
//         }
//       }
//     }

//     return moves;
//   }

//   /**
//    * Convert move to algebraic notation (simplified)
//    */
//   moveToAlgebraicNotation(
//     from: number,
//     to: number,
//     piece: PieceType,
//     captured?: PieceType
//   ): string {
//     let notation = "";

//     // Piece symbol (except pawns)
//     if (piece !== PieceType.Pawn) {
//       const symbols = {
//         [PieceType.King]: "K",
//         [PieceType.Queen]: "Q",
//         [PieceType.Rook]: "R",
//         [PieceType.Bishop]: "B",
//         [PieceType.Knight]: "N",
//       };
//       // @ts-expect-error
//       notation += symbols[piece] || "";
//     }

//     // Capture notation
//     if (captured) {
//       if (piece === PieceType.Pawn) {
//         notation += this.indexToSquare(from)[0]; // File of capturing pawn
//       }
//       notation += "x";
//     }

//     // Destination square
//     notation += this.indexToSquare(to);

//     return notation;
//   }
// }
