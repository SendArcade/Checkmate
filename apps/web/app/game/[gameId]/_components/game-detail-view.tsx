"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import ChessBoard from "./chess-board";
import {
  GameAccountData,
  GameResult,
  GameStatus,
  PlayerColor,
} from "@/lib/sdk";
import { toast } from "sonner";
import { GameHeader } from "./game-header";
import { PlayersInfo } from "./plays-info";
import { FinancialDetails } from "./financial-details";
import { GameSettings } from "./game-settings";
import { GameTimeline } from "./game-timeline";
import { GameProgress } from "./game-progress";
import { GameStateDetails } from "./game-state-detail";
import { PublicKey } from "@solana/web3.js";
import { RewardClaim } from "./reward-claims";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { DrawControls } from "./draw-control";
import { useGame } from "@/hooks/use-games";
import { Button } from "@/components/ui/button";
import { GameActions } from "./game-actions";

interface GameDetailViewProps {
  gameId: string;
}

export default function GameDetailView({ gameId }: GameDetailViewProps) {
  const router = useRouter();
  const { data: currentGame, refetch, isLoading, error } = useGame(gameId);

  // const [whiteTime, setWhiteTime] = useState(0);
  // const [blackTime, setBlackTime] = useState(0);
  // const [isWhiteTurn, setIsWhiteTurn] = useState(true);

  const [isRefreshing, setIsRefreshing] = useState(false);

  // const currentGame = mockGames.find((game) => game.gameId === 3)!;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleMoveComplete = (success: boolean, error?: string) => {
    if (success) {
      refetch();
    } else if (error) {
      console.error("Move failed:", error);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      toast.success("Game data refreshed");
    } catch (error) {
      toast.error("Failed to refresh game data");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleBackToGames = () => {
    router.push("/");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-xl">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="text-xl mb-4 text-red-400">Error: {error.message}</p>
          <Button
            onClick={handleBackToGames}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Back to Games
          </Button>
        </div>
      </div>
    );
  }

  if (!currentGame) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="text-xl mb-4">Game not found</p>
          <p className="text-slate-400 mb-6">
            The game with address "{gameId}" could not be found.
          </p>
          <Button
            onClick={handleBackToGames}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Back to Games
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <GameHeader
        gameId={currentGame.gameId}
        gameStatus={currentGame.gameStatus}
        ratedGame={currentGame.ratedGame}
        totalPrizePool={currentGame.totalPrizePool}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent>
              <ChessBoard
                gameData={currentGame}
                onMoveComplete={handleMoveComplete}
                disabled={currentGame.gameStatus !== GameStatus.InProgress}
              />
            </CardContent>
          </Card>

          <GameProgress
            moveCount={currentGame.moveCount}
            fullmoveNumber={currentGame.fullmoveNumber}
            halfmoveClock={currentGame.halfmoveClock}
          />

          <GameStateDetails
            castlingRights={currentGame.castlingRights}
            kingWhiteSquare={currentGame.kingWhiteSquare}
            kingBlackSquare={currentGame.kingBlackSquare}
            enPassantSquare={currentGame.enPassantSquare}
          />

          <DrawControls
            gameId={currentGame.gameId}
            gameStatus={currentGame.gameStatus}
            allowDrawOffers={currentGame.allowDrawOffers}
            drawOfferPending={currentGame.drawOfferPending}
            drawOfferedBy={currentGame.drawOfferedBy}
            drawOfferedAt={currentGame.drawOfferedAt}
            currentTurn={currentGame.currentTurn}
            playerWhite={currentGame.playerWhite}
            playerBlack={currentGame.playerBlack}
            onOfferDraw={refetch}
            onAcceptDraw={refetch}
            onRejectDraw={refetch}
          />

          {[
            GameStatus.Finished,
            GameStatus.Cancelled,
            GameStatus.Disputed,
            GameStatus.TimedOut,
          ].includes(currentGame.gameStatus) && (
            <RewardClaim
              gameId={currentGame.gameId}
              gameResult={currentGame.gameResult}
              gameStatus={currentGame.gameStatus}
              winner={currentGame.winner}
              playerWhite={currentGame.playerWhite}
              playerBlack={currentGame.playerBlack}
              totalPrizePool={currentGame.totalPrizePool}
              platformFeePercentage={currentGame.platformFeePercentage}
              onClaimReward={refetch}
            />
          )}
        </div>

        {/* Right Column - Players and Game Info */}
        <div className="space-y-6">
          <GameActions
            gameId={currentGame.gameId}
            gameStatus={currentGame.gameStatus}
            playerWhite={currentGame.playerWhite}
            playerBlack={currentGame.playerBlack}
            entryFee={currentGame.entryFee}
            onJoinGame={refetch}
            onForfeit={refetch}
            onCancel={() => {
              refetch();
              router.push("/");
            }}
          />

          <PlayersInfo
            playerWhite={currentGame.playerWhite.toBase58()}
            playerBlack={currentGame.playerBlack?.toBase58() || null}
            playerWhiteDeposited={currentGame.playerWhiteDeposited}
            playerBlackDeposited={currentGame.playerBlackDeposited}
            timeUsedWhite={currentGame.timeUsedWhite}
            timeUsedBlack={currentGame.timeUsedBlack}
            totalTimeLimitWhite={currentGame.totalTimeLimitWhite ?? 0}
            totalTimeLimitBlack={currentGame.totalTimeLimitBlack ?? 0}
          />

          <FinancialDetails
            entryFee={currentGame.entryFee}
            totalPrizePool={currentGame.totalPrizePool}
            platformFeePercentage={currentGame.platformFeePercentage}
          />

          <GameSettings
            moveTimeLimit={currentGame.moveTimeLimit ?? 0}
            allowDrawOffers={currentGame.allowDrawOffers}
            // autoAcceptDraws={currentGame.autoAcceptDraws}
          />

          <GameTimeline
            createdAt={currentGame.createdAt}
            startedAt={currentGame.startedAt}
            lastMoveAt={currentGame.lastMoveAt}
            finishedAt={currentGame.finishedAt}
          />
        </div>
      </div>
    </div>
  );
}

