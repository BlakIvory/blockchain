// SPDX-License-Identifier: MIT

// Bài tập — Require giới hạn nội dung ở 280 byte UTF-8.
pragma solidity ^0.8.0;

// 1️⃣  Use require to limit the length of the tweet to be only 280 characters

contract Twitter {

    // define our struct

    uint16 constant MAX_TWEET_LENGTH = 280;

    // Struct nhóm các trường dữ liệu thành một kiểu.
    struct Tweet {
        address author;
        string content;
        uint256 timestamp;
        uint256 likes;
    }

    // add our code
    // Mapping tra cứu dữ liệu theo địa chỉ ví.
    mapping(address => Tweet[] ) public tweets;

    // Tạo tweet và thêm vào danh sách của người gọi.
    function createTweet(string memory _tweet) public {
        // conditional
        // if tweet length <= 280 then we are good, otherwise we revert
        // Nếu điều kiện sai, giao dịch bị revert.
        // Đo độ dài chuỗi theo byte UTF-8.
        require(bytes(_tweet).length <= MAX_TWEET_LENGTH, "Tweet is too long bro!" );

        Tweet memory newTweet = Tweet({
            author: msg.sender,
            content: _tweet,
            timestamp: block.timestamp,
            likes: 0
        });

        // Thêm tweet vào cuối danh sách của người gọi.
        tweets[msg.sender].push(newTweet);
    }

    // Đọc một tweet theo chỉ số trong danh sách.
    function getTweet( uint _i) public view returns (Tweet memory) {
        // Đọc tweet từ danh sách đã lưu.
        return tweets[msg.sender][_i];
    }

    // Trả về danh sách tweet của địa chỉ được truyền vào.
    function getAllTweets(address _owner) public view returns (Tweet[] memory ){
        // Đọc tweet từ danh sách đã lưu.
        return tweets[_owner];
    }

}
