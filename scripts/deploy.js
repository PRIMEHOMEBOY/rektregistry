const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("\n╔══════════════════════════════════════════════╗");
  console.log("║    RektRegistry — Deploying to LitVM        ║");
  console.log("╚══════════════════════════════════════════════╝\n");

  const network = await ethers.provider.getNetwork();
  console.log(`📡 Network:  ${network.name} (Chain ID: ${network.chainId})`);

  const [deployer] = await ethers.getSigners();
  const balance    = await ethers.provider.getBalance(deployer.address);
  console.log(`👛 Deployer: ${deployer.address}`);
  console.log(`💰 Balance:  ${ethers.formatEther(balance)} zkLTC\n`);

  if (balance === 0n) {
    console.error("❌ No zkLTC. Get testnet tokens from:");
    console.error("   https://liteforge.hub.caldera.xyz");
    process.exit(1);
  }

  console.log("🚀 Deploying RektRegistry...");
  const RektRegistry = await ethers.getContractFactory("RektRegistry");
  const rektRegistry = await RektRegistry.deploy();
  await rektRegistry.waitForDeployment();

  const address  = await rektRegistry.getAddress();
  const deployTx = rektRegistry.deploymentTransaction();

  console.log("\n✅ RektRegistry deployed!");
  console.log(`📄 Contract:  ${address}`);
  console.log(`🔗 Tx Hash:   ${deployTx.hash}`);
  console.log(`\n🌐 Explorer: https://liteforge.explorer.caldera.xyz/address/${address}\n`);

  const info = {
    network:     "LitVM LiteForge Testnet",
    chainId:     network.chainId.toString(),
    address,
    deployer:    deployer.address,
    txHash:      deployTx.hash,
    deployedAt:  new Date().toISOString()
  };

  const dir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, "litvm-testnet.json"), JSON.stringify(info, null, 2));
  console.log("💾 Saved to deployments/litvm-testnet.json");

  const artifactPath = path.join(__dirname, "../artifacts/contracts/RektRegistry.sol/RektRegistry.json");
  const frontendPath = path.join(__dirname, "../frontend/src/abi/RektRegistry.json");
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    fs.writeFileSync(frontendPath, JSON.stringify({ address, chainId: network.chainId.toString(), abi: artifact.abi }, null, 2));
    console.log("📋 ABI copied to frontend/src/abi/RektRegistry.json");
  }

  console.log("\n╔══════════════════════════════════════════════╗");
  console.log("║  Add to frontend/.env:                       ║");
  console.log(`║  VITE_CONTRACT_ADDRESS=${address}  ║`);
  console.log("╚══════════════════════════════════════════════╝\n");
}

main().then(() => process.exit(0)).catch(err => { console.error("❌", err); process.exit(1); });
