"use client"

import { ConnectButton } from "@rainbow-me/rainbowkit"
import { useAccount } from "wagmi"
import { MintSection } from "@/components/mint-section"
import { StakingSection } from "@/components/staking-section"
import { Toaster } from "@/components/ui/toaster"

export default function Home() {
  const { isConnected } = useAccount()

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold tracking-tight">Staking DApp</h1>
            <p className="text-xl text-muted-foreground max-w-2xl">
              Stake your STK tokens and earn up to 20% APR. Lock period: 30 days. APR reduces by 0.1% for every 1000
              tokens staked globally.
            </p>
          </div>

          {/* Connect Wallet */}
          <div className="flex justify-center">
            <ConnectButton />
          </div>

          {/* Main Content */}
          {isConnected ? (
            <div className="w-full max-w-6xl space-y-8">
              <MintSection />
              <StakingSection />
            </div>
          ) : (
            <div className="text-center text-muted-foreground">Please connect your wallet to start staking</div>
          )}
        </div>
      </div>
      <Toaster />
    </div>
  )
}
