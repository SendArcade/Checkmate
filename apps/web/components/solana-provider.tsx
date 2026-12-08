"use client";

import {
  type Rpc,
  type ClusterUrl,
  // SolanaRpcApiMainnet,
  RpcSubscriptions,
  SolanaRpcSubscriptionsApi,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  SolanaRpcApi,
} from "@solana/kit";
import { devnet, mainnet, testnet } from "@solana/kit";
import {
  getUiWalletAccountStorageKey,
  UiWallet,
  uiWalletAccountBelongsToUiWallet,
  uiWalletAccountsAreSame,
  useDisconnect,
  useWallets,
  type UiWalletAccount,
} from "@wallet-standard/react";
import dynamic from "next/dynamic";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { PrivyProvider, PrivyClientConfig } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";

export type ChainContext = Readonly<{
  chain: `solana:${string}`;
  displayName: string;
  setChain?(chain: `solana:${string}`): void;
  solanaExplorerClusterName: "devnet" | "mainnet-beta" | "testnet";
  solanaRpcSubscriptionsUrl: ClusterUrl;
  solanaRpcUrl: ClusterUrl;
}>;

export const DEFAULT_CHAIN_CONFIG = Object.freeze({
  chain: "solana:devnet",
  displayName: "Devnet",
  solanaExplorerClusterName: "devnet",
  solanaRpcSubscriptionsUrl: devnet("wss://api.devnet.solana.com"),
  solanaRpcUrl: devnet(
    process.env.NEXT_PUBLIC_RPC_URL ?? "https://api.devnet.solana.com"
  ),
});

export const ChainContext = createContext<ChainContext>(DEFAULT_CHAIN_CONFIG);

const STORAGE_KEY = "chessmate:selected-chain";

export function ChainContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [chain, setChain] = useState(
    () => window.localStorage.getItem(STORAGE_KEY) ?? "solana:devnet"
  );

  const contextValue = useMemo<ChainContext>(() => {
    switch (chain) {
      case "solana:mainnet":
        if (process.env.REACT_EXAMPLE_APP_ENABLE_MAINNET === "true") {
          return {
            chain: "solana:mainnet",
            displayName: "Mainnet Beta",
            solanaExplorerClusterName: "mainnet-beta",
            solanaRpcSubscriptionsUrl: mainnet(
              "wss://api.mainnet-beta.solana.com"
            ),
            solanaRpcUrl: mainnet("https://api.mainnet-beta.solana.com"),
          };
        }
      // falls through
      case "solana:testnet":
        return {
          chain: "solana:testnet",
          displayName: "Testnet",
          solanaExplorerClusterName: "testnet",
          solanaRpcSubscriptionsUrl: testnet("wss://api.testnet.solana.com"),
          solanaRpcUrl: testnet("https://api.testnet.solana.com"),
        };
      case "solana:devnet":
      default:
        if (chain !== "solana:devnet") {
          window.localStorage.removeItem(STORAGE_KEY);
          console.error(`Unrecognized chain \`${chain}\``);
        }
        return DEFAULT_CHAIN_CONFIG;
    }
  }, [chain]);

  return (
    <ChainContext.Provider
      value={useMemo(
        () => ({
          ...contextValue,
          setChain(chain) {
            window.localStorage.setItem(STORAGE_KEY, chain);
            setChain(chain);
          },
        }),
        [contextValue]
      )}
    >
      {children}
    </ChainContext.Provider>
  );
}

export const RpcContext = createContext<{
  rpc: Rpc<SolanaRpcApi>;
  rpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>;
  erRpc: Rpc<SolanaRpcApi>;
  erRpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>;
}>({
  rpc: createSolanaRpc(devnet("https://api.devnet.solana.com")),
  rpcSubscriptions: createSolanaRpcSubscriptions(
    devnet("wss://api.devnet.solana.com")
  ),
  erRpc: createSolanaRpc(devnet("https://devnet.magicblock.app")),
  erRpcSubscriptions: createSolanaRpcSubscriptions(
    devnet("wss://devnet.magicblock.app")
  ),
});

