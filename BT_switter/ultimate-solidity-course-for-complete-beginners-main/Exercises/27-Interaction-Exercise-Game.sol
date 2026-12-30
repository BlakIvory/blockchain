// SPDX-License-Identifier: MIT

// Bài tập — Game gọi hợp đồng User qua interface để tạo người chơi.
pragma solidity ^0.8.0;


interface IUser {
    // Khai báo hoặc lưu thông tin người chơi.
    function createUser(address userAddress, string memory username) external;
}

contract Game {
    uint public gameCount;
    IUser public userContract;

    // Chạy một lần khi triển khai hợp đồng.
    constructor(address _userContractAddress) {
        // Gắn interface với địa chỉ hợp đồng User.
        userContract = IUser(_userContractAddress);
    }

    // Thực hiện thao tác bắt đầu trò chơi.
    function startGame(string memory username) external {
        // Create a user in the User contract
        userContract.createUser(msg.sender, username);
        gameCount++;
    }
}
