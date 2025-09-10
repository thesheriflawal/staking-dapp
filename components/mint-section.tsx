"use client"

import { useState } from "react"
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi"
import { parseEther, formatEther } from "viem"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { CONTRACTS } from "@/lib/contracts"
import tokenAbi from "@/lib/abis/token-abi.json"

export function MintSection() {
  const [mintAmount, setMintAmount] = useState("")
  const { address } = useAccount()
  const { toast } = useToast()

  const { writeContract, data: hash, isPending } = useWriteContract()
  const { isLoading: isConfirming } = useWaitForTransactionReceipt({ hash })

  // Read user's token balance
  const { data: balance } = useReadContract({
    address: CONTRACTS.STAKING_TOKEN as `0x${string}`,
    abi: tokenAbi,
    functionName: "balanceOf",
    args: [address],
  })

  const handleMint = async () => {
    if (!mintAmount || !address) return

    try {
      const amount = parseEther(mintAmount)
      writeContract({
        address: CONTRACTS.STAKING_TOKEN as `0x${string}`,
        abi: tokenAbi,
        functionName: "mintToSelf",
        args: [amount],
      })

      toast({
        title: "Minting tokens...",
        description: "Transaction submitted. Please wait for confirmation.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to mint tokens. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mint Tokens</CardTitle>
        <CardDescription>Mint STK tokens to your wallet for free (up to 1,000,000 per transaction)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="mint-amount">Amount to Mint</Label>
          <Input
            id="mint-amount"
            type="number"
            placeholder="Enter amount (e.g., 1000)"
            value={mintAmount}
            onChange={(e) => setMintAmount(e.target.value)}
            max="1000000"
          />
        </div>

        {balance && (
          <div className="text-sm text-muted-foreground">Current Balance: {formatEther(balance as bigint)} STK</div>
        )}

        <Button onClick={handleMint} disabled={!mintAmount || isPending || isConfirming || !address} className="w-full">
          {isPending || isConfirming ? "Minting..." : "Mint Tokens"}
        </Button>
      </CardContent>
    </Card>
  )
}