type RpcContextProviderProps = Readonly<{
  children: React.ReactNode;
}>;

export function RpcContextProvider({ children }: RpcContextProviderProps) {
  const { solanaRpcSubscriptionsUrl, solanaRpcUrl } = useContext(ChainContext);
  return (
    <RpcContext.Provider
      // @ts-expect-error
      value={useMemo(
        () => ({
          rpc: createSolanaRpc(solanaRpcUrl),
          rpcSubscriptions: createSolanaRpcSubscriptions(
            solanaRpcSubscriptionsUrl
          ),
          erRpc: createSolanaRpc(devnet("https://devnet.magicblock.app")),
          erRpcSubscriptions: createSolanaRpcSubscriptions(
            devnet("wss://devnet.magicblock.app")
          ),
        }),
        [solanaRpcSubscriptionsUrl, solanaRpcUrl]
      )}
    >
      {children}
    </RpcContext.Provider>
  );
}

export type SelectedWalletAccountState = UiWalletAccount | undefined;

export const SelectedWalletAccountContext = createContext<{
  selectedWalletAccount: SelectedWalletAccountState;
  setSelectedWalletAccount: React.Dispatch<
    React.SetStateAction<SelectedWalletAccountState>
  >;
  disconnect: () => void;
}>({
  selectedWalletAccount: undefined,
  setSelectedWalletAccount: () => {
    /* empty */
  },
  disconnect: () => {
    /* empty */
  },
});

const WALLET_STORAGE_KEY = "checkmate:selected-wallet-and-address";

let wasSetterInvoked = false;

function getSavedWalletAccount(
  wallets: readonly UiWallet[]
): UiWalletAccount | undefined {
  if (wasSetterInvoked) {
    // After the user makes an explicit choice of wallet, stop trying to auto-select the
    // saved wallet, if and when it appears.
    return;
  }
  const savedWalletNameAndAddress =
    window.localStorage.getItem(WALLET_STORAGE_KEY);
  if (
    !savedWalletNameAndAddress ||
    typeof savedWalletNameAndAddress !== "string"
  ) {
    return;
  }
  const [savedWalletName, savedAccountAddress] =
    savedWalletNameAndAddress.split(":");
  if (!savedWalletName || !savedAccountAddress) {
    return;
  }
  for (const wallet of wallets) {
    if (wallet.name === savedWalletName) {
      for (const account of wallet.accounts) {
        if (account.address === savedAccountAddress) {
          return account;
        }
      }
    }
  }
}

/**
 * Saves the selected wallet account's storage key to the browser's local storage. In future
 * sessions it will try to return that same wallet account, or at least one from the same brand of
 * wallet if the wallet from which it came is still in the Wallet Standard registry.
 */
