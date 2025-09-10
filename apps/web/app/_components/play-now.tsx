"use client";

import CreateGameDialog from "@/app/_components/create-game-dialog";
import { CreateGameWalletDialog } from "@/components/create-game-wallet-dialog";
import { useWallet } from "@/hooks/use-game-wallet";
import { PlusIcon } from "lucide-react";
import { ButtonHTMLAttributes, forwardRef } from "react";

export function PlayNow() {
  const { ready, authenticated, wallet, login } = useWallet();

  return (
    <div className="space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-bold text-white leading-tight">
          Play now
        </h1>

        <div className="flex justify-between text-sm">
          <div className="flex flex-col items-center justify-center">
            <span className="text-white font-semibold">--</span>
            <span className="text-muted-foreground ml-1">Games today</span>
          </div>
          <div className="flex flex-col items-center justify-center">
            <span className="text-white font-semibold">--</span>
            <span className="text-muted-foreground ml-1">Playing now</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {!authenticated ? (
          <PlayButton
            disabled={!ready || (ready && authenticated)}
            onClick={login}
          />
        ) : wallet?.delegated ? (
          <CreateGameDialog>
            <PlayButton />
          </CreateGameDialog>
        ) : (
          <CreateGameWalletDialog trigger={<PlayButton />} />
        )}
      </div>
    </div>
  );
}

const PlayButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement>
>((props, ref) => (
  <button
    {...props}
    ref={ref}
    className={`
        relative w-full border-none bg-transparent p-0 cursor-pointer 
        outline-offset-4 transition-all duration-250 select-none
        hover:brightness-110 focus:outline-none focus-visible:outline-2
        group
      `}
  >
    <span
      className="
          absolute top-0 left-0 w-full h-full rounded-xl
          bg-black/25 will-change-transform translate-y-0.5
          transition-transform duration-600 ease-[cubic-bezier(0.3,0.7,0.4,1)]
          group-hover:translate-y-1 group-hover:transition-transform group-hover:duration-250 group-hover:ease-[cubic-bezier(0.3,0.7,0.4,1.5)]
          group-active:translate-y-px group-active:transition-transform group-active:duration-[34ms]
        "
    />

    <span
      className="
          absolute top-0 left-0 w-full h-full rounded-xl
          bg-gradient-to-l from-green-900 via-green-700 to-green-900
        "
    />

    <span
      className="
          relative px-7 py-3 rounded-xl text-lg text-white
          bg-primary will-change-transform -translate-y-1
          transition-transform duration-600 ease-[cubic-bezier(0.3,0.7,0.4,1)]
          group-hover:-translate-y-1.5 group-hover:transition-transform group-hover:duration-250 group-hover:ease-[cubic-bezier(0.3,0.7,0.4,1.5)]
          group-active:-translate-y-0.5 group-active:transition-transform group-active:duration-[34ms]
          flex items-center justify-center gap-2
        "
    >
      <span className="text-xl">
        <PlusIcon />
      </span>
      <span>New game</span>
    </span>
  </button>
));

PlayButton.displayName = "PlayButton";
