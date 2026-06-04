// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract RektRegistry is ReentrancyGuard, Ownable {

    uint256 public constant SUBMISSION_FEE   = 0.01 ether;
    uint256 public constant VALIDATION_FEE   = 0.001 ether;
    uint256 public constant SUBMITTER_REWARD = 0.02 ether;
    uint256 public constant VALIDATOR_BONUS  = 0.0005 ether;
    uint256 public constant MIN_VALIDATIONS  = 50;

    enum Status { Pending, Confirmed, Rejected }
    enum Vote   { None, Confirm, Reject }

    struct Entry {
        uint256 id;
        address submitter;
        address contractAddress;
        uint256 chainId;
        string  name;
        string  description;
        string  exploitType;
        uint256 amountLost;
        string  postMortemUrl;
        uint256 submittedAt;
        Status  status;
        uint256 confirmVotes;
        uint256 rejectVotes;
        bool    rewardPaid;
    }

    struct ValidatorInfo {
        Vote vote;
        bool rewarded;
    }

    uint256 public entryCount;
    uint256 public treasuryBalance;

    mapping(uint256 => Entry) public entries;
    mapping(uint256 => mapping(address => ValidatorInfo)) public validators;
    mapping(address => mapping(uint256 => uint256)) public contractToEntry;

    event EntrySubmitted(uint256 indexed entryId, address indexed submitter, address contractAddress, string name);
    event EntryValidated(uint256 indexed entryId, address indexed validator, bool confirm);
    event EntryConfirmed(uint256 indexed entryId, address contractAddress);
    event EntryRejected(uint256 indexed entryId, address contractAddress);
    event SubmitterRewarded(uint256 indexed entryId, address submitter, uint256 amount);
    event ValidatorRewarded(uint256 indexed entryId, address validator, uint256 amount);

    constructor() Ownable(msg.sender) {}

    function submitEntry(
        address _contract,
        uint256 _chainId,
        string calldata _name,
        string calldata _desc,
        string calldata _type,
        uint256 _amount,
        string calldata _url
    ) external payable nonReentrant {
        require(msg.value == SUBMISSION_FEE, "Wrong fee");
        require(_contract != address(0), "Zero address");
        require(bytes(_name).length > 0, "Name required");
        require(bytes(_desc).length > 0, "Desc required");
        require(contractToEntry[_contract][_chainId] == 0, "Already submitted");

        entryCount++;
        entries[entryCount] = Entry({
            id: entryCount,
            submitter: msg.sender,
            contractAddress: _contract,
            chainId: _chainId,
            name: _name,
            description: _desc,
            exploitType: _type,
            amountLost: _amount,
            postMortemUrl: _url,
            submittedAt: block.timestamp,
            status: Status.Pending,
            confirmVotes: 0,
            rejectVotes: 0,
            rewardPaid: false
        });

        contractToEntry[_contract][_chainId] = entryCount;
        treasuryBalance += msg.value;
        emit EntrySubmitted(entryCount, msg.sender, _contract, _name);
    }

    function validateEntry(uint256 _id, bool _confirm) external payable nonReentrant {
        require(msg.value == VALIDATION_FEE, "Wrong fee");
        require(_id > 0 && _id <= entryCount, "Not found");
        require(entries[_id].status == Status.Pending, "Not pending");
        require(entries[_id].submitter != msg.sender, "Submitter cannot validate");
        require(validators[_id][msg.sender].vote == Vote.None, "Already voted");

        validators[_id][msg.sender].vote = _confirm ? Vote.Confirm : Vote.Reject;
        treasuryBalance += msg.value;

        if (_confirm) { entries[_id].confirmVotes++; }
        else          { entries[_id].rejectVotes++;  }

        emit EntryValidated(_id, msg.sender, _confirm);

        if (entries[_id].confirmVotes >= MIN_VALIDATIONS) { _confirm_entry(_id); }
        else if (entries[_id].rejectVotes >= MIN_VALIDATIONS) { _reject_entry(_id); }
    }

    function claimValidatorReward(uint256 _id) external nonReentrant {
        require(_id > 0 && _id <= entryCount, "Not found");
        require(entries[_id].status != Status.Pending, "Still pending");
        require(validators[_id][msg.sender].vote != Vote.None, "Did not vote");
        require(!validators[_id][msg.sender].rewarded, "Already claimed");

        validators[_id][msg.sender].rewarded = true;

        bool votedConfirm = validators[_id][msg.sender].vote == Vote.Confirm;
        bool wasConfirmed = entries[_id].status == Status.Confirmed;

        if ((votedConfirm && wasConfirmed) || (!votedConfirm && !wasConfirmed)) {
            uint256 payout = VALIDATION_FEE + VALIDATOR_BONUS;
            require(treasuryBalance >= payout, "Treasury low");
            treasuryBalance -= payout;
            (bool sent,) = payable(msg.sender).call{value: payout}("");
            require(sent, "Transfer failed");
            emit ValidatorRewarded(_id, msg.sender, payout);
        }
    }

    function getEntry(uint256 _id) external view returns (Entry memory) {
        require(_id > 0 && _id <= entryCount, "Not found");
        return entries[_id];
    }

    function isRekt(address _contract, uint256 _chainId) external view returns (bool, uint256) {
        uint256 id = contractToEntry[_contract][_chainId];
        if (id == 0) return (false, 0);
        return (entries[id].status == Status.Confirmed, id);
    }

    function getRecentEntries(uint256 _count) external view returns (Entry[] memory) {
        uint256 total = entryCount;
        uint256 size  = _count > total ? total : _count;
        Entry[] memory result = new Entry[](size);
        for (uint256 i = 0; i < size; i++) {
            result[i] = entries[total - i];
        }
        return result;
    }

    function getTreasuryBalance() external view returns (uint256) {
        return treasuryBalance;
    }

    function getValidatorInfo(uint256 _id, address _validator) external view returns (Vote, bool) {
        return (validators[_id][_validator].vote, validators[_id][_validator].rewarded);
    }

    function fundTreasury() external payable onlyOwner {
        treasuryBalance += msg.value;
    }

    function withdrawTreasury(uint256 _amount) external onlyOwner nonReentrant {
        require(_amount <= treasuryBalance, "Insufficient");
        treasuryBalance -= _amount;
        (bool sent,) = payable(owner()).call{value: _amount}("");
        require(sent, "Transfer failed");
    }

    function _confirm_entry(uint256 _id) internal {
        entries[_id].status = Status.Confirmed;
        emit EntryConfirmed(_id, entries[_id].contractAddress);
        if (!entries[_id].rewardPaid && treasuryBalance >= SUBMITTER_REWARD) {
            entries[_id].rewardPaid = true;
            treasuryBalance -= SUBMITTER_REWARD;
            (bool sent,) = payable(entries[_id].submitter).call{value: SUBMITTER_REWARD}("");
            if (sent) emit SubmitterRewarded(_id, entries[_id].submitter, SUBMITTER_REWARD);
        }
    }

    function _reject_entry(uint256 _id) internal {
        entries[_id].status = Status.Rejected;
        emit EntryRejected(_id, entries[_id].contractAddress);
    }

    receive() external payable { treasuryBalance += msg.value; }
}
