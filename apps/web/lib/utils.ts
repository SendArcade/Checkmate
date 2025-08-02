import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { USDC } from "./common";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function truncateWallet(
  str: string,
  num: number,
  middle: boolean = false,
  maskChar: string = "."
) {
  if (str.length > num && str.length > 3) {
    if (!middle) {
      return `${str.substring(0, num)}${maskChar.repeat(3)}`;
    }

    const a = Math.round((num * 2) / 3);
    const b = num - a;

    return `${str.substring(0, a)}${maskChar.repeat(3)}${str.substring(
      str.length - b,
      str.length
    )}`;
  }

  return str;
}

export function lamportsToSol(lamports: number | bigint): number {
  if (typeof lamports === "bigint") {
    return Math.abs(Number(lamports)) / 1000000000;
  }

  return Math.abs(lamports) / 1000000000;
}

export function lamportsToUsdc(lamports: number | bigint): number {
  if (typeof lamports === "bigint") {
    return Math.abs(Number(lamports)) / 10 ** USDC.decimals;
  }

  return Math.abs(lamports) / 10 ** USDC.decimals;
}

export async function extractKeypairBytes(): Promise<Uint8Array> {
  const keypair = await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ]);

  const publicKeyBytes = new Uint8Array(
    await crypto.subtle.exportKey("raw", keypair.publicKey)
  );

  const privateKeyJwk = await crypto.subtle.exportKey(
    "jwk",
    keypair.privateKey
  );

  const privateKeyBase64 = privateKeyJwk.d;
  if (!privateKeyBase64) throw new Error("Failed to get private key bytes");

  const privateKeyBytes = new Uint8Array(
    Buffer.from(privateKeyBase64, "base64")
  );

  return new Uint8Array([...privateKeyBytes, ...publicKeyBytes]);
}