// Multiple mock games with different statuses and results
const mockGames: GameAccountData[] = [
  // Game 1: In Progress with draw offer pending
  {
    gameId: 1,
    bump: 254,
    playerWhite: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerBlack: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerWhiteDeposited: true,
    playerBlackDeposited: true,
    gameStatus: GameStatus.InProgress,
    currentTurn: PlayerColor.Black,
    boardState: Array(64)
      .fill(0)
      .map((_, i) => {
        if (i < 16) return i < 8 ? 1 : 2;
        if (i >= 48) return i < 56 ? 3 : 4;
        return 0;
      }),
    moveCount: 24,
    halfmoveClock: 3,
    fullmoveNumber: 12,
    castlingRights: {
      whiteKingside: false,
      whiteQueenside: true,
      blackKingside: true,
      blackQueenside: false,
    },
    enPassantSquare: undefined,
    kingWhiteSquare: 4,
    kingBlackSquare: 60,
    lastMove: {
      fromSquare: 52,
      toSquare: 36,
      pieceMoved: 1,
      capturedPiece: null,
      promotion_piece: null,
    } as any,
    entryFee: 1000000000,
    totalPrizePool: 2000000000,
    platformFeePercentage: 5,
    winner: undefined,
    gameResult: GameResult.None,
    createdAt: Math.floor(Date.now() / 1000) - 7200,
    startedAt: Math.floor(Date.now() / 1000) - 6900,
    lastMoveAt: Math.floor(Date.now() / 1000) - 300,
    finishedAt: undefined,
    moveTimeLimit: 600,
    totalTimeLimitWhite: 1800,
    totalTimeLimitBlack: 1800,
    timeUsedWhite: 720,
    timeUsedBlack: 480,
    ratedGame: true,
    allowDrawOffers: true,
    drawOfferPending: true,
    drawOfferedBy: PlayerColor.White,
    drawOfferedAt: Math.floor(Date.now() / 1000) - 180, // 3 minutes ago
  },
  // Game 2: Finished by Checkmate
  {
    gameId: 2,
    bump: 255,
    playerWhite: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerBlack: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerWhiteDeposited: true,
    playerBlackDeposited: true,
    gameStatus: GameStatus.Finished,
    currentTurn: PlayerColor.Black,
    boardState: Array(64).fill(0),
    moveCount: 42,
    halfmoveClock: 0,
    fullmoveNumber: 21,
    castlingRights: {
      whiteKingside: false,
      whiteQueenside: false,
      blackKingside: false,
      blackQueenside: false,
    },
    kingWhiteSquare: 4,
    kingBlackSquare: 60,
    entryFee: 500000000,
    totalPrizePool: 1000000000,
    platformFeePercentage: 5,
    winner: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    gameResult: GameResult.Checkmate,
    createdAt: Math.floor(Date.now() / 1000) - 86400,
    startedAt: Math.floor(Date.now() / 1000) - 86100,
    lastMoveAt: Math.floor(Date.now() / 1000) - 3600,
    finishedAt: Math.floor(Date.now() / 1000) - 3600,
    moveTimeLimit: 600,
    totalTimeLimitWhite: 1800,
    totalTimeLimitBlack: 1800,
    timeUsedWhite: 1650,
    timeUsedBlack: 1200,
    ratedGame: true,
    allowDrawOffers: true,
    drawOfferPending: false,
  },
  // Game 3: Finished by Draw Agreement
  {
    gameId: 3,
    bump: 253,
    playerWhite: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerBlack: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerWhiteDeposited: true,
    playerBlackDeposited: true,
    gameStatus: GameStatus.Finished,
    currentTurn: PlayerColor.White,
    boardState: Array(64).fill(0),
    moveCount: 36,
    halfmoveClock: 8,
    fullmoveNumber: 18,
    castlingRights: {
      whiteKingside: true,
      whiteQueenside: false,
      blackKingside: false,
      blackQueenside: true,
    },
    kingWhiteSquare: 4,
    kingBlackSquare: 60,
    entryFee: 2000000000,
    totalPrizePool: 4000000000,
    platformFeePercentage: 5,
    winner: undefined,
    gameResult: GameResult.DrawByAgreement,
    createdAt: Math.floor(Date.now() / 1000) - 172800,
    startedAt: Math.floor(Date.now() / 1000) - 172500,
    lastMoveAt: Math.floor(Date.now() / 1000) - 7200,
    finishedAt: Math.floor(Date.now() / 1000) - 7200,
    moveTimeLimit: 900,
    totalTimeLimitWhite: 2700,
    totalTimeLimitBlack: 2700,
    timeUsedWhite: 1800,
    timeUsedBlack: 1650,
    ratedGame: true,
    allowDrawOffers: true,
    drawOfferPending: false,
  },
  // Game 4: Cancelled
  {
    gameId: 4,
    bump: 252,
    playerWhite: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerBlack: undefined,
    playerWhiteDeposited: true,
    playerBlackDeposited: false,
    gameStatus: GameStatus.Cancelled,
    currentTurn: PlayerColor.White,
    boardState: Array(64).fill(0),
    moveCount: 0,
    halfmoveClock: 0,
    fullmoveNumber: 1,
    castlingRights: {
      whiteKingside: true,
      whiteQueenside: true,
      blackKingside: true,
      blackQueenside: true,
    },
    kingWhiteSquare: 4,
    kingBlackSquare: 60,
    entryFee: 250000000,
    totalPrizePool: 250000000,
    platformFeePercentage: 5,
    winner: undefined,
    gameResult: GameResult.Abandoned,
    createdAt: Math.floor(Date.now() / 1000) - 259200,
    startedAt: undefined,
    lastMoveAt: undefined,
    finishedAt: Math.floor(Date.now() / 1000) - 259000,
    moveTimeLimit: 180,
    timeUsedWhite: 0,
    timeUsedBlack: 0,
    ratedGame: false,
    allowDrawOffers: false,
    drawOfferPending: false,
  },
  // Game 5: Timed Out
  {
    gameId: 5,
    bump: 251,
    playerWhite: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerBlack: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    playerWhiteDeposited: true,
    playerBlackDeposited: true,
    gameStatus: GameStatus.TimedOut,
    currentTurn: PlayerColor.Black,
    boardState: Array(64).fill(0),
    moveCount: 18,
    halfmoveClock: 2,
    fullmoveNumber: 9,
    castlingRights: {
      whiteKingside: false,
      whiteQueenside: true,
      blackKingside: true,
      blackQueenside: false,
    },
    kingWhiteSquare: 4,
    kingBlackSquare: 60,
    entryFee: 750000000,
    totalPrizePool: 1500000000,
    platformFeePercentage: 5,
    winner: new PublicKey("XLXwXZ6gEDERzH2H3N928Xf3DtCtLy2rpLFi9bArZQF"),
    gameResult: GameResult.TimeOut,
    createdAt: Math.floor(Date.now() / 1000) - 345600,
    startedAt: Math.floor(Date.now() / 1000) - 345300,
    lastMoveAt: Math.floor(Date.now() / 1000) - 10800,
    finishedAt: Math.floor(Date.now() / 1000) - 10800,
    moveTimeLimit: 420,
    totalTimeLimitWhite: 1800,
    totalTimeLimitBlack: 1800,
    timeUsedWhite: 1200,
    timeUsedBlack: 1800, // Timed out
    ratedGame: true,
    allowDrawOffers: true,
    drawOfferPending: false,
  },
];

