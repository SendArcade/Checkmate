"use client";

import { useContext } from "react";
import { useWallets, useDisconnect, UiWallet } from "@wallet-standard/react";
import { SelectedWalletAccountContext } from "@/components/solana-provider";
import { Button } from "./ui/button";

function WalletDisconnectButton() {
  // @ts-ignore
  const [selectedWalletAccount, setSelectedWalletAccount] = useContext(
    SelectedWalletAccountContext
  );
  const wallets = useWallets();
  const wallet = wallets.find((w: UiWallet) =>
    w.accounts.some((a) => a.address === selectedWalletAccount?.address)
  );
  // @ts-expect-error
  const [isDisconnecting, disconnect] = useDisconnect(wallet || wallets[0]);

  if (!wallet || !selectedWalletAccount) return null;

  const handleDisconnect = async () => {
    try {
      await disconnect();
      setSelectedWalletAccount(undefined);
    } catch (error) {
      console.error("Disconnection error:", error);
    }
  };

  return (
    <Button onClick={handleDisconnect} disabled={isDisconnecting}>
      {isDisconnecting ? "Disconnecting..." : "Disconnect"}
    </Button>
  );
}

export { WalletDisconnectButton };
