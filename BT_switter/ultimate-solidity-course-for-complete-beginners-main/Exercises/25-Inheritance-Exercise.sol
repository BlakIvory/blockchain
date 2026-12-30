// SPDX-License-Identifier: MIT

// Bài tập — Game kế thừa MultiplayerGame và mở rộng hàm tham gia.
pragma solidity ^0.8.0;

// 1️⃣ Inherit from the Multiplayer Game
// 2️⃣ Call the parent joinGame() function
// HINT: you might have to use the super keyword
// 3️⃣ Increment playerCount in joinGame() function

// MultiplayerGame contract
contract MultiplayerGame {
    // Mapping tra cứu dữ liệu theo địa chỉ ví.
    mapping(address => bool) public players;

    // Ghi nhận người chơi; Game cập nhật thêm số người tham gia.
    function joinGame() public virtual {
        players[msg.sender] = true;
    }
}

// Game contract inheriting from MultiplayerGame
contract Game is MultiplayerGame{
    string public gameName;
    uint256 public playerCount;

    // Chạy một lần khi triển khai hợp đồng.
    constructor(string memory _gameName) {
        gameName = _gameName;
        playerCount = 0;
    }

    // Thực hiện thao tác bắt đầu trò chơi.
    function startGame() public {
        // Perform game-specific logic here
    }

    // Ghi nhận người chơi; Game cập nhật thêm số người tham gia.
    function joinGame() public override {
       // Gọi phiên bản hàm của hợp đồng cha.
       super.joinGame(); // functions from parent contract
        // add our own function
        playerCount++;
    }
}