// var x = (
//   <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
//     <div className="container mx-auto px-4 py-6">
//       {/* Header */}
//       <div className="flex items-center justify-between mb-6">
//         <Button
//           variant="ghost"
//           onClick={handleBackToGames}
//           className="text-white hover:bg-slate-800"
//         >
//           <ArrowLeft className="w-4 h-4 mr-2" />
//           Back to Games
//         </Button>
//         <div className="flex items-center gap-4">
//           <Button
//             variant="outline"
//             size="sm"
//             onClick={handleRefresh}
//             disabled={isRefreshing}
//             className="border-slate-600 text-slate-300 hover:bg-slate-700"
//           >
//             <RefreshCcwIcon
//               className={`w-4 h-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
//             />
//             Refresh
//           </Button>
//         </div>

//         <div className="flex items-center gap-4">
//           <Badge
//             variant="outline"
//             className="border-purple-500 text-purple-300"
//           >
//             {currentGame.ratedGame ? "Rated" : "Unrated"}
//           </Badge>
//           <Badge className="bg-green-600">
//             {currentGame.gameStatus === GameStatus.InProgress
//               ? "In Progress"
//               : "Waiting"}
//           </Badge>
//         </div>
//       </div>

//       <div className="grid lg:grid-cols-4 gap-6">
//         {/* Player Info - Top */}
//         <div className="lg:col-span-4 lg:order-1">
//           <div className="grid grid-cols-2 gap-4">
//             {/* Black Player (Top) */}
//             <Card className="bg-slate-800/50 border-slate-700">
//               <CardContent className="p-4">
//                 <div className="flex items-center justify-between">
//                   <div className="flex items-center gap-3">
//                     <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center">
//                       <User className="w-5 h-5 text-slate-300" />
//                     </div>
//                     <div>
//                       <div className="text-white font-medium">
//                         {currentGame.playerBlack
//                           ? truncateWallet(
//                               currentGame.playerBlack.toBase58(),
//                               8,
//                               true
//                             )
//                           : "Waiting..."}
//                       </div>
//                       {/* <div className="text-slate-400 text-sm">
//                         Rating: {currentGame.opponent?.rating || "---"}
//                       </div> */}
//                     </div>
//                   </div>
//                   <div className="text-right">
//                     <div
//                       className={`text-2xl font-mono ${
//                         !isWhiteTurn ? "text-green-400" : "text-white"
//                       }`}
//                     >
//                       <Clock className="w-4 h-4 inline mr-1" />
//                       {formatTime(blackTime)}
//                     </div>
//                     <div className="text-slate-400 text-sm">Black</div>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>

