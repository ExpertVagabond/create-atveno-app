// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract HelloAtveno {
    string public message;
    address public immutable deployer;

    event MessageChanged(address indexed by, string message);

    constructor(string memory initial) {
        message = initial;
        deployer = msg.sender;
    }

    function setMessage(string calldata next) external {
        message = next;
        emit MessageChanged(msg.sender, next);
    }
}
