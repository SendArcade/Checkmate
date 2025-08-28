// "use client";

// import { useEffect, useState } from "react";
// import { useWallet } from "@/hooks/use-game-wallet";
// import { useConnection } from "@solana/wallet-adapter-react";

// import { Alert, AlertDescription } from "@/components/ui/alert";
// import {
//   Dialog,
//   DialogContent,
//   DialogDescription,
//   DialogHeader,
//   DialogTitle,
// } from "@/components/ui/dialog";
// import {
//   Card,
//   CardContent,
//   CardHeader,
//   CardTitle,
//   CardDescription,
// } from "@/components/ui/card";
// import {
//   AlertTriangleIcon,
//   CopyIcon,
//   ExternalLinkIcon,
//   WalletIcon,
// } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Badge } from "@/components/ui/badge";
// import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
// import { toast } from "sonner";

// export function GameWalletManager() {
//   const { connection } = useConnection();
//   const {
//     connected,
//     publicKey,
//     sendTransaction,
//     gameWallet,
//     isFirstTime,
//     isLoading,
//     balance,
//     isLowBalance,
//     refreshBalance,
//   } = useGameWallet();

//   const [showFirstTimeDialog, setShowFirstTimeDialog] = useState(false);
//   const [showLowBalanceDialog, setShowLowBalanceDialog] = useState(false);

//   // Handle first time dialog
//   useEffect(() => {
//     if (connected && isFirstTime && gameWallet) {
//       setShowFirstTimeDialog(true);
//     }
//   }, [connected, isFirstTime, gameWallet]);

//   // Handle low balance dialog
//   useEffect(() => {
//     if (connected && !isFirstTime && isLowBalance && gameWallet) {
//       setShowLowBalanceDialog(true);
//     }
//   }, [connected, isFirstTime, isLowBalance, gameWallet]);

//   const handleDeposit = async () => {
//     if (!gameWallet || !publicKey || !sendTransaction) return;

//     try {
//       const {
//         context: { slot: minContextSlot },
//         value: { blockhash, lastValidBlockHeight },
//       } = await connection.getLatestBlockhashAndContext();

//       const transaction = new Transaction({
//         feePayer: publicKey,
//         recentBlockhash: blockhash,
//       }).add(
//         SystemProgram.transfer({
//           fromPubkey: publicKey,
//           toPubkey: new PublicKey(gameWallet.publicKey),
//           lamports: 0.5 * 1e9, // 0.5 SOL in lamports
//         })
//       );

//       const signature = await sendTransaction(transaction, connection, {
//         minContextSlot,
//       });
//       await connection.confirmTransaction({
//         blockhash,
//         lastValidBlockHeight,
//         signature,
//       });

//       await refreshBalance();

//       toast.success("Deposit successful! Your wallet is funded.");
//     } catch (error) {
//       console.error("Error handling deposit:", error);
//       toast.error("Failed to deposit SOL. Please try again.");
//     }
//   };

//   if (!connected || !publicKey) {
//     return null;
//   }

//   return (
//     <>
//       <FirstTimeWalletDialog
//         open={showFirstTimeDialog}
//         onOpenChange={setShowFirstTimeDialog}
//         gameWallet={gameWallet}
//         onDeposit={handleDeposit}
//         balance={balance}
//       />

//       <LowBalanceDialog
//         open={showLowBalanceDialog}
//         onOpenChange={setShowLowBalanceDialog}
//         gameWallet={gameWallet}
//         onDeposit={handleDeposit}
//         onRefresh={refreshBalance}
//         isRefreshing={isLoading}
//         balance={balance}
//       />
//     </>
//   );
// }

// interface GameWallet {
//   publicKey: string;
//   privateKey: string;
// }

// interface FirstTimeWalletDialogProps {
//   open: boolean;
//   onOpenChange: (open: boolean) => void;
//   gameWallet: GameWallet | null;
//   balance: number;
//   onDeposit: () => void;
// }

// interface LowBalanceDialogProps {
//   open: boolean;
//   onOpenChange: (open: boolean) => void;
//   gameWallet: GameWallet | null;
//   onDeposit: () => void;
//   onRefresh: () => void;
//   isRefreshing: boolean;
//   balance: number;
// }

// function FirstTimeWalletDialog({
//   open,
//   onOpenChange,
//   gameWallet,
//   onDeposit,
//   balance,
// }: FirstTimeWalletDialogProps) {
//   const [copiedKey, setCopiedKey] = useState<string | null>(null);

//   const copyToClipboard = async (text: string, label: string) => {
//     try {
//       await navigator.clipboard.writeText(text);
//       setCopiedKey(label);
//       setTimeout(() => setCopiedKey(null), 2000);
//     } catch (err) {
//       console.error("Failed to copy text: ", err);
//     }
//   };

//   if (!gameWallet) return null;

//   return (
//     <Dialog open={open} onOpenChange={onOpenChange}>
//       <DialogContent className="max-w-2xl">
//         <DialogHeader>
//           <DialogTitle className="flex items-center gap-2">
//             <WalletIcon className="h-5 w-5 text-primary" />
//             Welcome! Your Game Wallet is Ready
//           </DialogTitle>
//           <DialogDescription>
//             We've created a new Solana wallet for your gaming experience. Keep
//             your private key safe!
//           </DialogDescription>
//         </DialogHeader>