//             {/* White Player (Bottom) */}
//             <Card className="bg-slate-800/50 border-slate-700">
//               <CardContent className="p-4">
//                 <div className="flex items-center justify-between">
//                   <div className="flex items-center gap-3">
//                     <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center">
//                       <User className="w-5 h-5 text-slate-300" />
//                     </div>
//                     <div>
//                       <div className="text-white font-medium">
//                         {truncateWallet(
//                           currentGame.playerWhite.toBase58(),
//                           8,
//                           true
//                         )}
//                       </div>
//                       {/* <div className="text-slate-400 text-sm">
//                         Rating: {currentGame.creator.rating}
//                       </div> */}
//                     </div>
//                   </div>
//                   <div className="text-right">
//                     <div
//                       className={`text-2xl font-mono ${
//                         isWhiteTurn ? "text-green-400" : "text-white"
//                       }`}
//                     >
//                       <Clock className="w-4 h-4 inline mr-1" />
//                       {formatTime(whiteTime)}
//                     </div>
//                     <div className="text-slate-400 text-sm">White</div>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>
//           </div>
//         </div>

//         {/* Chess Board */}
//         <div className="lg:col-span-3 lg:order-2">
//           <Card className="bg-slate-800/50 border-slate-700">
//             <CardContent className="p-6">
//               <ChessBoard
//                 gameData={currentGame}
//                 onMoveComplete={handleMoveComplete}
//                 disabled={currentGame.gameStatus !== GameStatus.InProgress}
//               />
//             </CardContent>
//           </Card>
//         </div>

