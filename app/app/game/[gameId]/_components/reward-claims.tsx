// "use client";

// import { useState } from "react";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import { Badge } from "@/components/ui/badge";
// import { Trophy, CheckCircle, Wallet, AlertCircle } from "lucide-react";
// import { GameAccountData, GameResult } from "@/lib/sdk";
// import { lamportsToSol } from "@/lib/utils";
// import { PublicKey } from "@solana/web3.js";
// import { useGameWallet } from "@/hooks/use-game-wallet";

// interface RewardClaimProps {
//   gameResult: GameResult;
//   winner: PublicKey;
//   playerWhite: PublicKey;
//   playerBlack: PublicKey;
//   totalPrizePool: number;
//   platformFeePercentage: number;
//   //   userWalletAddress: PublicKey | null; // Connected wallet address
//   //   isWalletConnected: boolean;
//   //   hasClaimedReward: boolean;
//   //   onClaimReward: () => Promise<void>;
//   //   onConnectWallet: () => void;
// }

// export function RewardClaim({
//   gameResult,
//   winner,
//   playerWhite,
//   playerBlack,
//   totalPrizePool,
//   platformFeePercentage,
// }: //   userWalletAddress,
// //   isWalletConnected,
// //   hasClaimedReward,
// //   onClaimReward,
// //   onConnectWallet,
// RewardClaimProps) {
//   const { gameWallet, connected } = useGameWallet();
//   const [isClaiming, setIsClaiming] = useState(false);

//   const hasClaimedReward = false;

//   // Calculate rewards
//   const platformFee = (totalPrizePool * platformFeePercentage) / 100;
//   const winnerPrize = totalPrizePool - platformFee;
//   const drawPrize = winnerPrize / 2; // Each player gets half in case of draw

//   // Determine if current user is eligible for rewards
//   const isUserWinner =
//     winner && !!gameWallet && winner.toBase58() === gameWallet.publicKey;

//   const isUserInDraw =
//     gameResult === GameResult.DrawByAgreement &&
//     gameWallet &&
//     (gameWallet.publicKey === playerWhite.toBase58() ||
//       gameWallet.publicKey === playerBlack.toBase58());

//   const isEligibleForReward = isUserWinner || isUserInDraw;

//   const rewardAmount = isUserWinner
//     ? winnerPrize
//     : isUserInDraw
//     ? drawPrize
//     : 0;

//   const handleClaimReward = async () => {
//     // if (!isEligibleForReward || hasClaimedReward) return;
//     // setIsClaiming(true);
//     // try {
//     //   await onClaimReward();
//     // } catch (error) {
//     //   console.error("Failed to claim reward:", error);
//     // } finally {
//     //   setIsClaiming(false);
//     // }
//   };

//   const getGameResultDisplay = () => {
//     switch (gameResult) {
//       case "WhiteWins":
//         return {
//           title: "White Wins!",
//           description: `Winner: ${playerWhite.slice(
//             0,
//             8
//           )}...${playerWhite.slice(-8)}`,
//           color: "text-blue-600",
//           icon: Trophy,
//         };
//       case "BlackWins":
//         return {
//           title: "Black Wins!",
//           description: playerBlack
//             ? `Winner: ${playerBlack.slice(0, 8)}...${playerBlack.slice(-8)}`
//             : "Black player wins",
//           color: "text-purple-600",
//           icon: Trophy,
//         };
//       case "Draw":
//         return {
//           title: "Game Draw",
//           description: "Both players share the prize pool",
//           color: "text-gray-600",
//           icon: Trophy,
//         };
//       case "Abandoned":
//         return {
//           title: "Game Abandoned",
//           description: "Game was abandoned - no rewards",
//           color: "text-red-600",
//           icon: AlertCircle,
//         };
//       default:
//         return {
//           title: "Game Finished",
//           description: "Game completed",
//           color: "text-gray-600",
//           icon: Trophy,
//         };
//     }
//   };

//   const resultDisplay = getGameResultDisplay();
//   const ResultIcon = resultDisplay.icon;

//   if (!gameResult || !connected) return null;

