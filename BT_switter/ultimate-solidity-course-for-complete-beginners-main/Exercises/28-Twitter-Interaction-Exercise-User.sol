// SPDX-License-Identifier: MIT

// 1️⃣ Save UserProfile to the mapping in the setProfile() function
// HINT: don't forget to set the _displayName and _bio

// Bài tập — Twitter đọc hồ sơ từ hợp đồng Profile để kiểm tra đăng ký.
pragma solidity ^0.8.0;

contract Profile {
    // Struct nhóm các trường dữ liệu thành một kiểu.
    struct UserProfile {
        string displayName;
        string bio;
    }
    
    // Mapping tra cứu dữ liệu theo địa chỉ ví.
    mapping(address => UserProfile) public profiles;

    // Lưu tên hiển thị và tiểu sử của người gọi.
    function setProfile(string memory _displayName, string memory _bio) public {
        // CODE HERE 👇
        profiles[msg.sender] = UserProfile(_displayName, _bio);
    }

    // Trả về hồ sơ của địa chỉ được truyền vào.
    function getProfile(address _user) public view returns (UserProfile memory) {
        return profiles[_user];
    }
}