//         {/* Game Info & Controls */}
//         <div className="lg:col-span-1 lg:order-3 space-y-4">
//           {/* Game Address */}
//           <Card className="bg-slate-800/50 border-slate-700">
//             <CardHeader>
//               <CardTitle className="text-white text-lg">
//                 Game Address
//               </CardTitle>
//             </CardHeader>
//             <CardContent>
//               <div className="p-2 bg-slate-700/50 rounded border border-slate-600">
//                 <code className="text-slate-300 text-xs font-mono break-all">
//                   {currentGame.gameId}
//                 </code>
//               </div>
//             </CardContent>
//           </Card>

//           {/* Game Info */}
//           <Card className="bg-slate-800/50 border-slate-700">
//             <CardHeader>
//               <CardTitle className="text-white text-lg">Game Info</CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-3">
//               <div className="flex justify-between text-sm">
//                 <span className="text-slate-400">Entry Fee:</span>
//                 <span className="text-purple-400 font-medium">
//                   {currentGame.entryFee} SOL
//                 </span>
//               </div>
//               <div className="flex justify-between text-sm">
//                 <span className="text-slate-400">Time Control:</span>
//                 {/* <span className="text-white">
//                   {Math.floor(
//                     currentGame.settings.timeControl.initialTime / 60
//                   )}
//                   +{currentGame.settings.timeControl.increment}
//                 </span> */}
//               </div>
//               <div className="flex justify-between text-sm">
//                 <span className="text-slate-400">Current Turn:</span>
//                 <span
//                   className={isWhiteTurn ? "text-white" : "text-slate-300"}
//                 >
//                   {isWhiteTurn ? "White" : "Black"}
//                 </span>
//               </div>
//             </CardContent>
//           </Card>

//           {/* Game Controls */}
//           <Card className="bg-slate-800/50 border-slate-700">
//             <CardHeader>
//               <CardTitle className="text-white text-lg">Controls</CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-3">
//               <Button
//                 // onClick={handleResign}
//                 variant="destructive"
//                 className="w-full"
//               >
//                 <Flag className="w-4 h-4 mr-2" />
//                 Resign
//               </Button>

//               {/* {currentGame.settings.allowDrawOffers && (
//                 <Button
//                   onClick={handleOfferDraw}
//                   variant="outline"
//                   className="w-full border-slate-600 text-slate-300 hover:bg-slate-700"
//                 >
//                   <Handshake className="w-4 h-4 mr-2" />
//                   Offer Draw
//                 </Button>
//               )} */}
//             </CardContent>
//           </Card>

//           {/* Move History */}
//           <Card className="bg-slate-800/50 border-slate-700 hidden">
//             <CardHeader>
//               <CardTitle className="text-white text-lg">
//                 Move History
//               </CardTitle>
//             </CardHeader>
//             <CardContent>
//               {/* <div className="max-h-48 overflow-y-auto">
//                 {currentGame.moveHistory &&
//                 currentGame.moveHistory.length > 0 ? (
//                   <div className="space-y-1">
//                     {currentGame.moveHistory.map((move, index) => (
//                       <div
//                         key={index}
//                         className="flex justify-between text-sm"
//                       >
//                         <span className="text-slate-400">
//                           {Math.floor(index / 2) + 1}.
//                         </span>
//                         <span className="text-white">{move}</span>
//                       </div>
//                     ))}
//                   </div>
//                 ) : (
//                   <p className="text-slate-400 text-sm text-center">
//                     No moves yet
//                   </p>
//                 )}
//               </div> */}
//             </CardContent>
//           </Card>
//         </div>
//       </div>
//     </div>
//   </div>
// );
