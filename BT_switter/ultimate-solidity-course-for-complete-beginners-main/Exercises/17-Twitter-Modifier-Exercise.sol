// SPDX-License-Identifier: MIT

// 1️⃣ Add a function called changeTweetLength to change max tweet length
// HINT: use newTweetLength as input for function
// 2️⃣ Create a constructor function to set an owner of contract
// 3️⃣ Create a modifier called onlyOwner
// 4️⃣ Use onlyOwner on the changeTweetLength function

// Bài tập — Chủ sở hữu có thể thay đổi giới hạn độ dài tweet.
pragma solidity ^0.8.0;

contract Twitter {

    uint16 public MAX_TWEET_LENGTH = 280;

    // Struct nhóm các trường dữ liệu thành một kiểu.
    struct Tweet {
        address author;
        string content;
        uint256 timestamp;
        uint256 likes;
    }
    // Mapping tra cứu dữ liệu theo địa chỉ ví.
    mapping(address => Tweet[] ) public tweets;
    address public owner;

    // Chạy một lần khi triển khai hợp đồng.
    constructor() {
        owner = msg.sender;
    }

    // Chỉ chủ sở hữu được gọi hàm sử dụng modifier này.
    modifier onlyOwner() {
        // Nếu điều kiện sai, giao dịch bị revert.
        require(msg.sender == owner, "YOU ARE NOT THE OWNER!");
        // Thực thi thân hàm sử dụng modifier tại vị trí này.
        _;
    }

    // Cập nhật giới hạn độ dài tweet.
    function changeTweetLength(uint16 newTweetLength) public onlyOwner {
        MAX_TWEET_LENGTH = newTweetLength;
    }

    // Tạo tweet và thêm vào danh sách của người gọi.
    function createTweet(string memory _tweet) public {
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
