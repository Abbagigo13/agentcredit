import { createPublicClient, http } from "viem";

import { MONAD_TESTNET } from "./config";

const publicClient = createPublicClient({
  chain: {
    id: MONAD_TESTNET.id,
    name: MONAD_TESTNET.name,
    nativeCurrency: MONAD_TESTNET.nativeCurrency,
    rpcUrls: {
      default: {
        http: [MONAD_TESTNET.rpcUrl],
      },
    },
  },
  transport: http(MONAD_TESTNET.rpcUrl, {
    batch: { batchSize: 10, wait: 20 },
    retryCount: 4,
    retryDelay: 800,
  }),
});

export function getPublicClient() {
  return publicClient;
}
