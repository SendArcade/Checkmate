"use client";

import { useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { WalletIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSolanaWallets, useSessionSigners } from "@privy-io/react-auth";
import { useWallet } from "@/hooks/use-game-wallet";
import { toast } from "sonner";

interface CreateGameWalletDialogProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CreateGameWalletDialog({
  trigger,
  open,
  onOpenChange,
}: CreateGameWalletDialogProps) {
  const { createWallet } = useSolanaWallets();
  const { addSessionSigners } = useSessionSigners();
  const { wallet } = useWallet();
  const [isCreating, setIsCreating] = useState(false);
  const [isDelegating, setIsDelegating] = useState(false);

  const hasGameWallet = !!wallet;
  const isDelegated = !!wallet && wallet.delegated;

  const handleCreateAndDelegate = async () => {
    try {
      if (!hasGameWallet) {
        setIsCreating(true);
        await createWallet();
        toast.success("Game wallet created successfully");
        setIsCreating(false);

        toast.info("Please delegate your wallet to complete the setup");
      } else if (!isDelegated) {
        setIsDelegating(true);
        await addSessionSigners({
          address: wallet?.address,
          signers: [
            {
              signerId: process.env.NEXT_PUBLIC_SESSION_SIGNER_ID!,
              policyIds: [],
            },
          ],
        });
        toast.success("Successfully delegated game wallet");
        setIsDelegating(false);

        onOpenChange?.(false);
      } else {
        toast.info("Your game wallet is already set up and delegated");
        onOpenChange?.(false);
      }
    } catch (error) {
      console.error("Error in handleCreateAndDelegate:", error);

      if (isCreating) {
        toast.error("Failed to create game wallet");
        setIsCreating(false);
      }

      if (isDelegating) {
        toast.error("Failed to delegate game wallet");
        setIsDelegating(false);
      }
    }
  };

  const getButtonText = () => {
    if (isCreating) return "Creating...";
    if (isDelegating) return "Delegating...";

    if (!hasGameWallet) {
      return "Create Wallet & Delegate";
    } else if (!isDelegated) {
      return "Delegate Wallet";
    } else {
      return "Wallet Ready";
    }
  };

  const isLoading = isCreating || isDelegating;
  const isWalletReady = hasGameWallet && isDelegated;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            🔐 Create Your Game Wallet
          </DialogTitle>
          <DialogDescription className="text-left space-y-3 text-base leading-relaxed text-foreground">
            Creating a game wallet enables a seamless chess experience without
            interrupting your gameplay for wallet approvals on every move. This
            sets up an embedded wallet (powered by Privy) that you delegate to
            our system, allowing us to securely sign transactions on your
            behalf—no more popups from wallets like Phantom!
          </DialogDescription>
        </DialogHeader>

        {hasGameWallet && (
          <div className="p-3 rounded-lg border bg-muted/30">
            <div className="flex items-center gap-2 mb-2">
              <WalletIcon className="h-4 w-4" />
              <span className="font-medium text-sm">Game Wallet Status</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Wallet: {wallet.address.slice(0, 8)}...
                {wallet.address.slice(-8)}
              </span>
              <span
                className={cn(
                  "text-xs px-2 py-1 rounded",
                  isDelegated
                    ? "bg-green-500/20 text-green-500"
                    : "bg-yellow-500/20 text-yellow-500"
                )}
              >
                {isDelegated ? "Delegated" : "Not Delegated"}
              </span>
            </div>
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <DialogClose asChild>
            <Button variant="ghost" disabled={isLoading}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            onClick={handleCreateAndDelegate}
            disabled={isLoading || isWalletReady}
            className={cn(isWalletReady && "bg-green-600 hover:bg-green-700")}
          >
            {getButtonText()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
