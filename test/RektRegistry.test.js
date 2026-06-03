const { expect }  = require("chai");
const { ethers }  = require("hardhat");

describe("RektRegistry", function () {
  let registry;
  let owner, submitter, validator1, validator2, validator3, validator4, validator5, stranger;

  const SUBMISSION_FEE   = ethers.parseEther("0.01");
  const VALIDATION_FEE   = ethers.parseEther("0.001");
  const SUBMITTER_REWARD = ethers.parseEther("0.02");
  const VALIDATOR_BONUS  = ethers.parseEther("0.0005");

  const MOCK_CONTRACT = "0x1234567890123456789012345678901234567890";
  const CHAIN_ID      = 4441n;

  beforeEach(async function () {
    [owner, submitter, validator1, validator2, validator3, validator4, validator5, stranger] =
      await ethers.getSigners();

    const RektRegistry = await ethers.getContractFactory("RektRegistry");
    registry = await RektRegistry.deploy();
    await registry.waitForDeployment();

    // Fund treasury so rewards can be paid
    await registry.connect(owner).fundTreasury({ value: ethers.parseEther("1.0") });
  });

  async function submitEntry(signer = submitter) {
    return registry.connect(signer).submitEntry(
      MOCK_CONTRACT, CHAIN_ID,
      "TestProtocol", "Was exploited via reentrancy",
      "hack", 1000000, "https://rekt.news/testprotocol",
      { value: SUBMISSION_FEE }
    );
  }

  async function confirmEntry(entryId = 1n) {
    const validators = [validator1, validator2, validator3, validator4, validator5];
    for (const v of validators) {
      await registry.connect(v).validateEntry(entryId, true, { value: VALIDATION_FEE });
    }
  }

  async function rejectEntry(entryId = 1n) {
    const validators = [validator1, validator2, validator3, validator4, validator5];
    for (const v of validators) {
      await registry.connect(v).validateEntry(entryId, false, { value: VALIDATION_FEE });
    }
  }

  // ─── Deployment ──────────────────────────
  describe("Deployment", () => {
    it("deploys with zero entries", async () => {
      expect(await registry.entryCount()).to.equal(0n);
    });
    it("sets correct constants", async () => {
      expect(await registry.SUBMISSION_FEE()).to.equal(SUBMISSION_FEE);
      expect(await registry.VALIDATION_FEE()).to.equal(VALIDATION_FEE);
      expect(await registry.MIN_VALIDATIONS()).to.equal(5n);
    });
    it("owner is deployer", async () => {
      expect(await registry.owner()).to.equal(owner.address);
    });
  });

  // ─── Submit ──────────────────────────────
  describe("submitEntry()", () => {
    it("creates entry and emits EntrySubmitted", async () => {
      await expect(submitEntry())
        .to.emit(registry, "EntrySubmitted")
        .withArgs(1n, submitter.address, MOCK_CONTRACT, "TestProtocol");
      expect(await registry.entryCount()).to.equal(1n);
    });

    it("stores entry data correctly", async () => {
      await submitEntry();
      const entry = await registry.getEntry(1n);
      expect(entry.name).to.equal("TestProtocol");
      expect(entry.submitter).to.equal(submitter.address);
      expect(entry.contractAddress).to.equal(MOCK_CONTRACT);
      expect(entry.status).to.equal(0n); // Pending
      expect(entry.confirmVotes).to.equal(0n);
    });

    it("adds fee to treasury", async () => {
      const before = await registry.getTreasuryBalance();
      await submitEntry();
      const after = await registry.getTreasuryBalance();
      expect(after - before).to.equal(SUBMISSION_FEE);
    });

    it("reverts with wrong fee", async () => {
      await expect(
        registry.connect(submitter).submitEntry(
          MOCK_CONTRACT, CHAIN_ID, "Test", "Desc", "hack", 0, "",
          { value: ethers.parseEther("0.005") }
        )
      ).to.be.revertedWithCustomError(registry, "WrongFee");
    });

    it("reverts with zero address", async () => {
      await expect(
        registry.connect(submitter).submitEntry(
          ethers.ZeroAddress, CHAIN_ID, "Test", "Desc", "hack", 0, "",
          { value: SUBMISSION_FEE }
        )
      ).to.be.revertedWithCustomError(registry, "ZeroAddress");
    });

    it("reverts with empty name", async () => {
      await expect(
        registry.connect(submitter).submitEntry(
          MOCK_CONTRACT, CHAIN_ID, "", "Desc", "hack", 0, "",
          { value: SUBMISSION_FEE }
        )
      ).to.be.revertedWithCustomError(registry, "NameRequired");
    });

    it("reverts duplicate submission same chain", async () => {
      await submitEntry();
      await expect(submitEntry())
        .to.be.revertedWithCustomError(registry, "AlreadySubmitted");
    });

    it("allows same contract on different chain", async () => {
      await submitEntry();
      await expect(
        registry.connect(submitter).submitEntry(
          MOCK_CONTRACT, 1n, "TestProtocol", "Desc", "hack", 0, "",
          { value: SUBMISSION_FEE }
        )
      ).to.emit(registry, "EntrySubmitted");
    });
  });

  // ─── Validate ────────────────────────────
  describe("validateEntry()", () => {
    beforeEach(async () => { await submitEntry(); });

    it("records confirm vote", async () => {
      await registry.connect(validator1).validateEntry(1n, true, { value: VALIDATION_FEE });
      const entry = await registry.getEntry(1n);
      expect(entry.confirmVotes).to.equal(1n);
    });

    it("records reject vote", async () => {
      await registry.connect(validator1).validateEntry(1n, false, { value: VALIDATION_FEE });
      const entry = await registry.getEntry(1n);
      expect(entry.rejectVotes).to.equal(1n);
    });

    it("reverts if submitter tries to validate", async () => {
      await expect(
        registry.connect(submitter).validateEntry(1n, true, { value: VALIDATION_FEE })
      ).to.be.revertedWithCustomError(registry, "SubmitterCannotValidate");
    });

    it("reverts if validator votes twice", async () => {
      await registry.connect(validator1).validateEntry(1n, true, { value: VALIDATION_FEE });
      await expect(
        registry.connect(validator1).validateEntry(1n, true, { value: VALIDATION_FEE })
      ).to.be.revertedWithCustomError(registry, "AlreadyVoted");
    });

    it("reverts with wrong fee", async () => {
      await expect(
        registry.connect(validator1).validateEntry(1n, true, { value: SUBMISSION_FEE })
      ).to.be.revertedWithCustomError(registry, "WrongFee");
    });
  });

  // ─── Confirmation flow ───────────────────
  describe("Confirmation flow", () => {
    beforeEach(async () => { await submitEntry(); });

    it("confirms entry after 5 confirm votes and emits EntryConfirmed", async () => {
      await expect(confirmEntry())
        .to.emit(registry, "EntryConfirmed")
        .withArgs(1n, MOCK_CONTRACT, "TestProtocol");
      const entry = await registry.getEntry(1n);
      expect(entry.status).to.equal(1n); // Confirmed
    });

    it("pays submitter reward on confirmation", async () => {
      const before = await ethers.provider.getBalance(submitter.address);
      await confirmEntry();
      const after = await ethers.provider.getBalance(submitter.address);
      expect(after - before).to.be.closeTo(SUBMITTER_REWARD, ethers.parseEther("0.001"));
    });

    it("isRekt returns true after confirmation", async () => {
      await confirmEntry();
      const [rekt, id] = await registry.isRekt(MOCK_CONTRACT, CHAIN_ID);
      expect(rekt).to.be.true;
      expect(id).to.equal(1n);
    });

    it("isRekt returns false for unknown contract", async () => {
      const [rekt] = await registry.isRekt("0x0000000000000000000000000000000000000001", CHAIN_ID);
      expect(rekt).to.be.false;
    });
  });

  // ─── Rejection flow ──────────────────────
  describe("Rejection flow", () => {
    beforeEach(async () => { await submitEntry(); });

    it("rejects entry after 5 reject votes", async () => {
      await rejectEntry();
      const entry = await registry.getEntry(1n);
      expect(entry.status).to.equal(2n); // Rejected
    });

    it("isRekt returns false after rejection", async () => {
      await rejectEntry();
      const [rekt] = await registry.isRekt(MOCK_CONTRACT, CHAIN_ID);
      expect(rekt).to.be.false;
    });

    it("does not pay submitter on rejection", async () => {
      const before = await ethers.provider.getBalance(submitter.address);
      await rejectEntry();
      const after = await ethers.provider.getBalance(submitter.address);
      expect(after).to.be.lte(before);
    });
  });

  // ─── Validator rewards ───────────────────
  describe("Validator rewards", () => {
    beforeEach(async () => { await submitEntry(); });

    it("honest validators (confirm) claim reward after confirmation", async () => {
      await confirmEntry();
      const before = await ethers.provider.getBalance(validator1.address);
      const tx = await registry.connect(validator1).claimValidatorReward(1n);
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * tx.gasPrice;
      const after = await ethers.provider.getBalance(validator1.address);
      const expected = VALIDATION_FEE + VALIDATOR_BONUS;
      expect(after - before + gasUsed).to.be.closeTo(expected, ethers.parseEther("0.0001"));
    });

    it("dishonest validators (rejected entry confirmed) get nothing", async () => {
      // validator1 votes reject, but entry gets confirmed by others
      await registry.connect(validator1).validateEntry(1n, false, { value: VALIDATION_FEE });
      await registry.connect(validator2).validateEntry(1n, true, { value: VALIDATION_FEE });
      await registry.connect(validator3).validateEntry(1n, true, { value: VALIDATION_FEE });
      await registry.connect(validator4).validateEntry(1n, true, { value: VALIDATION_FEE });
      await registry.connect(validator5).validateEntry(1n, true, { value: VALIDATION_FEE });

      const before = await ethers.provider.getBalance(validator1.address);
      const tx = await registry.connect(validator1).claimValidatorReward(1n);
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * tx.gasPrice;
      const after = await ethers.provider.getBalance(validator1.address);
      // After claiming, balance should be lower (only gas spent, no reward)
      expect(after + gasUsed).to.be.lte(before);
    });

    it("reverts if validator claims twice", async () => {
      await confirmEntry();
      await registry.connect(validator1).claimValidatorReward(1n);
      await expect(
        registry.connect(validator1).claimValidatorReward(1n)
      ).to.be.revertedWithCustomError(registry, "AlreadyClaimed");
    });

    it("reverts if non-validator tries to claim", async () => {
      await confirmEntry();
      await expect(
        registry.connect(stranger).claimValidatorReward(1n)
      ).to.be.revertedWithCustomError(registry, "DidNotVote");
    });
  });

  // ─── View functions ──────────────────────
  describe("View functions", () => {
    it("getRecentEntries returns latest entries", async () => {
      await submitEntry();
      const recent = await registry.getRecentEntries(1n);
      expect(recent.length).to.equal(1);
      expect(recent[0].name).to.equal("TestProtocol");
    });

    it("reverts getEntry for invalid id", async () => {
      await expect(registry.getEntry(999n))
        .to.be.revertedWithCustomError(registry, "EntryNotFound");
    });
  });

  // ─── Treasury ────────────────────────────
  describe("Treasury", () => {
    it("owner can fund treasury", async () => {
      const before = await registry.getTreasuryBalance();
      await registry.connect(owner).fundTreasury({ value: ethers.parseEther("0.5") });
      const after = await registry.getTreasuryBalance();
      expect(after - before).to.equal(ethers.parseEther("0.5"));
    });

    it("owner can withdraw treasury", async () => {
      await registry.connect(owner).fundTreasury({ value: ethers.parseEther("0.5") });
      const bal = await registry.getTreasuryBalance();
      await expect(registry.connect(owner).withdrawTreasury(bal)).to.not.be.reverted;
    });

    it("non-owner cannot withdraw", async () => {
      await expect(
        registry.connect(stranger).withdrawTreasury(ethers.parseEther("0.1"))
      ).to.be.reverted;
    });
  });
});
