import { useReadContract, useWriteContract, useWaitForTransactionReceipt, useAccount } from "wagmi";
import { parseEther } from "viem";
import { CONTRACT_ADDRESS } from "../utils/config";
import RektRegistryABI from "../abi/RektRegistry.json";

const contract = { address: CONTRACT_ADDRESS, abi: RektRegistryABI.abi };

export function useEntryCount() {
  return useReadContract({ ...contract, functionName: "entryCount" });
}
export function useEntry(entryId) {
  return useReadContract({ ...contract, functionName: "getEntry", args: [entryId], query: { enabled: !!entryId } });
}
export function useRecentEntries(count = 10n) {
  return useReadContract({ ...contract, functionName: "getRecentEntries", args: [count] });
}
export function useIsRekt(contractAddress, chainId) {
  return useReadContract({ ...contract, functionName: "isRekt", args: [contractAddress, chainId], query: { enabled: !!contractAddress } });
}
export function useTreasuryBalance() {
  return useReadContract({ ...contract, functionName: "getTreasuryBalance" });
}
export function useValidatorInfo(entryId, validator) {
  return useReadContract({ ...contract, functionName: "getValidatorInfo", args: [entryId, validator], query: { enabled: !!entryId && !!validator } });
}

function useWrite(functionName) {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  return {
    write: (args, value) => writeContract({ ...contract, functionName, args, value }),
    hash, isPending, isConfirming, isSuccess, error
  };
}

export function useSubmitEntry() {
  const { write, ...rest } = useWrite("submitEntry");
  const submitEntry = (contractAddr, chainId, name, description, exploitType, amountLost, postMortemUrl) =>
    write([contractAddr, BigInt(chainId), name, description, exploitType, BigInt(amountLost), postMortemUrl], parseEther("0.01"));
  return { submitEntry, ...rest };
}

export function useValidateEntry() {
  const { write, ...rest } = useWrite("validateEntry");
  const validateEntry = (entryId, confirm) =>
    write([BigInt(entryId), confirm], parseEther("0.001"));
  return { validateEntry, ...rest };
}

export function useClaimValidatorReward() {
  const { write, ...rest } = useWrite("claimValidatorReward");
  const claimReward = (entryId) => write([BigInt(entryId)]);
  return { claimReward, ...rest };
}
