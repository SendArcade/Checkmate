"use client";

import { useLogin, useLogout, useSessionSigners } from "@privy-io/react-auth";
import { useSolanaWallets } from "@privy-io/react-auth/solana";
import { Button } from "@/components/ui/button";
import {
  ChevronDown,
  LogOut,
  User,
  CheckCircle,
  CopyIcon,
  ExternalLinkIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useWallet } from "@/hooks/use-game-wallet";
import { truncateWallet } from "@/lib/utils";
import { useBalance, useSplBalance } from "@/hooks/use-balance";
import { USDC } from "@/lib/common";
import { useState } from "react";
import { toast } from "sonner";

export function ConnectWalletButton() {
  const { ready, authenticated, user, wallet } = useWallet();
  const { login } = useLogin();
  const { logout } = useLogout();
  const { createWallet } = useSolanaWallets();
  const [isCreatingWallet, setIsCreatingWallet] = useState(false);
  const { addSessionSigners, removeSessionSigners } = useSessionSigners();
  const [isDelegating, setIsDelegating] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);

  const disableLogin = !ready || (ready && authenticated);
  const hasGameWallet = !!wallet;
  const isDelegated = !!wallet && wallet.delegated;

  const { data: gameBalance = 0 } = useBalance(wallet?.address);
  const { data: gameSplBalance } = useSplBalance(wallet?.address, USDC.address);

  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  const handleCopyAddress = (address: string) => {
    copyToClipboard(address);
    setCopiedAddress(address);
    setTimeout(() => setCopiedAddress(null), 2000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="flex items-center gap-4">
      {!authenticated ? (
        <Button disabled={disableLogin} onClick={() => login()} size="lg">
          Connect Wallet
        </Button>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2">
              <User className="w-3 h-3 text-white" />
              <span className="text-sm">
                {wallet
                  ? truncateWallet(wallet.address, 8, true)
                  : user?.wallet?.address
                    ? truncateWallet(user?.wallet?.address, 8, true)
                    : "--"}
              </span>
              {wallet &&
                (isDelegated ? (
                  <span className="bg-green-500/20 text-green-500 text-xs px-1.5 py-0.5 rounded">
                    Delegated
                  </span>
                ) : (
                  <span className="bg-yellow-500/20 text-yellow-500 text-xs px-1.5 py-0.5 rounded">
                    Not Delegated
                  </span>
                ))}
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center" className="w-56">
            {hasGameWallet ? (
              <div className="px-2 py-1.5">
                <p className="text-sm text-muted-foreground mb-1">
                  Game wallet
                </p>
                <div className="flex items-center gap-4 justify-between mb-4">
                  <p className="text-sm font-semibold">
                    {wallet.address
                      ? truncateWallet(wallet.address, 8, true)
                      : "--"}
                  </p>

                  <div className="flex items-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (wallet.address) {
                          handleCopyAddress(wallet.address);
                        }
                      }}
                      className="size-8 p-0"
                    >
                      {copiedAddress === wallet.address ? (
                        <CheckCircle className="size-3" />
                      ) : (
                        <CopyIcon className="size-3" />
                      )}
                    </Button>
                    <a
                      href={`https://solscan.io/account/${
                        wallet.address ?? ""
                      }?cluster=devnet`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 p-0"
                      >
                        <ExternalLinkIcon />
                      </Button>
                    </a>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-1">
                  {gameBalance} SOL
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  {gameSplBalance} USDC
                </p>
                <Button
                  onClick={async () => {
                    try {
                      if (isDelegated) {
                        setIsRevoking(true);
                        await removeSessionSigners({
                          address: wallet?.address,
                        });
                        toast.success("Successfully revoked game wallet");
                      } else {
                        setIsDelegating(true);
                        await addSessionSigners({
                          address: wallet?.address,
                          signers: [
                            {
                              signerId:
                                process.env.NEXT_PUBLIC_SESSION_SIGNER_ID!,
                              policyIds: [],
                            },
                          ],
                        });
                        toast.success("Successfully delegated game wallet");
                      }
                    } catch (error) {
                      console.error(error);
                      toast.error(
                        isDelegated
                          ? "Failed to revoke game wallet"
                          : "Failed to delegate game wallet"
                      );
                    } finally {
                      setIsRevoking(false);
                      setIsDelegating(false);
                    }
                  }}
                  className="w-full mb-2"
                  disabled={isDelegating || isRevoking}
                  size="sm"
                >
                  {isRevoking
                    ? "Revoking..."
                    : isDelegating
                      ? "Delegating..."
                      : isDelegated
                        ? "Revoke"
                        : "Delegate"}
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button size="sm" variant="link" className="w-full text-xs">
                      Why do I need a game wallet?
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent
                    className="w-80 text-sm bg-background text-foreground p-4 border border-border"
                    side="bottom"
                  >
                    <p>
                      Creating a game wallet enables a seamless chess experience
                      without interrupting your gameplay for wallet approvals on
                      every move. <br />
                      <br />
                      This sets up an embedded wallet (powered by{" "}
                      <a
                        href="https://www.privy.io/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Privy
                      </a>
                      ) that you delegate to our system, allowing us to securely
                      sign transactions on your behalf—no more popups from
                      wallets like Phantom!
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            ) : (
              <div className="px-2 py-1.5">
                <p className="text-sm text-muted-foreground mb-1">
                  Connected Wallet
                </p>
                <div className="w-full flex items-center justify-between gap-4 mb-4">
                  <p className="text-sm font-semibold">
                    {user?.wallet?.address
                      ? truncateWallet(user?.wallet?.address, 8, true)
                      : "Not connected"}
                  </p>

                  <div className="flex items-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (user?.wallet?.address) {
                          handleCopyAddress(user.wallet.address);
                        }
                      }}
                      className="size-8 p-0"
                    >
                      {copiedAddress === user?.wallet?.address ? (
                        <CheckCircle className="size-3" />
                      ) : (
                        <CopyIcon className="size-3" />
                      )}
                    </Button>
                    <a
                      href={`https://solscan.io/account/${
                        user?.wallet?.address ?? ""
                      }?cluster=devnet`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 p-0"
                      >
                        <ExternalLinkIcon />
                      </Button>
                    </a>
                  </div>
                </div>
                <Button
                  onClick={async () => {
                    try {
                      setIsCreatingWallet(true);
                      await createWallet();
                      toast.success("Game wallet created successfully");
                      setIsCreatingWallet(false);
                    } catch (error) {
                      setIsCreatingWallet(false);
                      console.error(error);
                      toast.error("Failed to create game wallet");
                    }
                  }}
                  className="w-full mb-2"
                  size="sm"
                  disabled={isCreatingWallet}
                >
                  {isCreatingWallet ? "Creating..." : "Create Game Wallet"}
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button size="sm" variant="link" className="w-full text-xs">
                      Why do I need a game wallet?
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent
                    className="w-80 text-sm bg-background text-foreground p-4 border border-border"
                    side="bottom"
                  >
                    <p>
                      Creating a game wallet enables a seamless chess experience
                      without interrupting your gameplay for wallet approvals on
                      every move. <br />
                      <br />
                      This sets up an embedded wallet (powered by{" "}
                      <a
                        href="https://www.privy.io/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Privy
                      </a>
                      ) that you delegate to our system, allowing us to securely
                      sign transactions on your behalf—no more popups from
                      wallets like Phantom!
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-red-600">
              <LogOut className="text-red-600 w-4 h-4 mr-2" />
              Disconnect
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
