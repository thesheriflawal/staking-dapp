"use client";

import { useState, useEffect } from "react";
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
} from "wagmi";
import { parseEther, formatEther } from "viem";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { CONTRACTS } from "@/lib/contracts";
import stakingAbi from "@/lib/abis/staking-abi.json";
import tokenAbi from "@/lib/abis/token-abi.json";

type TransactionType =
  | "approve"
  | "stake"
  | "withdraw"
  | "claim"
  | "emergency"
  | null;

export function StakingSection() {
  const [stakeAmount, setStakeAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [needsApproval, setNeedsApproval] = useState(false);
  const [currentTxType, setCurrentTxType] = useState<TransactionType>(null);
  const { address } = useAccount();
  const { toast } = useToast();
  const [_userDetails, setUserDetails] = useState();

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const { data: userDetails, refetch: refetchUserDetails } = useReadContract({
    address: CONTRACTS.STAKING_CONTRACT as `0x${string}`,
    abi: stakingAbi,
    functionName: "getUserDetails",
    args: [address],
    query: {
      refetchInterval: 5000,
    },
  });

  console.log("userDetails: ", userDetails);

  useEffect(() => {
    console.log("userDetails:", userDetails);
    console.log("address:", address);
    console.log("CONTRACTS.STAKING_CONTRACT:", CONTRACTS.STAKING_CONTRACT);
  }, [userDetails, address]);

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: CONTRACTS.STAKING_TOKEN as `0x${string}`,
    abi: tokenAbi,
    functionName: "allowance",
    args: [address, CONTRACTS.STAKING_CONTRACT],
  });

  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: CONTRACTS.STAKING_TOKEN as `0x${string}`,
    abi: tokenAbi,
    functionName: "balanceOf",
    args: [address],
    query: {
      refetchInterval: 5000,
    },
  });

  const { data: pendingRewards, refetch: refetchRewards } = useReadContract({
    address: CONTRACTS.STAKING_CONTRACT as `0x${string}`,
    abi: stakingAbi,
    functionName: "calculateRewards",
    args: [address],
    query: {
      refetchInterval: 3000,
    },
  });

  const { data: currentApr } = useReadContract({
    address: CONTRACTS.STAKING_CONTRACT as `0x${string}`,
    abi: stakingAbi,
    functionName: "currentRewardRate",
  });

  const { data: totalStaked, refetch: refetchTotalStaked } = useReadContract({
    address: CONTRACTS.STAKING_CONTRACT as `0x${string}`,
    abi: stakingAbi,
    functionName: "totalStaked",
    query: {
      refetchInterval: 5000,
    },
  });

  useEffect(() => {
    if (isSuccess && currentTxType) {
      console.log("Transaction successful, type:", currentTxType);
      console.log("Refetching data...");

      setTimeout(() => {
        refetchAllowance();
        refetchBalance();
        refetchUserDetails();
        refetchRewards();
        refetchTotalStaked();
        console.log("Data refetch completed");
      }, 2000); // Increased timeout to 2 seconds

      switch (currentTxType) {
        case "approve":
          toast({
            title: "Approval Successful",
            description: "You can now stake your tokens.",
          });
          break;
        case "stake":
          toast({
            title: "Staking Successful",
            description: "Your tokens have been staked successfully.",
          });
          setStakeAmount("");
          break;
        case "withdraw":
          toast({
            title: "Withdrawal Successful",
            description: "Your tokens have been withdrawn.",
          });
          setWithdrawAmount("");
          break;
        case "claim":
          toast({
            title: "Rewards Claimed",
            description: "Your rewards have been claimed successfully.",
          });
          break;
        case "emergency":
          toast({
            title: "Emergency Withdrawal Complete",
            description: "Tokens withdrawn with 10% penalty applied.",
          });
          break;
      }

      setCurrentTxType(null);
    }
  }, [
    isSuccess,
    currentTxType,
    refetchAllowance,
    refetchBalance,
    refetchUserDetails,
    refetchRewards,
    refetchTotalStaked,
    toast,
  ]);

  useEffect(() => {
    if (allowance && stakeAmount) {
      try {
        const stakeAmountWei = parseEther(stakeAmount);
        setNeedsApproval((allowance as bigint) < stakeAmountWei);
      } catch {
        setNeedsApproval(true);
      }
    } else {
      setNeedsApproval(!!stakeAmount);
    }
  }, [allowance, stakeAmount]);

  const handleApprove = async () => {
    if (!stakeAmount || !address) return;

    try {
      setCurrentTxType("approve");
      const amount = parseEther(
        (Number.parseFloat(stakeAmount) * 2).toString()
      );
      console.log("Approving amount:", amount.toString());
      await writeContract({
        address: CONTRACTS.STAKING_TOKEN as `0x${string}`,
        abi: tokenAbi,
        functionName: "approve",
        args: [CONTRACTS.STAKING_CONTRACT, amount],
      });

      toast({
        title: "Approval Transaction Sent",
        description: "Please wait for confirmation...",
      });
    } catch (error) {
      console.error("Approval error:", error);
      setCurrentTxType(null);
      toast({
        title: "Approval Failed",
        description: "Failed to approve tokens. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleStake = async () => {
    if (!stakeAmount || !address) return;

    try {
      setCurrentTxType("stake");
      const amount = parseEther(stakeAmount);
      console.log("Staking amount:", amount.toString());
      console.log("Staking to contract:", CONTRACTS.STAKING_CONTRACT);
      await writeContract({
        address: CONTRACTS.STAKING_CONTRACT as `0x${string}`,
        abi: stakingAbi,
        functionName: "stake",
        args: [amount],
      });

      toast({
        title: "Staking Transaction Sent",
        description: "Please wait for confirmation...",
      });
    } catch (error) {
      console.error("Staking error:", error);
      setCurrentTxType(null);
      toast({
        title: "Staking Failed",
        description: "Failed to stake tokens. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawAmount || !address) return;

    try {
      setCurrentTxType("withdraw");
      const amount = parseEther(withdrawAmount);
      await writeContract({
        address: CONTRACTS.STAKING_CONTRACT as `0x${string}`,
        abi: stakingAbi,
        functionName: "withdraw",
        args: [amount],
      });

      toast({
        title: "Withdrawal Transaction Sent",
        description: "Please wait for confirmation...",
      });
    } catch (error) {
      console.error("Withdrawal error:", error);
      setCurrentTxType(null);
      toast({
        title: "Withdrawal Failed",
        description:
          "Failed to withdraw tokens. Check if lock period has ended.",
        variant: "destructive",
      });
    }
  };

  const handleClaimRewards = async () => {
    if (!address) return;

    try {
      setCurrentTxType("claim");
      await writeContract({
        address: CONTRACTS.STAKING_CONTRACT as `0x${string}`,
        abi: stakingAbi,
        functionName: "claimRewards",
      });

      toast({
        title: "Claim Transaction Sent",
        description: "Please wait for confirmation...",
      });
    } catch (error) {
      console.error("Claim error:", error);
      setCurrentTxType(null);
      toast({
        title: "Claim Failed",
        description: "Failed to claim rewards. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEmergencyWithdraw = async () => {
    if (!address) return;

    try {
      setCurrentTxType("emergency");
      await writeContract({
        address: CONTRACTS.STAKING_CONTRACT as `0x${string}`,
        abi: stakingAbi,
        functionName: "emergencyWithdraw",
      });

      toast({
        title: "Emergency Withdrawal Sent",
        description: "Warning: 10% penalty will be applied.",
      });
    } catch (error) {
      console.error("Emergency withdrawal error:", error);
      setCurrentTxType(null);
      toast({
        title: "Emergency Withdrawal Failed",
        description: "Failed to emergency withdraw. Please try again.",
        variant: "destructive",
      });
    }
  };

  const formatTime = (seconds: number) => {
    const days = Math.floor(seconds / (24 * 60 * 60));
    const hours = Math.floor((seconds % (24 * 60 * 60)) / (60 * 60));
    const minutes = Math.floor((seconds % (60 * 60)) / 60);

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  // console.log("staked_amount: ", userDetails[0]);

  const stakedAmount = String(userDetails?.stakedAmount);
  const lastStakeTimestamp = String(userDetails?.lastStakeTimestamp);
  // userDetails?.[1] !== undefined ? Number(userDetails[1]) : 0;
  const contractRewards = String(userDetails?.pendingRewards);
  // userDetails?.[2] !== undefined ? (userDetails[2] as bigint) : 0n;
  const timeUntilUnlockRaw = String(userDetails?.timeUntilUnlock);
  // userDetails?.[3] !== undefined ? Number(userDetails[3]) : 0;
  const canWithdraw = userDetails?.timeUntilUnlock;
  // userDetails?.[4] !== undefined ? Boolean(userDetails[4]) : false;

  // Use pendingRewards from calculateRewards if available, otherwise use contract rewards
  const rewardsAmount =
    pendingRewards !== undefined ? (pendingRewards as bigint) : contractRewards;

  // Convert timeUntilUnlock from timestamp to seconds remaining
  const currentTime = Math.floor(Date.now() / 1000);
  const unlockTime = lastStakeTimestamp + 30 * 24 * 60 * 60; // 30 days in seconds
  const timeUntilUnlock = Math.max(0, Number(timeUntilUnlockRaw));

  useEffect(() => {
    console.log("Calculated values:");
    console.log("stakedAmount:", stakedAmount.toString());
    console.log("rewardsAmount:", rewardsAmount.toString());
    console.log("canWithdraw:", canWithdraw);
    console.log("timeUntilUnlock:", timeUntilUnlock);
    console.log("lastStakeTimestamp:", lastStakeTimestamp);
    console.log("currentTime:", currentTime);
    console.log("unlockTime:", unlockTime);
  }, [
    stakedAmount,
    rewardsAmount,
    canWithdraw,
    timeUntilUnlock,
    lastStakeTimestamp,
    currentTime,
    unlockTime,
  ]);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Stake Tokens</CardTitle>
          <CardDescription>
            Stake your STK tokens to earn rewards. 30-day lock period applies.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="stake-amount">Amount to Stake</Label>
            <Input
              id="stake-amount"
              type="number"
              placeholder="Enter amount"
              value={stakeAmount}
              onChange={(e) => setStakeAmount(e.target.value)}
            />
          </div>

          {balance && (
            <div className="text-sm text-muted-foreground">
              Available: {formatEther((balance as bigint) || 0n)} STK
            </div>
          )}

          {needsApproval ? (
            <Button
              onClick={handleApprove}
              disabled={
                !stakeAmount ||
                isPending ||
                isConfirming ||
                !address ||
                currentTxType === "approve"
              }
              className="w-full"
            >
              {isPending || isConfirming || currentTxType === "approve"
                ? "Approving..."
                : "Approve Tokens"}
            </Button>
          ) : (
            <Button
              onClick={handleStake}
              disabled={
                !stakeAmount ||
                isPending ||
                isConfirming ||
                !address ||
                currentTxType === "stake"
              }
              className="w-full"
            >
              {isPending || isConfirming || currentTxType === "stake"
                ? "Staking..."
                : "Stake Tokens"}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Staking Position</CardTitle>
          <CardDescription>
            Current staking information and rewards
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-muted-foreground">Staked Amount</div>
              <div className="font-medium">
                {parseFloat(formatEther(stakedAmount)).toFixed(0)} STK
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Pending Rewards</div>
              <div className="font-medium">
                {parseFloat(formatEther(rewardsAmount)).toFixed(2)} STK
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Time Until Unlock</div>
              <div className="font-medium">
                {timeUntilUnlock > 0 ? formatTime(timeUntilUnlock) : "Unlocked"}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Can Withdraw</div>
              <div className="font-medium">{canWithdraw ? "Yes" : "No"}</div>
            </div>
          </div>

          <div className="space-y-2">
            <Button
              onClick={handleClaimRewards}
              disabled={isPending || isConfirming || rewardsAmount === 0n}
              className="w-full bg-transparent"
              variant="outline"
            >
              {isPending || isConfirming
                ? "Claiming..."
                : `Claim Rewards (${parseFloat(
                    formatEther(rewardsAmount)
                  ).toFixed(2)} STK)`}
            </Button>

            {address && (
              <>
                <div className="space-y-2">
                  <Input
                    type="number"
                    placeholder={
                      stakedAmount > 0n
                        ? "Amount to withdraw"
                        : "No tokens staked"
                    }
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    disabled={stakedAmount === 0n || !canWithdraw}
                  />
                  <Button
                    onClick={handleWithdraw}
                    disabled={
                      !withdrawAmount ||
                      isPending ||
                      isConfirming ||
                      stakedAmount === 0n ||
                      !canWithdraw
                    }
                    className="w-full bg-transparent"
                    variant="outline"
                  >
                    {isPending || isConfirming
                      ? "Withdrawing..."
                      : stakedAmount === 0n
                      ? "No Tokens to Withdraw"
                      : !canWithdraw
                      ? "Locked - Cannot Withdraw Yet"
                      : "Withdraw"}
                  </Button>
                </div>

                <Button
                  onClick={handleEmergencyWithdraw}
                  disabled={isPending || isConfirming || stakedAmount === 0n}
                  className="w-full"
                  variant="destructive"
                >
                  {isPending || isConfirming
                    ? "Processing..."
                    : stakedAmount === 0n
                    ? "No Tokens to Emergency Withdraw"
                    : "Emergency Withdraw (10% penalty)"}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Protocol Statistics</CardTitle>
          <CardDescription>
            Current staking protocol information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-muted-foreground">Current APR</div>
              <div className="font-medium">
                {currentApr ? `${currentApr}%` : "Loading..."}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Total Staked</div>
              <div className="font-medium">
                {totalStaked ? formatEther(totalStaked as bigint) : "0"} STK
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Lock Duration</div>
              <div className="font-medium">30 days</div>
            </div>
            <div>
              <div className="text-muted-foreground">Emergency Penalty</div>
              <div className="font-medium">10%</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