//   return (
//     <Card className="border-2 border-dashed border-gray-200">
//       <CardHeader>
//         <CardTitle className="flex items-center gap-2">
//           <ResultIcon className={`w-5 h-5 ${resultDisplay.color}`} />
//           Game Result
//         </CardTitle>
//       </CardHeader>
//       <CardContent className="space-y-4">
//         {/* Game Result */}
//         <div className="text-center space-y-2">
//           <h3 className={`text-xl font-bold ${resultDisplay.color}`}>
//             {resultDisplay.title}
//           </h3>
//           <p className="text-sm text-muted-foreground">
//             {resultDisplay.description}
//           </p>
//         </div>

//         {/* Prize Distribution */}
//         {gameResult !== GameResult.Abandoned && (
//           <div className="space-y-2">
//             <h4 className="font-semibold">Prize Distribution:</h4>
//             {gameResult === GameResult.DrawByAgreement ? (
//               <div className="space-y-1 text-sm">
//                 <div className="flex justify-between">
//                   <span>Each Player:</span>
//                   <span className="font-semibold">
//                     {lamportsToSol(drawPrize)} SOL
//                   </span>
//                 </div>
//                 <div className="flex justify-between text-muted-foreground">
//                   <span>Platform Fee:</span>
//                   <span>{lamportsToSol(platformFee)} SOL</span>
//                 </div>
//               </div>
//             ) : (
//               <div className="space-y-1 text-sm">
//                 <div className="flex justify-between">
//                   <span>Winner Prize:</span>
//                   <span className="font-semibold text-green-600">
//                     {lamportsToSol(winnerPrize)} SOL
//                   </span>
//                 </div>
//                 <div className="flex justify-between text-muted-foreground">
//                   <span>Platform Fee:</span>
//                   <span>{lamportsToSol(platformFee)} SOL</span>
//                 </div>
//               </div>
//             )}
//           </div>
//         )}

//         {/* Reward Claim Section */}
//         {gameResult !== GameResult.Abandoned && (
//           <div className="space-y-3 pt-4 border-t">
//             {!connected ? (
//               <div className="text-center space-y-3">
//                 <p className="text-sm text-muted-foreground">
//                   Connect your wallet to claim rewards
//                 </p>
//                 <Button className="w-full">
//                   <Wallet className="w-4 h-4 mr-2" />
//                   Connect Wallet
//                 </Button>
//               </div>
//             ) : !isEligibleForReward ? (
//               <div className="text-center space-y-2">
//                 <Badge variant="outline" className="bg-gray-50">
//                   Not Eligible for Rewards
//                 </Badge>
//                 <p className="text-xs text-muted-foreground">
//                   You were not a participant in this game
//                 </p>
//               </div>
//             ) : hasClaimedReward ? (
//               <div className="text-center space-y-2">
//                 <Badge
//                   variant="outline"
//                   className="bg-green-50 text-green-700 border-green-200"
//                 >
//                   <CheckCircle className="w-3 h-3 mr-1" />
//                   Reward Claimed
//                 </Badge>
//                 <p className="text-sm font-semibold text-green-600">
//                   {lamportsToSol(rewardAmount)} SOL claimed successfully
//                 </p>
//                 <p className="text-xs text-muted-foreground">
//                   Reward has been transferred to your wallet
//                 </p>
//               </div>
//             ) : (
//               <div className="text-center space-y-3">
//                 <div className="space-y-1">
//                   <p className="text-sm font-semibold">You can claim:</p>
//                   <p className="text-2xl font-bold text-green-600">
//                     {lamportsToSol(rewardAmount)} SOL
//                   </p>
//                 </div>
//                 <Button
//                   onClick={handleClaimReward}
//                   disabled={isClaiming}
//                   className="w-full"
//                   size="lg"
//                 >
//                   {isClaiming ? (
//                     <>
//                       <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
//                       Claiming...
//                     </>
//                   ) : (
//                     <>
//                       <Trophy className="w-4 h-4 mr-2" />
//                       Claim Reward
//                     </>
//                   )}
//                 </Button>
//                 <p className="text-xs text-muted-foreground">
//                   Reward will be transferred to:{" "}
//                   {gameWallet?.publicKey?.slice(0, 8)}...
//                   {gameWallet?.publicKey?.slice(-8)}
//                 </p>
//               </div>
//             )}
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// }
