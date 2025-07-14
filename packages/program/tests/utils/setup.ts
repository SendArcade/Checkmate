import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  PublicKey,
  Keypair,
  Connection,
  ComputeBudgetProgram,
} from "@solana/web3.js";
import { Chess } from "../../target/types/chess";
import { setupTokens } from "./token";
import { setupPlatformConfig, setupIntegrator } from "./accounts";
import BN from "bn.js";
import {
  findGameAuthorityPDA,
  findGamePDA,
  findMoveHistoryPDA,
  findTokenVaultPDA,
} from "./pda";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { displayBoard } from "./helper";
import { indexToAlgebraic } from "./board";

/**
 * Create all accounts needed for testing
 * @returns All keypairs, accounts, and program instances needed for tests
 */
export async function setupTestEnvironment(): Promise<{
  program: Program<Chess>;
  connection: Connection;
  payer: Keypair;
  admin: Keypair;
  integrator: Keypair;
  playerWhite: Keypair;
  playerBlack: Keypair;
  mint: Keypair;
  tokenAccounts: Map<string, PublicKey>;
}> {
  // Set up program and connection
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.chess as Program<Chess>;
  const connection = provider.connection;

  // Create keypairs for all roles
  const payer = anchor.web3.Keypair.generate();
  const admin = anchor.web3.Keypair.generate();
  const integrator = anchor.web3.Keypair.generate();
  const playerWhite = anchor.web3.Keypair.generate();
  const playerBlack = anchor.web3.Keypair.generate();

  // Fund all accounts
  const airdropAmount = 10_000_000_000; // 10 SOL
  const accounts = [payer, admin, integrator, playerWhite, playerBlack];

  for (const account of accounts) {
    const signature = await connection.requestAirdrop(
      account.publicKey,
      airdropAmount
    );
    await connection.confirmTransaction(signature);
  }

  // Set up tokens
  const { mint, tokenAccounts } = await setupTokens(
    connection,
    payer,
    [admin, integrator, playerWhite, playerBlack],
    BigInt(1_000_000_000_000) // 10 tokens with 9 decimals
  );

  return {
    program,
    connection,
    payer,
    admin,
    integrator,
    playerWhite,
    playerBlack,
    mint,
    tokenAccounts,
  };
}

/**
 * Create all accounts needed for testing
 * @returns All keypairs, accounts, and program instances needed for tests
 */
export async function setupTestEnvironmentWithConfig(): Promise<{
  program: Program<Chess>;
  connection: Connection;
  payer: Keypair;
  admin: Keypair;
  integrator: Keypair;
  playerWhite: Keypair;
  playerBlack: Keypair;
  mint: Keypair;
  tokenAccounts: Map<string, PublicKey>;
  platformConfig: PublicKey;
  integratorConfig: PublicKey;
  integratorId: PublicKey;
}> {
  // Set up program and connection
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.chess as Program<Chess>;
  const connection = provider.connection;

  // Create keypairs for all roles
  const payer = anchor.web3.Keypair.generate();
  const admin = anchor.web3.Keypair.generate();
  const integrator = anchor.web3.Keypair.generate();
  const playerWhite = anchor.web3.Keypair.generate();
  const playerBlack = anchor.web3.Keypair.generate();

  // Fund all accounts
  const airdropAmount = 10_000_000_000; // 10 SOL
  const accounts = [payer, admin, integrator, playerWhite, playerBlack];

  for (const account of accounts) {
    const signature = await connection.requestAirdrop(
      account.publicKey,
      airdropAmount
    );
    await connection.confirmTransaction(signature);
  }

  // Set up tokens
  const { mint, tokenAccounts } = await setupTokens(
    connection,
    payer,
    [admin, integrator, playerWhite, playerBlack],
    BigInt(1_000_000_000_000) // 10 tokens with 9 decimals
  );

  // Set up platform config
  const platformConfig = await setupPlatformConfig(program, admin);

  // Set up integrator
  const integratorId = integrator.publicKey;
  const integratorConfig = await setupIntegrator(
    program,
    integrator,
    integratorId
  );

  return {
    program,
    connection,
    payer,
    admin,
    integrator,
    playerWhite,
    playerBlack,
    mint,
    tokenAccounts,
    platformConfig,
    integratorConfig,
    integratorId,
  };
}

