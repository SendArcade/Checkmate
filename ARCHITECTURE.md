# Onchain Chess — architecture

A fully on-chain chess.com clone. Every game rule, clock, escrow deposit and payout is
enforced by a Solana program — the web app is only a view + transaction signer.

Built on top of [SendArcade/Checkmate](https://github.com/SendArcade/Checkmate)
(all branches reviewed; `main` is the merged, most complete state).

```
apps/web  ──tx──▶  Solana (MagicBlock ephemeral rollup for moves)  ◀──index── apps/indexer ──▶ Postgres ──▶ REST API ──▶ apps/web (lobby/leaderboard/profile)
                     └── Chess program (Anchor) ── GameAccount + MoveHistory PDAs
```

## Components

| Path | What it is | Origin |
|---|---|---|
| `packages/program` | Anchor program `chess` (`FLZ9jU8…w1Sm`): full chess rules in `utils.rs` (legal moves, check/checkmate, castling, en passant, promotion, 50-move, repetition), escrow vaults, platform/integrator fees, draw offers. Uses MagicBlock `#[ephemeral]` so `make_move` commits to an ephemeral rollup with ~10–50 ms latency and settles to L1. | Checkmate `main` |
| `packages/sdk` | `@checkmate/sdk` — codama-generated TypeScript SDK (`@solana/kit`): instruction builders (`createGameIx`, `joinGameIx`, `makeMoveIx`, `offerDrawIx`, …), PDA helpers, account decoders, gpa queries. | Checkmate `main` |
| `apps/indexer` | Fastify + drizzle indexer: listens to the program, stores games/moves/players in Postgres, serves `/api/games`, `/api/games/:id`, `/api/players/:pubkey` (stats + Elo), `/api/leaderboard`. | Checkmate `main` / `feat/indexer` |
| `apps/web` | Next.js 15 chess.com-style client (this repo's new UI): lobby with time controls + stakes + matchmaking, live/open games, games browser, leaderboard, player profiles, and the game room (board, SAN move list, clocks, resign/draw/claim/rematch). Privy embedded wallets = chess.com-style accounts. | New, reusing Checkmate `main` infra |

## On-chain game flow

1. `create_game` — creator deposits `entry_fee` (USDC) into a per-game token vault PDA; game PDA `["game", integrator_id, game_id]` + `MoveHistory` PDA are created; status `WaitingForPlayer`.
2. `join_game` — opponent deposits the same fee; status `InProgress`, clocks start.
3. `make_move(from, to, promotion)` — signed by the player to move; the program validates the full chess ruleset on-chain (incl. leaving your king in check), updates board/clocks, appends to `MoveHistory`, and detects checkmate/stalemate/50-move/repetition/insufficient material. Executed on a MagicBlock ephemeral rollup (`#[commit]`) for real-time feel, settled to L1.
4. `offer_draw` / `accept_draw` / `reject_draw`, `forfeit_game` (resign), `cancel_game` (pre-start refund).
5. `claim_winnings` — after the game ends, winner (or both players on a draw) pulls the pool minus platform/integrator fees from the vault.

Time controls are enforced on-chain: `time_used_*` + `last_move_at` + per-player limits;
a move submitted after your flag fails with `TimeExpired`, and the account can be
finished as `TimedOut`.

## chess.com features mapped to on-chain data

| chess.com feature | Here |
|---|---|
| Play now (bullet/blitz/rapid) | `findOrCreateGame` (`apps/web/lib/matchmaking.ts`): joins an open game with the same time control + stake, else creates one |
| Open challenges / game browser | `/games` — indexer `/api/games` with filters, search, pagination |
| Live games sidebar | `/` — indexer, auto-refreshing |
| Leaderboard / ratings | `/leaderboard`, Elo maintained by indexer `/api/leaderboard` |
| Player profile + history | `/u/[address]` — indexer `/api/players/:pubkey` |
| Game page: board, move list, clocks | `/game/[id]` — board state + `MoveHistory` read on-chain; SAN and legal-move hints computed client-side with chess.js (program remains the arbiter); clocks computed from on-chain `time_used_*`/`last_move_at` |
| Stakes / prizes | SPL-token escrow in the program; `claim_winnings` pays out on-chain |
| Login | Privy embedded Solana wallet (email/social/wallet) |

## Run it

```bash
pnpm install
pnpm --filter @checkmate/sdk build     # generate codama client + dist
cp .env.example .env                   # fill in Privy keys + RPCs

# indexer (needs Postgres; see apps/indexer/docker-compose.yml)
pnpm --filter indexer dev

# web
pnpm dev:web
```

Program deployment (optional — devnet program id is baked in; to deploy your own,
change `declare_id!` + `Anchor.toml` and run `anchor deploy`):

```bash
cd packages/program && anchor build && anchor deploy
```
