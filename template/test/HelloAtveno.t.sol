// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {HelloAtveno} from "../src/HelloAtveno.sol";

// No forge-std needed: a test passes when it does not revert.
contract HelloAtvenoTest {
    HelloAtveno hello;

    function setUp() public {
        hello = new HelloAtveno("gm");
    }

    function test_InitialMessage() public view {
        require(keccak256(bytes(hello.message())) == keccak256("gm"), "initial message");
        require(hello.deployer() == address(this), "deployer");
    }

    function test_SetMessage() public {
        hello.setMessage("hello, Atveno");
        require(keccak256(bytes(hello.message())) == keccak256("hello, Atveno"), "updated message");
    }
}
