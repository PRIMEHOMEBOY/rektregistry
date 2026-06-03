const { ethers } = require("ethers");
const fs = require("fs");
require("dotenv").config();

async function main() {
  const rpc  = process.env.LITVM_RPC_URL || "https://liteforge.rpc.caldera.xyz/http";
  const key  = process.env.PRIVATE_KEY;
  if (!key) { console.error("❌ Set PRIVATE_KEY in .env"); process.exit(1); }

  const provider = new ethers.JsonRpcProvider(rpc);
  const wallet   = new ethers.Wallet(key, provider);
  const balance  = await provider.getBalance(wallet.address);

  console.log("\n╔══════════════════════════════════════╗");
  console.log("║   RektRegistry — Deploying to LitVM  ║");
  console.log("╚══════════════════════════════════════╝\n");
  console.log(`Deployer: ${wallet.address}`);
  console.log(`Balance:  ${ethers.formatEther(balance)} zkLTC\n`);

  if (balance === 0n) {
    console.error("❌ No zkLTC! Get tokens: https://liteforge.hub.caldera.xyz");
    process.exit(1);
  }

  const abi      = fs.readFileSync("artifacts/contracts_RektRegistry_sol_RektRegistry.abi", "utf8");
  const bin      = fs.readFileSync("artifacts/contracts_RektRegistry_sol_RektRegistry.bin", "utf8");
  const factory  = new ethers.ContractFactory(JSON.parse(abi), bin, wallet);

  console.log("🚀 Deploying...");
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`\n✅ Deployed at: ${address}`);
  console.log(`🌐 Explorer: https://liteforge.explorer.caldera.xyz/address/${address}`);

  fs.writeFileSync("deployments/litvm.json", JSON.stringify({ address, deployer: wallet.address, deployedAt: new Date().toISOString() }, null, 2));
  fs.writeFileSync("frontend/src/abi/RektRegistry.json", JSON.stringify({ address, chainId: "4441", abi: JSON.parse(abi) }, null, 2));
  console.log("\n💾 Saved to deployments/litvm.json");
  console.log("📋 ABI copied to frontend/src/abi/RektRegistry.json");
  console.log(`\n⚙ Add to frontend/.env:\nVITE_CONTRACT_ADDRESS=${address}\n`);
}

main().catch(e => { console.error("❌", e.message); process.exit(1); });
