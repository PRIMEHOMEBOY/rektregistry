import { defineChain } from "viem";
import { createConfig, http } from "wagmi";
import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import { metaMaskWallet, coinbaseWallet } from "@rainbow-me/rainbowkit/wallets";

export const litvm = defineChain({
  id: 4441,
  name: "LitVM LiteForge Testnet",
  nativeCurrency: { name: "zkLTC", symbol: "zkLTC", decimals: 18 },
  rpcUrls: {
    default: { http: [import.meta.env.VITE_LITVM_RPC_URL || "https://liteforge.rpc.caldera.xyz/http"] },
  },
  blockExplorers: {
    default: { name: "LiteForge Explorer", url: import.meta.env.VITE_LITVM_EXPLORER || "https://liteforge.explorer.caldera.xyz" },
  },
  testnet: true,
});

const connectors = connectorsForWallets(
  [{ groupName: "Recommended", wallets: [metaMaskWallet, coinbaseWallet] }],
  { appName: "RektRegistry", projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "rektregistry" }
);

export const wagmiConfig = createConfig({
  chains: [litvm],
  connectors,
  transports: { [litvm.id]: http() },
});

export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "";
