// SPDX-License-Identifier: MIT

// Bài tập — Mỗi địa chỉ ví có một danh sách tweet dạng chuỗi.
pragma solidity ^0.8.0;

// 1. Create a Twitter Contract ✅
// 2. Create a mapping between user and tweet ✅
// 3. Add function to create a tweet and save it in mapping ✅
// 4. Create a function to get Tweet ✅
// 5. Add array of tweets ✅

contract Twitter {

    // add our code
    // Mapping tra cứu dữ liệu theo địa chỉ ví.
    mapping(address => string[] ) public tweets;

    // Tạo tweet và thêm vào danh sách của người gọi.
    function createTweet(string memory _tweet) public {
        // Thêm tweet vào cuối danh sách của người gọi.
        tweets[msg.sender].push(_tweet);
    }

    // Đọc một tweet theo chỉ số trong danh sách.
    function getTweet(address _owner, uint _i) public view returns (string memory) {
        // Đọc tweet từ danh sách đã lưu.
        return tweets[_owner][_i];
    }

    // Trả về danh sách tweet của địa chỉ được truyền vào.
    function getAllTweets(address _owner) public view returns (string[] memory ){
        // Đọc tweet từ danh sách đã lưu.
        return tweets[_owner];
    }

}