//         <div className="space-y-6">
//           <Card>
//             <CardHeader>
//               <CardTitle className="text-lg flex items-center gap-2">
//                 <Badge variant="secondary">New Wallet</Badge>
//               </CardTitle>
//               <CardDescription>
//                 This wallet will be used for all in-game transactions
//               </CardDescription>
//             </CardHeader>
//             <CardContent className="space-y-4">
//               <div className="space-y-2">
//                 <Label htmlFor="publicKey">Public Key (Wallet Address)</Label>
//                 <div className="flex gap-2">
//                   <Input
//                     id="publicKey"
//                     value={gameWallet.publicKey}
//                     readOnly
//                     className="font-mono text-sm"
//                   />
//                   <Button
//                     variant="outline"
//                     size="icon"
//                     onClick={() =>
//                       copyToClipboard(gameWallet.publicKey, "public")
//                     }
//                   >
//                     <CopyIcon className="h-4 w-4" />
//                   </Button>
//                   <Button variant="outline" size="icon">
//                     <ExternalLinkIcon className="h-4 w-4" />
//                   </Button>
//                 </div>
//                 {copiedKey === "public" && (
//                   <p className="text-sm text-green-600">Public key copied!</p>
//                 )}
//               </div>

//               <div className="space-y-2">
//                 <Label htmlFor="privateKey">Private Key (Keep Secret!)</Label>
//                 <div className="flex gap-2">
//                   <Input
//                     id="privateKey"
//                     value={gameWallet.privateKey}
//                     readOnly
//                     type="password"
//                     className="font-mono text-sm"
//                   />
//                   <Button
//                     variant="outline"
//                     size="icon"
//                     onClick={() =>
//                       copyToClipboard(gameWallet.privateKey, "private")
//                     }
//                   >
//                     <CopyIcon className="h-4 w-4" />
//                   </Button>
//                 </div>
//                 {copiedKey === "private" && (
//                   <p className="text-sm text-green-600">Private key copied!</p>
//                 )}
//               </div>

//               <div className="p-3 bg-muted rounded-lg">
//                 <p className="text-sm font-medium">Current Balance</p>
//                 <p className="text-2xl font-bold">{balance.toFixed(4)} SOL</p>
//               </div>
//             </CardContent>
//           </Card>

//           <Alert>
//             <AlertTriangleIcon className="h-4 w-4" />
//             <AlertDescription>
//               <strong>Important:</strong> You need at least 0.5 SOL in this
//               wallet to play the game. Please deposit some SOL to get started!
//             </AlertDescription>
//           </Alert>

//           <div className="flex gap-3 justify-end">
//             <Button variant="outline" onClick={() => onOpenChange(false)}>
//               I'll Deposit Later
//             </Button>
//             <Button onClick={onDeposit} className="bg-primary">
//               Deposit 0.5 SOL Now
//             </Button>
//           </div>
//         </div>
//       </DialogContent>
//     </Dialog>
//   );
// }

// function LowBalanceDialog({
//   open,
//   onOpenChange,
//   gameWallet,
//   onDeposit,
//   onRefresh,
//   isRefreshing,
//   balance,
// }: LowBalanceDialogProps) {
//   if (!gameWallet) return null;

//   return (
//     <Dialog open={open} onOpenChange={onOpenChange}>
//       <DialogContent className="max-w-lg">
//         <DialogHeader>
//           <DialogTitle className="flex items-center gap-2 text-amber-600">
//             <AlertTriangleIcon className="h-5 w-5" />
//             Low Balance Warning
//           </DialogTitle>
//           <DialogDescription>
//             Your game wallet balance is below the required minimum of 0.1 SOL
//           </DialogDescription>
//         </DialogHeader>

//         <div className="space-y-4">
//           <Card className="border-amber-200 bg-amber-50">
//             <CardContent className="pt-6">
//               <div className="text-center space-y-2">
//                 <div className="text-sm text-amber-700">Current Balance</div>
//                 <div className="text-3xl font-bold text-amber-800">
//                   {balance.toFixed(4)} SOL
//                 </div>
//                 <div className="text-sm text-amber-600">
//                   Minimum required: 0.1 SOL
//                 </div>
//               </div>
//             </CardContent>
//           </Card>

//           <div className="space-y-2">
//             <Label>Your Game Wallet Address</Label>
//             <div className="flex gap-2">
//               <Input
//                 value={gameWallet.publicKey}
//                 readOnly
//                 className="font-mono text-sm"
//               />
//               <Button
//                 variant="outline"
//                 size="icon"
//                 onClick={() =>
//                   navigator.clipboard.writeText(gameWallet.publicKey)
//                 }
//               >
//                 <CopyIcon className="h-4 w-4" />
//               </Button>
//             </div>
//           </div>

//           <Alert>
//             <AlertDescription>
//               Please deposit at least {(0.1 - balance).toFixed(4)} SOL to
//               continue playing the game.
//             </AlertDescription>
//           </Alert>

//           <div className="flex gap-3 justify-end">
//             <Button
//               variant="outline"
//               onClick={onRefresh}
//               disabled={isRefreshing}
//             >
//               {isRefreshing ? "Checking..." : "Check Balance"}
//             </Button>
//             <Button onClick={onDeposit}>Deposit 0.5 SOL</Button>
//           </div>
//         </div>
//       </DialogContent>
//     </Dialog>
//   );
// }
