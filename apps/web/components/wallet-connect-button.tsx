"use client";

import { useState, useContext } from "react";
import {
  useWallets,
  useConnect,
  type UiWallet,
  type UiWalletAccount,
} from "@wallet-standard/react";
import { SelectedWalletAccountContext } from "./solana-provider";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogHeader,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { StandardConnect, StandardDisconnect } from "@wallet-standard/core";
import { ExternalLink, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

/** Utility function to compare wallet accounts */
function uiWalletAccountsAreSame(
  account1: UiWalletAccount,
  account2: UiWalletAccount
): boolean {
  return account1.address === account2.address;
}

/** Main Wallet Connection Component */
function WalletConnectButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { setSelectedWalletAccount } = useContext(SelectedWalletAccountContext);

  const handleAccountSelect = (account: UiWalletAccount | undefined) => {
    setSelectedWalletAccount(account);
    setIsDialogOpen(false);
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button
          size="lg"
          className="w-full bg-[#009fd1] hover:bg-[#007ba3] text-white transition-colors"
        >
          Connect Wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[420px] bg-[#1C1C1C] border-[#2C2C2C] text-white">
        <DialogHeader className="text-center space-y-4">
          <div className="mx-auto">
            <Image
              src="/quicknode.svg"
              alt="QuickNode Logo"
              width={64}
              height={64}
              className="p-2"
            />
          </div>
          <DialogTitle className="text-xl font-bold text-[#009fd1] mt-3">
            Connect Wallet
          </DialogTitle>
          <p className="text-sm text-gray-400 -mt-1 mb-2">
            Select a wallet to start staking your SOL
          </p>
        </DialogHeader>

        <Separator className="bg-[#2C2C2C] my-1" />

        <Card className="bg-transparent border-none shadow-none p-0 mb-1">
          <ConnectWalletDialog onAccountSelect={handleAccountSelect} />
        </Card>

        <div className="text-center space-y-3">
          <p className="text-sm text-gray-400">
            New to Solana?{" "}
            <Link
              href="https://docs.solana.com/wallet-guide"
              target="_blank"
              className="text-[#009fd1] hover:underline inline-flex items-center gap-1"
            >
              Learn about wallets
              <ExternalLink className="w-3 h-3" />
            </Link>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Dialog Displaying Wallet Options */
interface ConnectWalletDialogProps {
  onAccountSelect: (account: UiWalletAccount | undefined) => void;
}

function ConnectWalletDialog({ onAccountSelect }: ConnectWalletDialogProps) {
  const wallets = useWallets();

  const connectableWallets = wallets
    .filter(
      (wallet: UiWallet) =>
        wallet.features.includes(StandardConnect) &&
        wallet.features.includes(StandardDisconnect)
    )
    .reduce((unique: UiWallet[], wallet: UiWallet) => {
      const exists = unique.find((w) => w.name === wallet.name);
      if (!exists) {
        unique.push(wallet);
      }
      return unique;
    }, []);

  return (
    <div className="flex flex-col gap-2">
      {connectableWallets.length === 0 ? (
        <p className="text-sm text-gray-400 text-center">
          No compatible wallets found
        </p>
      ) : (
        connectableWallets.map((wallet: UiWallet) => (
          <WalletConnectItem
            key={wallet.name}
            wallet={wallet}
            onAccountSelect={onAccountSelect}
          />
        ))
      )}
    </div>
  );
}

/** Individual Wallet Connection Item */
interface WalletConnectItemProps {
  wallet: UiWallet;
  onAccountSelect: (account: UiWalletAccount | undefined) => void;
}

function WalletConnectItem({
  wallet,
  onAccountSelect,
}: WalletConnectItemProps) {
  const [isConnecting, connect] = useConnect(wallet);

  const handleClick = async () => {
    try {
      const existingAccounts = [...wallet.accounts];
      const nextAccounts = await connect();
      const newAccount = nextAccounts.find(
        (nextAccount) =>
          !existingAccounts.some((existingAccount) =>
            uiWalletAccountsAreSame(nextAccount, existingAccount)
          )
      );
      const accountToSelect = newAccount || nextAccounts[0];
      if (accountToSelect) {
        onAccountSelect(accountToSelect);
      }
    } catch (error) {
      console.error("Connection error:", error);
    }
  };

  return (
    <Button
      variant="ghost"
      size="lg"
      onClick={handleClick}
      disabled={isConnecting}
      className={`
        w-full h-auto p-5 my-1 justify-start gap-3 rounded-xl font-medium
        transition-all duration-200 ease-in-out
        ${
          isConnecting
            ? "bg-[#2C2C2C] text-gray-400 cursor-not-allowed"
            : "bg-[#242424] text-white hover:bg-[rgba(0,159,209,0.1)] hover:border-[#009fd1] hover:shadow-[0_2px_8px_rgba(0,159,209,0.15)] hover:-translate-y-0.5"
        }
        border border-[#2C2C2C] hover:border-[#009fd1]
      `}
    >
      <Image
        src={wallet.icon || "/placeholder.svg"}
        alt={wallet.name}
        width={32}
        height={32}
        className="rounded-lg"
      />
      <span className="flex-1 text-left">
        {isConnecting ? (
          <span className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Connecting...
          </span>
        ) : (
          wallet.name
        )}
      </span>
    </Button>
  );
}

export { WalletConnectButton };
