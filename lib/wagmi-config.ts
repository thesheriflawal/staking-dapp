import { getDefaultConfig } from "@rainbow-me/rainbowkit"
import { sepolia } from "wagmi/chains"
import { http } from "wagmi"

export const config = getDefaultConfig({
  appName: "Staking DApp",
  projectId: process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID || "3453949813b013c39a57c917530f6a55",
  chains: [sepolia],
  transports: {
    [sepolia.id]: http(
      process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || "https://eth-sepolia.g.alchemy.com/v2/3zG6BWwaTbOiATTqcnMFq",
    ),
  },
  ssr: true,
})
