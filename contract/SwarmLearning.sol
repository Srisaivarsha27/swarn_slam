// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

/// @title SwarmLearning — Smart Contract for the Swarm SLAM Demo
/// @notice Handles swarm creation, membership, and decentralized text-based submissions.
/// @dev This version includes public getters for members, entries, and analytics-ready events.
contract SwarmLearning {
    struct Member {
        string displayName;
        bool joined;
    }

    struct Entry {
        address member;
        string textHash;
        string traitsJson;
        uint256 timestamp;
    }

    string public swarmName;
    address public leader;

    mapping(address => Member) public members;
    address[] private memberList;
    Entry[] private entries;

    event SwarmCreated(string name, address indexed leader);
    event MemberJoined(address indexed member, string displayName, uint256 timestamp);
    event EntrySubmitted(
        address indexed member,
        string textHash,
        string traitsJson,
        uint256 timestamp
    );

    constructor(string memory _name) {
        swarmName = _name;
        leader = msg.sender;
        emit SwarmCreated(_name, msg.sender);
    }

    function joinSwarm(string memory _displayName) public {
        require(!members[msg.sender].joined, "Already joined");
        members[msg.sender] = Member({ displayName: _displayName, joined: true });
        memberList.push(msg.sender);
        emit MemberJoined(msg.sender, _displayName, block.timestamp);
    }

    function submitEntry(string memory _textHash, string memory _traitsJson) public {
        require(members[msg.sender].joined, "Not a member");
        entries.push(Entry({ member: msg.sender, textHash: _textHash, traitsJson: _traitsJson, timestamp: block.timestamp }));
        emit EntrySubmitted(msg.sender, _textHash, _traitsJson, block.timestamp);
    }

    function getMemberCount() public view returns (uint256) {
        return memberList.length;
    }

    function getEntryCount() public view returns (uint256) {
        return entries.length;
    }

    function getEntry(uint256 index)
        public
        view
        returns (address member, string memory textHash, string memory traitsJson, uint256 timestamp)
    {
        require(index < entries.length, "Index out of bounds");
        Entry storage e = entries[index];
        return (e.member, e.textHash, e.traitsJson, e.timestamp);
    }

    function getAllMembers() public view returns (address[] memory) {
        return memberList;
    }

    function getMember(address account) public view returns (string memory displayName, bool joined) {
        Member storage m = members[account];
        return (m.displayName, m.joined);
    }
}