/**
 * Create a specific game setup for testing
 * @param env Test environment
 * @param params Game setup parameters
 * @returns Game account and related PDAs
 */
export async function createGameForTest(
  env: Awaited<ReturnType<typeof setupTestEnvironmentWithConfig>>,
  params: {
    entryFee?: BN;
    timeControl?: {
      initialTime: number;
      increment: number;
      moveTimeLimit: number | null;
    } | null;
    ratedGame?: boolean;
    allowDrawOffers?: boolean;
  } = {}
): Promise<{
  gameAccount: PublicKey;
  tokenVault: PublicKey;
  moveHistory: PublicKey;
  gameId: BN;
}> {
  // Set up a game between playerWhite and playerBlack
  const integratorConfig = await env.program.account.integratorConfig.fetch(
    env.integratorConfig
  );
  const gameId = new BN(integratorConfig.nextGameId.toString());

  const [gameAccount, _gameBump] = findGamePDA(env.integratorId, gameId);

  const [gameAuthority, _authBump] = findGameAuthorityPDA();

  const [tokenVault, _vaultBump] = findTokenVaultPDA(
    env.mint.publicKey,
    gameAccount
  );

  const [moveHistory, _historyBump] = findMoveHistoryPDA(gameAccount);

  // Get creator's token account
  const creatorTokenAccount = env.tokenAccounts.get(
    env.playerWhite.publicKey.toBase58()
  )!;

  // Default parameters
  const entryFee = params.entryFee || new BN(1_000_000); // 0.001 token
  const timeControl = params.timeControl || null;
  const ratedGame = params.ratedGame !== undefined ? params.ratedGame : false;
  const allowDrawOffers =
    params.allowDrawOffers !== undefined ? params.allowDrawOffers : true;

  // Create the game
  await env.program.methods
    .createGame(entryFee, timeControl, ratedGame, allowDrawOffers)
    .accountsPartial({
      creator: env.playerWhite.publicKey,
      integratorConfig: env.integratorConfig,
      gameAuthority,
      gameAccount,
      tokenMint: env.mint.publicKey,
      creatorTokenAccount,
      tokenVault,
      moveHistory,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .signers([env.playerWhite])
    .rpc();

  // Joiner's token account
  const playerTokenAccount = env.tokenAccounts.get(
    env.playerBlack.publicKey.toBase58()
  )!;

  // Join the game
  await env.program.methods
    .joinGame()
    .accountsPartial({
      joiner: env.playerBlack.publicKey,
      integratorConfig: env.integratorConfig,
      gameAuthority,
      gameAccount,
      tokenMint: env.mint.publicKey,
      tokenVault,
      playerTokenAccount,
      moveHistory,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .signers([env.playerBlack])
    .rpc();

  return {
    gameAccount,
    tokenVault,
    moveHistory,
    gameId,
  };
}

export async function makeMove(
  program: Program<Chess>,
  player: Keypair,
  gameAccount: PublicKey,
  moveHistory: PublicKey,
  move: {
    fromSquare: number;
    toSquare: number;
    promotionPiece: anchor.IdlTypes<Chess>["pieceType"] | null;
  },
  showBoard = false
) {
  const computeUnitIxs = [
    ComputeBudgetProgram.setComputeUnitLimit({
      units: 1_000_000,
    }),
    ComputeBudgetProgram.setComputeUnitPrice({
      microLamports: 30,
    }),
  ];

  const tx = await program.methods
    // @ts-expect-error
    .makeMove(...Object.values(move))
    .accountsPartial({
      player: player.publicKey,
      gameAccount: gameAccount,
      moveHistory: moveHistory,
    })
    .preInstructions(computeUnitIxs)
    .signers([player])
    .rpc();

  if (showBoard) {
    displayBoard(
      (await program.account.gameAccount.fetch(gameAccount)).boardState,
      `Board after ${indexToAlgebraic(move.fromSquare)} → ${indexToAlgebraic(
        move.toSquare
      )}`
    );
  }

  return tx;
}
