# Onchain Chess — a fully on-chain chess.com clone

Play bullet, blitz and rapid chess where **every move, clock tick, escrow deposit and
payout lives on Solana**. No game server can alter a result: the Anchor program
(`packages/program`, from [SendArcade/Checkmate](https://github.com/SendArcade/Checkmate))
enforces the complete chess ruleset on-chain, and moves run on a MagicBlock ephemeral
rollup for real-time feel before settling to L1.

## Features

- **Play now matchmaking** — pick a time control (1|0 … 15|10) and a stake (free or USDC);
  the app joins an open on-chain game with the same settings or creates a new one
- **Live games & open challenges** lobby, auto-refreshing from the indexer
- **Games browser** — filter live/open/finished, search by player, pagination
- **Game room** — interactive board, SAN move list replayed from the on-chain move
  history, live clocks computed from on-chain time state, resign / draw offer /
  accept / reject / claim winnings / rematch
- **Leaderboard** with Elo ratings and **player profiles** with full history
- **Escrowed stakes** — entry fees are locked in a per-game token vault and paid out
  on-chain to the winner (minus platform fee)
- **Login like chess.com** — Privy embedded Solana wallets (email / social / wallet)

## Repo layout

```
apps/web          Next.js 15 client (lobby, games, leaderboard, profile, game room)
apps/indexer      Fastify + Postgres indexer → REST API (games, players, leaderboard)
packages/program  Anchor chess program (full rules + escrow + draw + clocks)
packages/sdk      @checkmate/sdk — TypeScript SDK (codama/@solana/kit)
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full design and the Checkmate
branch-by-branch analysis.

## Quick start

```bash
pnpm install
pnpm --filter @checkmate/sdk build
cp .env.example .env        # add Privy keys + RPC URLs
pnpm --filter indexer dev   # Postgres via apps/indexer/docker-compose.yml
pnpm dev:web                # http://localhost:3000
```

## How a game works on-chain

`create_game` (escrow deposit) → `join_game` (second deposit, clocks start) →
`make_move` (full rules validated in the program, committed to an ephemeral rollup) →
`offer/accept/reject_draw`, `forfeit_game`, or game end detected by the program
(checkmate/stalemate/50-move/repetition/insufficient material/timeout) →
`claim_winnings` pays the pool from the vault.