export function SelectedWalletAccountContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const wallets = useWallets();

  const [selectedWalletAccount, setSelectedWalletAccountInternal] =
    useState<SelectedWalletAccountState>(() => getSavedWalletAccount(wallets));

  const [isDisconnecting, disconnect] = useDisconnect(
    (selectedWalletAccount as unknown as UiWallet) || wallets[0]
  );

  const setSelectedWalletAccount: React.Dispatch<
    React.SetStateAction<SelectedWalletAccountState>
  > = (setStateAction) => {
    setSelectedWalletAccountInternal((prevSelectedWalletAccount) => {
      wasSetterInvoked = true;
      const nextWalletAccount =
        typeof setStateAction === "function"
          ? setStateAction(prevSelectedWalletAccount)
          : setStateAction;
      const accountKey = nextWalletAccount
        ? getUiWalletAccountStorageKey(nextWalletAccount)
        : undefined;
      if (accountKey) {
        window.localStorage.setItem(WALLET_STORAGE_KEY, accountKey);
      } else {
        window.localStorage.removeItem(WALLET_STORAGE_KEY);
      }
      return nextWalletAccount;
    });
  };

  useEffect(() => {
    const savedWalletAccount = getSavedWalletAccount(wallets);
    if (savedWalletAccount) {
      setSelectedWalletAccountInternal(savedWalletAccount);
    }
  }, [wallets]);

  const walletAccount = useMemo(() => {
    if (selectedWalletAccount) {
      for (const uiWallet of wallets) {
        for (const uiWalletAccount of uiWallet.accounts) {
          if (uiWalletAccountsAreSame(selectedWalletAccount, uiWalletAccount)) {
            return uiWalletAccount;
          }
        }
        if (
          uiWalletAccountBelongsToUiWallet(selectedWalletAccount, uiWallet) &&
          uiWallet.accounts[0]
        ) {
          // If the selected account belongs to this connected wallet, at least, then
          // select one of its accounts.
          return uiWallet.accounts[0];
        }
      }
    }
  }, [selectedWalletAccount, wallets]);

  const handleDisconnect = useCallback(() => {
    setSelectedWalletAccountInternal(undefined);
    disconnect();
  }, [setSelectedWalletAccountInternal, disconnect]);

  useEffect(() => {
    // If there is a selected wallet account but the wallet to which it belongs has since
    // disconnected, clear the selected wallet.
    if (selectedWalletAccount && !walletAccount) {
      setSelectedWalletAccountInternal(undefined);
    }
  }, [selectedWalletAccount, walletAccount]);

  return (
    <SelectedWalletAccountContext.Provider
      value={useMemo(
        () => ({
          selectedWalletAccount: walletAccount,
          setSelectedWalletAccount,
          disconnect,
        }),
        [walletAccount]
      )}
    >
      {children}
    </SelectedWalletAccountContext.Provider>
  );
}

export function SolanaProviderInternal({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ChainContextProvider>
      <SelectedWalletAccountContextProvider>
        <RpcContextProvider>
          <PrivyInternalProvider>{children}</PrivyInternalProvider>
        </RpcContextProvider>
      </SelectedWalletAccountContextProvider>
    </ChainContextProvider>
  );
}

export const SolanaProvider = dynamic(
  () =>
    import("@/components/solana-provider").then(
      (mod) => mod.SolanaProviderInternal
    ),
  {
    ssr: false,
  }
);

export function useChain(): ChainContext {
  const context = useContext(ChainContext);
  if (!context) {
    throw new Error("useChain must be used within a ChainContextProvider");
  }
  return context;
}

export function useRpc() {
  const context = useContext(RpcContext);
  if (!context) {
    throw new Error("useRpc must be used within a RpcContextProvider");
  }
  return context;
}

export function useSelectedWalletAccount(): {
  selectedWalletAccount: SelectedWalletAccountState;
  setSelectedWalletAccount: React.Dispatch<
    React.SetStateAction<SelectedWalletAccountState>
  >;
  disconnect: () => void;
} {
  const context = useContext(SelectedWalletAccountContext);
  if (!context) {
    throw new Error(
      "useSelectedWalletAccount must be used within a SelectedWalletAccountContextProvider"
    );
  }
  return context;
}

export function PrivyInternalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const privyConfig: PrivyClientConfig = useMemo(() => {
    return {
      embeddedWallets: {
        // createOnLogin: 'users-without-wallets',
        // requireUserPasswordOnCreate: true,
        // noPromptOnSignature: false,
        // showWalletUIs: true
      },
      loginMethods: ["wallet", "twitter"],
      appearance: {
        showWalletLoginFirst: true,
        walletChainType: "solana-only",
        theme: "dark",
        walletList: ["phantom", "solflare", "backpack"],
      },
      solanaClusters: [
        {
          name: "devnet",
          rpcUrl: process.env.NEXT_PUBLIC_RPC_URL,
        },
        {
          name: "mainnet-beta",
          rpcUrl: process.env.NEXT_PUBLIC_RPC_URL,
        },
      ],
      externalWallets: {
        solana: {
          connectors: toSolanaWalletConnectors(),
        },
      },
    };
  }, []);

  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID!}
      // clientId="your-app-client-id"
      config={privyConfig}
    >
      {children}
    </PrivyProvider>
  );
}
