// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ArcActivityProof {
    address public immutable owner;
    string public label;
    uint256 public checkInCount;
    uint256 public lastCheckInAt;

    event CheckedIn(address indexed owner, uint256 indexed count, string note, uint256 timestamp);
    event LabelUpdated(string label, uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    constructor(string memory initialLabel) {
        owner = msg.sender;
        label = initialLabel;
        lastCheckInAt = block.timestamp;
        emit CheckedIn(msg.sender, 0, "deployed", block.timestamp);
    }

    function checkIn(string calldata note) external onlyOwner {
        checkInCount += 1;
        lastCheckInAt = block.timestamp;
        emit CheckedIn(msg.sender, checkInCount, note, block.timestamp);
    }

    function setLabel(string calldata newLabel) external onlyOwner {
        label = newLabel;
        emit LabelUpdated(newLabel, block.timestamp);
    }
}
