// SPDX-License-Identifier: MIT

// 2️⃣ Add a getProfile() function to the interface ✅ 
// 3️⃣ Initialize the IProfile in the contructor ✅ 
// HINT: don't forget to include the _profileContract address as a input 
// 4️⃣ Create a modifier called onlyRegistered that require the msg.sender to have a profile ✅
// HINT: use the getProfile() to get the user
// HINT: check if displayName.length > 0 to make sure the user exists
// 5️⃣ ADD the onlyRegistered modified to createTweet, likeTweet, and unlikeTweet function

import "@openzeppelin/contracts/access/Ownable.sol";

// Bài tập — Twitter đọc hồ sơ từ hợp đồng Profile để kiểm tra đăng ký.
pragma solidity ^0.8.0;

interface IProfile {
    // Struct nhóm các trường dữ liệu thành một kiểu.
    struct UserProfile {
        string displayName;
        string bio;
    }
    
    // CODE HERE

    // Trả về hồ sơ của địa chỉ được truyền vào.
    function getProfile (address _user) external view returns (UserProfile memory);
}

contract Twitter is Ownable {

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
    // Mỗi ví chỉ được thích một lần cho mỗi tweet của một tác giả.
    mapping(address => mapping(uint256 => mapping(address => bool))) public hasLiked;

    // Phản hồi gắn với tác giả và ID của tweet gốc.
    struct Reply {
        address author;
        string content;
        uint256 timestamp;
        bool isNested;
        uint256 parentId;
    }
    mapping(address => mapping(uint256 => Reply[])) private replies;

    event ReplyToReplyCreated(address indexed author, address indexed tweetAuthor, uint256 indexed tweetId, uint256 parentId, string content);
    event ReplyCreated(address indexed author, address indexed tweetAuthor, uint256 indexed tweetId, string content);

    // profile contract defined here 
    IProfile profileContract;

    // Define the events
    // Sự kiện được ghi vào log giao dịch.
    event TweetCreated(uint256 id, address author, string content, uint256 timestamp);
    // Sự kiện được ghi vào log giao dịch.
    event TweetLiked(address liker, address tweetAuthor, uint256 tweetId, uint256 newLikeCount);
    // Sự kiện được ghi vào log giao dịch.
    event TweetUnliked(address unliker, address tweetAuthor, uint256 tweetId, uint256 newLikeCount);

    // Kiểm tra tên hiển thị của người gọi trước khi cho phép thao tác.
    modifier onlyRegistered(){
        IProfile.UserProfile memory userProfileTemp = profileContract.getProfile(msg.sender);
        // Nếu điều kiện sai, giao dịch bị revert.
        require(bytes(userProfileTemp.displayName).length > 0, "USER NOT REGISTERED");
        // Thực thi thân hàm sử dụng modifier tại vị trí này.
        _;
    }

    // Chạy một lần khi triển khai hợp đồng.
    constructor(address _profileContract) {
        // Gắn interface với địa chỉ hợp đồng Profile.
        profileContract = IProfile(_profileContract);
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
    function createTweet(string memory _tweet) public  onlyRegistered {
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
    function likeTweet(address author, uint256 id) external  onlyRegistered {  
        // Nếu điều kiện sai, giao dịch bị revert.
        require(id < tweets[author].length, "TWEET DOES NOT EXIST");

        require(!hasLiked[author][id][msg.sender], "ALREADY LIKED");
        hasLiked[author][id][msg.sender] = true;
        tweets[author][id].likes++;

        // Emit the TweetLiked event
        // Phát sự kiện để ứng dụng theo dõi.
        emit TweetLiked(msg.sender, author, id, tweets[author][id].likes);
    }

    // Giảm lượt thích sau khi kiểm tra số lượt thích.
    function unlikeTweet(address author, uint256 id) external  onlyRegistered {
        // Nếu điều kiện sai, giao dịch bị revert.
        require(id < tweets[author].length, "TWEET DOES NOT EXIST");
        // Nếu điều kiện sai, giao dịch bị revert.
        require(hasLiked[author][id][msg.sender], "YOU HAVE NOT LIKED");
        hasLiked[author][id][msg.sender] = false;
        
        tweets[author][id].likes--;

        // Phát sự kiện để ứng dụng theo dõi.
        emit TweetUnliked(msg.sender, author, id, tweets[author][id].likes );
    }

    // Người đã đăng ký có thể trả lời một tweet tồn tại.
    function replyTweet(address author, uint256 id, string memory content) external onlyRegistered {
        require(id < tweets[author].length, "TWEET DOES NOT EXIST");
        require(bytes(content).length > 0 && bytes(content).length <= MAX_TWEET_LENGTH, "INVALID REPLY LENGTH");
        replies[author][id].push(Reply(msg.sender, content, block.timestamp, false, 0));
        emit ReplyCreated(msg.sender, author, id, content);
    }

    // Trả lời một phản hồi đã tồn tại trong tweet. parentId là chỉ số trong getReplies.
    function replyToReply(address author, uint256 id, uint256 parentId, string memory content) external onlyRegistered {
        require(id < tweets[author].length, "TWEET DOES NOT EXIST");
        require(parentId < replies[author][id].length, "REPLY DOES NOT EXIST");
        require(bytes(content).length > 0 && bytes(content).length <= MAX_TWEET_LENGTH, "INVALID REPLY LENGTH");
        replies[author][id].push(Reply(msg.sender, content, block.timestamp, true, parentId));
        emit ReplyToReplyCreated(msg.sender, author, id, parentId, content);
    }

    // Đọc danh sách trả lời của tweet theo tác giả và ID.
    function getReplies(address author, uint256 id) external view returns (Reply[] memory) {
        require(id < tweets[author].length, "TWEET DOES NOT EXIST");
        return replies[author][id];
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
