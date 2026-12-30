// SPDX-License-Identifier: MIT

// 1️⃣ Add id to Tweet Struct to make every Tweet Unique
// 2️⃣ Set the id to be the Tweet[] length 
// HINT: you do it in the createTweet function
// 3️⃣ Add a function to like the tweet
// HINT: there should be 2 parameters, id and author
// 4️⃣ Add a function to unlike the tweet
// HINT: make sure you can unlike only if likes count is greater then 0
// 4️⃣ Mark both functions external

// Bài tập — Mỗi tweet có ID trong danh sách của tác giả và bộ đếm lượt thích.
pragma solidity ^0.8.0;

contract Twitter {

    uint16 public MAX_TWEET_LENGTH = 280;

    // Struct nhóm các trường dữ liệu thành một kiểu.
    struct Tweet {
        uint256 id;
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
            id: tweets[msg.sender].length,
            author: msg.sender,
            content: _tweet,
            timestamp: block.timestamp,
            likes: 0
        });

        // Thêm tweet vào cuối danh sách của người gọi.
        tweets[msg.sender].push(newTweet);
    }

    // Tăng lượt thích của tweet theo tác giả và ID.
    function likeTweet(address author, uint256 id) external {  
        // Nếu điều kiện sai, giao dịch bị revert.
        require(tweets[author][id].id == id, "TWEET DOES NOT EXIST");

        tweets[author][id].likes++;
    }

    // Giảm lượt thích sau khi kiểm tra số lượt thích.
    function unlikeTweet(address author, uint256 id) external {
        // Nếu điều kiện sai, giao dịch bị revert.
        require(tweets[author][id].id == id, "TWEET DOES NOT EXIST");
        // Nếu điều kiện sai, giao dịch bị revert.
        require(tweets[author][id].likes > 0, "TWEET HAS NO LIKES");
        
        tweets[author][id].likes--;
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
