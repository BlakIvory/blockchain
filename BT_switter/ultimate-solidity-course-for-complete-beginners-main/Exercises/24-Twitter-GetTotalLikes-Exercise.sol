// SPDX-License-Identifier: MIT

// 1️⃣ Create a function, getTotalLikes, to get total Tweet Likes for the user ✅
// USE parameters of author
// 2️⃣ Loop over all the tweets ✅
// 3️⃣ Sum up totalLikes ✅
// 4️⃣ Return totalLikes ✅

// Bài tập — Duyệt tweet của một tác giả để tính tổng lượt thích.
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

    // Define the events
    // Sự kiện được ghi vào log giao dịch.
    event TweetCreated(uint256 id, address author, string content, uint256 timestamp);
    // Sự kiện được ghi vào log giao dịch.
    event TweetLiked(address liker, address tweetAuthor, uint256 tweetId, uint256 newLikeCount);
    // Sự kiện được ghi vào log giao dịch.
    event TweetUnliked(address unliker, address tweetAuthor, uint256 tweetId, uint256 newLikeCount);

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

    // Cộng lượt thích của tất cả tweet thuộc tác giả.
    function getTotalLikes(address _author) external view returns(uint) {
        uint totalLikes;

        // Duyệt từng phần tử trong danh sách.
        for( uint i = 0; i < tweets[_author].length; i++){
            totalLikes += tweets[_author][i].likes;
        }

        return totalLikes;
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

        // Emit the TweetCreated event
        // Phát sự kiện để ứng dụng theo dõi.
        emit TweetCreated(newTweet.id, newTweet.author, newTweet.content, newTweet.timestamp);
    }

    // Tăng lượt thích của tweet theo tác giả và ID.
    function likeTweet(address author, uint256 id) external {  
        // Nếu điều kiện sai, giao dịch bị revert.
        require(tweets[author][id].id == id, "TWEET DOES NOT EXIST");

        tweets[author][id].likes++;

        // Emit the TweetLiked event
        // Phát sự kiện để ứng dụng theo dõi.
        emit TweetLiked(msg.sender, author, id, tweets[author][id].likes);
    }

    // Giảm lượt thích sau khi kiểm tra số lượt thích.
    function unlikeTweet(address author, uint256 id) external {
        // Nếu điều kiện sai, giao dịch bị revert.
        require(tweets[author][id].id == id, "TWEET DOES NOT EXIST");
        // Nếu điều kiện sai, giao dịch bị revert.
        require(tweets[author][id].likes > 0, "TWEET HAS NO LIKES");
        
        tweets[author][id].likes--;

        // Phát sự kiện để ứng dụng theo dõi.
        emit TweetUnliked(msg.sender, author, id, tweets[author][id].likes );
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


