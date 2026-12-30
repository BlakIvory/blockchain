// SPDX-License-Identifier: MIT

// Bài tập — Game gọi hợp đồng User qua interface để tạo người chơi.
pragma solidity ^0.8.0;

contract User {
    // Struct nhóm các trường dữ liệu thành một kiểu.
    struct Player {
        address playerAddress;
        string username;
        uint256 score;
    }

    // Mapping tra cứu dữ liệu theo địa chỉ ví.
    mapping(address => Player) public players;

    // Khai báo hoặc lưu thông tin người chơi.
    function createUser(address userAddress, string memory username) external {
        // Nếu điều kiện sai, giao dịch bị revert.
        require(players[userAddress].playerAddress == address(0), "User already exists");

        Player storage newPlayer = players[userAddress];
        newPlayer.playerAddress = userAddress;
        newPlayer.username = username;
        newPlayer.score = 0;
    }
}
