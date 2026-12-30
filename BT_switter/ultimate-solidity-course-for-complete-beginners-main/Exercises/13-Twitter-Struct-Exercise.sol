// SPDX-License-Identifier: MIT

// Bài tập — Struct Tweet lưu tác giả, nội dung, thời gian và lượt thích.
pragma solidity ^0.8.0;

// 1️⃣ Define a Tweet Struct with author, content, timestamp, likes
// 2️⃣ Add the struct to array
// 3️⃣ Test Tweets

contract Twitter {

    // define our struct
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
    function getTweet(address _owner, uint _i) public view returns (Tweet memory) {
        // Đọc tweet từ danh sách đã lưu.
        return tweets[_owner][_i];
    }

    // Trả về danh sách tweet của địa chỉ được truyền vào.
    function getAllTweets(address _owner) public view returns (Tweet[] memory ){
        // Đọc tweet từ danh sách đã lưu.
        return tweets[_owner];
    }

}
