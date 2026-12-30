// SPDX-License-Identifier: MIT

// Bài tập — Sự kiện ghi nhận việc đăng ký người dùng.
pragma solidity ^0.8.0;

contract EventExample {
    // 1️⃣ Add an event called "NewUserRegistered" with 2 arguments
    // 👉 user as address type
    // 👉 username as string type
    // CODE HERE 👇
    // Sự kiện được ghi vào log giao dịch.
    event NewUserRegistered(address indexed user, string username);
    
    // Struct nhóm các trường dữ liệu thành một kiểu.
    struct User {
        string username;
        uint256 age;
    }
    
    // Mapping tra cứu dữ liệu theo địa chỉ ví.
    mapping(address => User) public users;
    
    // Lưu tên và tuổi rồi phát sự kiện đăng ký.
    function registerUser(string memory _username, uint256 _age) public {
        User storage newUser = users[msg.sender];
        newUser.username = _username;
        newUser.age = _age;
        
        // 2️⃣ Emit the event with msg.sender and username as the inputs
        // CODE HERE 👇
        // Phát sự kiện để ứng dụng theo dõi.
        emit NewUserRegistered(msg.sender, _username);
    }
}
