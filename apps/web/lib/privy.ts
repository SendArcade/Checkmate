"use server";

interface SignTransactionParams {
  transaction: string;
  encoding: "base64";
}

interface SignTransactionRequest {
  method: "signTransaction";
  params: SignTransactionParams;
}

interface SignTransactionResponse {
  method: "signTransaction";
  data: {
    signed_transaction: string;
    encoding: "base64";
  };
}

export async function signTransactionWithPrivy(
  walletId: string,
  transaction: string
): Promise<SignTransactionResponse> {
  const url = `https://api.privy.io/v1/wallets/${walletId}/rpc`;

  const requestBody: SignTransactionRequest = {
    method: "signTransaction",
    params: {
      transaction,
      encoding: "base64",
    },
  };

  const credentials = Buffer.from(
    `${process.env.NEXT_PUBLIC_PRIVY_APP_ID}:${process.env.PRIVY_APP_SECRET}`
  ).toString("base64");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "privy-app-id": process.env.NEXT_PUBLIC_PRIVY_APP_ID!,
      //   'privy-authorization-signature': authorizationSignature,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json() as Promise<SignTransactionResponse>;
}
