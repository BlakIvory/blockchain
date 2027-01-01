# Tài Liệu Hướng Dẫn Chạy Local & Chuẩn Bị Báo Cáo — Switter (Blockchain Twitter Demo)

Tài liệu này mô tả đầy đủ cách biên dịch, triển khai và chạy ứng dụng **Switter (Twitter trên Blockchain — Bài 28)** hoàn toàn ở **môi trường Local (máy cá nhân)** bằng Node.js + Ganache thay cho Remix IDE, đồng thời tổng hợp **các hàm xử lý quan trọng** và **các điểm cần lưu ý khi viết báo cáo / bảo vệ**.

---

## 1. Tổng quan kiến trúc chạy Local (Thay thế Remix IDE)

Thay vì dán mã Solidity lên Remix IDE, cài MetaMask và xin ETH testnet Sepolia, dự án này chạy toàn bộ quy trình blockchain ngay trên máy cục bộ:

| Thành phần | Cách cũ (Remix IDE) | Cách hiện tại (Chạy Local) |
| --- | --- | --- |
| Trình biên dịch Solidity | Remix Compiler trên web | `solc 0.8.24` (biên dịch trực tiếp từ file `.sol`) |
| Mạng Blockchain | Remix VM hoặc Testnet Sepolia | `ganache 7.9.2` chạy trong bộ nhớ (in-memory) |
| Thư viện giao tiếp EVM | MetaMask + Web3/Ethers trên trình duyệt | `ethers 6.18.0` kết nối qua `BrowserProvider` |
| Ví ký giao dịch | Tài khoản MetaMask, cần faucet ETH | 2 ví Ganache cục bộ (mỗi ví sẵn `1000 ETH` ảo) |
| Giao diện DApp | CodeSandbox (bài 22, 29) | Web server cục bộ `web-demo.cjs` + giao diện `demo.html` |

### Luồng hoạt động tổng thể

```text
Trình duyệt (demo.html - X Dark Mode)
   │  POST /api { action, wallet, ... }
   ▼
HTTP Server cục bộ (web-demo.cjs - http://127.0.0.1:3000)
   │  solc.compile() -> ethers.ContractFactory -> connect(wallets[i])
   ▼
Ganache Local Blockchain (in-memory EVM, 2 ví A & B)
   ├── Contract Profile (Exercises/28-Twitter-Interaction-Exercise-User.sol)
   └── Contract Twitter (Exercises/28-Twitter-Interaction-Exercise-Main.sol)
           └── gọi chéo sang Profile qua interface IProfile
```

### Cấu trúc các tệp quan trọng trong dự án

- `START.bat`: Script khởi động nhanh trên Windows (kiểm tra Node.js, tự cài `node_modules` nếu thiếu, chạy `web-demo.cjs --open` và tự mở trình duyệt).
- `web-demo.cjs`: Backend cục bộ biên dịch & triển khai 2 hợp đồng (`Profile`, `Twitter`), cung cấp API `/api` để ký giao dịch, đọc trạng thái on-chain và chuẩn hóa thông báo lỗi revert.
- `demo.html`: Giao diện web 3 màn hình theo phong cách X Dark Mode (Chọn tài khoản → Thiết lập hồ sơ → Newsfeed + Đổi tài khoản).
- `Exercises/28-Twitter-Interaction-Exercise-User.sol`: Hợp đồng `Profile` quản lý hồ sơ người dùng.
- `Exercises/28-Twitter-Interaction-Exercise-Main.sol`: Hợp đồng `Twitter` quản lý bài viết, lượt thích, phản hồi và phản hồi lồng nhau.
- `demo.cjs`: Script chạy kiểm thử giao dịch tự động trên terminal cho bài 28 và toàn bộ các bài tập khác (`4`, `7-11`, `13`, `15`–`18`, `20`, `21`, `23`–`28`).
- `verify.cjs`: Script kiểm tra biên dịch tất cả các tệp `.sol` trong thư mục `Exercises/`.

---

## 2. Hướng dẫn cài đặt và chạy ở Local

### Yêu cầu môi trường
- Đã cài **Node.js** (có `node` và `npm`).
- Không cần cài Remix, không cần MetaMask, không cần ETH thật.

### Cách 1: Chạy demo giao diện Web (Khuyên dùng khi thuyết trình)

- **Cách nhanh (Windows)**: double-click tệp `START.bat` trong thư mục dự án. Script sẽ tự cài thư viện lần đầu (nếu chưa có `node_modules`), khởi động server và tự mở `http://127.0.0.1:3000`.
- **Hoặc chạy bằng PowerShell** tại thư mục dự án:
  ```powershell
  npm.cmd ci
  npm.cmd run demo:web
  ```
  Sau đó mở trình duyệt tại địa chỉ `http://127.0.0.1:3000`.

> Giữ cửa sổ dòng lệnh mở trong suốt quá trình demo. Nhấn `Ctrl + C` để dừng server.

### Kịch bản thao tác demo trực tiếp (3 bước)
1. **Màn hình 1 — Chọn tài khoản**:
   - Quan sát 2 tài khoản Ganache (**Ví A**, **Ví B**), địa chỉ ví, số dư `1000 ETH` và địa chỉ 2 smart contract (`Profile`, `Twitter`) đã triển khai.
   - Chọn **Ví A** → vì chưa có hồ sơ, hệ thống chuyển sang bước Thiết lập hồ sơ.
2. **Màn hình 2 — Thiết lập hồ sơ**:
   - Nhập **Tên hiển thị** và **Tiểu sử** → bấm **Lưu hồ sơ & Vào Newsfeed**.
   - Giao dịch `setProfile` được đào vào một block mới, số dư ETH giảm nhẹ do phí gas.
3. **Màn hình 3 — Newsfeed & Chuyển tài khoản**:
   - Bấm **+ Đăng feed** để đăng bài viết đầu tiên (quan sát bộ đếm byte UTF-8 tối đa `280 byte`).
   - Bấm khung tài khoản ở góc dưới bên trái (hoặc **Đổi tài khoản**) để chuyển sang **Ví B**.
   - **Demo kiểm tra điều kiện smart contract (rất ăn điểm khi báo cáo)**:
     - Chọn **Xem feed luôn** (chưa tạo hồ sơ cho Ví B) → thử bấm **Thích** hoặc **Đăng feed** → contract sẽ revert `USER NOT REGISTERED` và giao diện hiển thị thông báo lỗi tiếng Việt cụ thể kèm nút **Tạo hồ sơ ngay**.
     - Tạo hồ sơ cho **Ví B** → quay lại Newsfeed → bấm **Thích** (tim chuyển màu), bấm **Trả lời** bài viết của Ví A, sau đó chuyển lại **Ví A** để trả lời lồng nhau vào bình luận của Ví B (`replyToReply`), cuối cùng thử **Bỏ thích**.
   - Quan sát cột phải (**Nhật ký giao dịch**): hiển thị rõ từng block thành công và các lỗi bị contract từ chối.

### Cách 2: Chạy kiểm thử tự động qua Terminal (CLI)

Chạy kiểm thử riêng bài 28 (Twitter + Profile + Like/Unlike + Reply + Nested Reply):
```powershell
npm.cmd run demo -- 28
```

Chạy kiểm thử toàn bộ các bài tập trong khóa học:
```powershell
npm.cmd run demo -- all
```

### Cách 3: Kiểm tra biên dịch toàn bộ Smart Contract

```powershell
npm.cmd test
```
Lệnh này chạy `verify.cjs` để biên dịch từng file `.sol` trong `Exercises/` bằng `solc 0.8.24` cùng thư viện `@openzeppelin/contracts 4.9.6`.

---

## 3. Các hàm & thành phần xử lý quan trọng

### 3.1. Hợp đồng `Profile` (`Exercises/28-Twitter-Interaction-Exercise-User.sol`)

| Thành phần / Hàm | Loại | Vai trò xử lý |
| --- | --- | --- |
| `struct UserProfile` | Kiểu dữ liệu | Gom `displayName` và `bio` thành một cấu trúc hồ sơ. |
| `mapping(address => UserProfile) public profiles` | Lưu trữ | Ánh xạ mỗi địa chỉ ví sang 1 hồ sơ duy nhất trên blockchain. |
| `setProfile(string _displayName, string _bio)` | Ghi (tốn gas) | Lưu hoặc cập nhật hồ sơ cho chính ví gọi hàm (`msg.sender`). |
| `getProfile(address _user)` | Đọc (`view`) | Trả về `UserProfile` của một địa chỉ bất kỳ; được hợp đồng `Twitter` gọi chéo. |

### 3.2. Hợp đồng `Twitter` (`Exercises/28-Twitter-Interaction-Exercise-Main.sol`)

Hợp đồng kế thừa `Ownable` từ OpenZeppelin và giữ tham chiếu tới hợp đồng `Profile` thông qua interface `IProfile`.

#### Cấu trúc dữ liệu & Biến trạng thái quan trọng
- `uint16 public MAX_TWEET_LENGTH = 280`: Giới hạn độ dài tối đa của tweet và reply (tính theo **byte UTF-8**).
- `mapping(address => Tweet[]) public tweets`: Lưu danh sách bài đăng theo địa chỉ tác giả; `id` của tweet chính là chỉ số phần tử trong mảng.
- `mapping(address => mapping(uint256 => mapping(address => bool))) public hasLiked`: Mapping 3 chiều `[tác giả][tweetId][người thích]` để đảm bảo **mỗi ví chỉ được thích tối đa 1 lần** cho mỗi tweet.
- `mapping(address => mapping(uint256 => Reply[])) private replies`: Lưu danh sách bình luận gắn với từng tweet; mỗi `Reply` có `isNested` và `parentId` để hỗ trợ **trả lời lồng nhau**.
- `IProfile profileContract`: Giao diện gọi sang hợp đồng `Profile` đã deploy trước đó.

#### Modifier & Các hàm nghiệp vụ cốt lõi

| Hàm / Modifier | Vai trò xử lý & Điều kiện kiểm tra (`require`) |
| --- | --- |
| `constructor(address _profileContract)` | Chạy 1 lần khi deploy để gắn địa chỉ hợp đồng `Profile` vào `profileContract`. |
| `modifier onlyRegistered()` | **Chốt chặn quan trọng nhất**: gọi `profileContract.getProfile(msg.sender)` và kiểm tra `bytes(displayName).length > 0`. Nếu chưa đăng ký → revert `"USER NOT REGISTERED"`. Áp dụng cho toàn bộ hàm ghi (`createTweet`, `likeTweet`, `unlikeTweet`, `replyTweet`, `replyToReply`). |
| `createTweet(string _tweet)` | Yêu cầu `onlyRegistered` và `bytes(_tweet).length <= MAX_TWEET_LENGTH` (nếu vượt → revert `"Tweet is too long bro!"`). Tạo `Tweet` với `block.timestamp`, thêm vào `tweets[msg.sender]` và phát sự kiện `TweetCreated`. |
| `likeTweet(address author, uint256 id)` | Kiểm tra `id < tweets[author].length` (`"TWEET DOES NOT EXIST"`) và `!hasLiked[author][id][msg.sender]` (`"ALREADY LIKED"`). Đánh dấu `hasLiked = true`, tăng `likes`, phát `TweetLiked`. |
| `unlikeTweet(address author, uint256 id)` | Kiểm tra tweet tồn tại và `hasLiked[author][id][msg.sender]` (`"YOU HAVE NOT LIKED"`). Đảm bảo chỉ người đã thích mới có quyền bỏ thích. Đặt `hasLiked = false`, giảm `likes`, phát `TweetUnliked`. |
| `replyTweet(address author, uint256 id, string content)` | Kiểm tra tweet tồn tại và độ dài `1..MAX_TWEET_LENGTH` (`"INVALID REPLY LENGTH"`). Thêm `Reply` với `isNested = false`, phát `ReplyCreated`. |
| `replyToReply(address author, uint256 id, uint256 parentId, string content)` | Kiểm tra tweet tồn tại, `parentId < replies[author][id].length` (`"REPLY DOES NOT EXIST"`) và độ dài hợp lệ. Thêm `Reply` với `isNested = true, parentId`, phát `ReplyToReplyCreated`. |
| `changeTweetLength(uint16 newTweetLength)` | Gắn modifier `onlyOwner` (từ `Ownable`) — chỉ chủ sở hữu triển khai hợp đồng mới có quyền thay đổi `MAX_TWEET_LENGTH`. |
| `getAllTweets`, `getReplies`, `getTotalLikes`, `getTweet` | Các hàm `view` chỉ đọc dữ liệu từ blockchain, không làm thay đổi trạng thái và không tốn gas khi gọi đọc. |

### 3.3. Backend cầu nối Local (`web-demo.cjs`)

| Hàm / Cơ chế | Vai trò xử lý |
| --- | --- |
| `compile(file, name)` | Đọc file `.sol` trong `Exercises/`, gọi `solc.compile()` lấy `abi` và `bytecode`, kèm callback `import` tự nạp `@openzeppelin/contracts` từ `node_modules`. |
| `deploy(file, name, ...args)` | Dùng `ethers.ContractFactory` triển khai `Profile` trước, lấy địa chỉ của `Profile` truyền vào constructor khi triển khai `Twitter`. |
| `handle(body)` | Điều phối các thao tác `state`, `profile`, `tweet`, `like`, `unlike`, `reply`, `replyNested`. Dùng `twitter.connect(wallets[wallet])` để ký giao dịch bằng đúng ví đang chọn, chờ `wait()` xác nhận block, sau đó tổng hợp trạng thái mới nhất (`profiles`, `tweets`, `replies`, `likedBy`, `balances`, `contracts`, `blockNumber`). |
| `extractRevertReason(e)` & `formatError(e, reqBody)` | Khi EVM revert qua `ethers v6` + `Ganache`, lý do thật nằm trong `e.info.error.data.reason` (trong khi `e.shortMessage` chỉ báo `"missing revert data"`). Hàm này trích xuất đúng chuỗi revert và chuyển thành thông báo tiếng Việt chi tiết theo từng ví & hành động. |
| `new ethers.BrowserProvider(rpc, undefined, { cacheTimeout: -1 })` | Tắt bộ nhớ đệm `250ms` mặc định của ethers v6 để tránh tình huống ngay sau khi tạo hồ sơ, lệnh gọi tiếp theo vẫn nhận kết quả revert bị cache trước đó. |
| Bảo mật cục bộ | Server chỉ lắng nghe trên `127.0.0.1:3000`, kiểm tra header `Origin`, giới hạn kích thước body tối đa `16 KB`. |

### 3.4. Giao diện người dùng (`demo.html`)

- **Kiến trúc SPA 3 màn hình** (`viewSelect`, `viewSetup`, `viewFeed`) + 3 modal (`composerModal`, `switchModal`, `profileModal`).
- **Đếm dung lượng chính xác theo byte UTF-8** bằng `new TextEncoder().encode(text).length` khớp đúng với `bytes(...).length` trong Solidity.
- **Hiển thị an toàn chống XSS**: toàn bộ nội dung tweet, tên, tiểu sử, reply đều được render bằng `document.createElement` và `.textContent` (không chèn HTML thô từ dữ liệu người dùng).

---

## 4. Những điểm quan trọng cần chú ý khi làm báo cáo & bảo vệ

### 4.1. Các chi tiết kỹ thuật dễ bị nhầm lẫn
1. **Thứ tự triển khai hợp đồng (Deployment Order)**:
   - Bắt buộc deploy `Profile` trước để có địa chỉ hợp đồng, sau đó mới truyền địa chỉ đó vào `constructor` của `Twitter`. Nếu đổi thứ tự sẽ không có địa chỉ để liên kết `IProfile`.
2. **Giới hạn 280 là 280 byte UTF-8, không phải 280 ký tự**:
   - Trong Solidity, `bytes(str).length` đếm số byte. Ký tự ASCII tốn 1 byte, nhưng chữ tiếng Việt có dấu hoặc emoji có thể tốn 2–4 byte. Vì vậy một câu tiếng Việt khoảng 150–200 ký tự vẫn có thể vượt 280 byte và bị revert.
3. **Blockchain chạy trong RAM (In-Memory) sẽ reset khi tắt server**:
   - Mỗi lần tắt và mở lại `START.bat` hoặc `npm.cmd run demo:web`, Ganache tạo mới hoàn toàn blockchain từ block đầu tiên; địa chỉ ví, địa chỉ contract và dữ liệu cũ đều được tạo lại từ đầu.
4. **Phân biệt giao dịch ghi (Transaction) và hàm đọc (`view`)**:
   - `setProfile`, `createTweet`, `likeTweet`, `unlikeTweet`, `replyTweet`, `replyToReply` đều tạo giao dịch mới → **tăng số Block** và **trừ phí gas vào số dư ETH** của ví gửi.
   - `getProfile`, `getAllTweets`, `getReplies`, `hasLiked`, `getTotalLikes` chỉ đọc dữ liệu → **không tốn gas, không tạo block mới**.
5. **Danh tính người dùng là địa chỉ ví (`msg.sender`)**:
   - Không có mật khẩu hay session truyền thống; mọi quyền sở hữu (hồ sơ của ai, ai đăng tweet, ai đã like) đều gắn trực tiếp với `msg.sender` do ví ký.
   - Trong `Profile.sol`, `setProfile("", bio)` về mặt contract vẫn chạy được nhưng khiến `bytes(displayName).length == 0` (tức là bị coi như chưa đăng ký). Backend `web-demo.cjs` đã chủ động chặn tên hiển thị rỗng (`EMPTY_DISPLAY_NAME`) để tránh lỗi gây hiểu nhầm cho người dùng.
6. **Cảnh báo môi trường khi chạy trên máy**:
   - Trên phiên bản Node.js mới, Ganache có thể in cảnh báo `µWS is not compatible... Falling back to a NodeJS implementation` — đây là hành vi bình thường, chương trình vẫn hoạt động ổn định bằng JavaScript.
   - Các cảnh báo `npm audit` đến từ thư viện phụ thuộc của `ganache` — chỉ dùng bộ mô phỏng này cho học tập và demo cục bộ, không dùng cho môi trường production.

### 4.2. Gợi ý các câu hỏi vấn đáp thường gặp

- **Hỏi: Tại sao phải tách thành 2 smart contract `Profile` và `Twitter` thay vì viết chung 1 file?**
  - *Trả lời*: Để minh họa kỹ thuật **Contract-to-Contract Interaction** thông qua `interface IProfile`. Tách riêng giúp module hóa dữ liệu hồ sơ người dùng — sau này nhiều hợp đồng khác (như Game, Forum, Marketplace) đều có thể tái sử dụng chung một hợp đồng `Profile`.
- **Hỏi: Làm sao hợp đồng ngăn chặn việc 1 tài khoản bấm Like nhiều lần hoặc hủy Like của người khác?**
  - *Trả lời*: Dùng mapping 3 chiều `hasLiked[author][tweetId][msg.sender]`. Khi `likeTweet` phải thỏa `!hasLiked[...]`, khi `unlikeTweet` phải thỏa `hasLiked[...]` của chính `msg.sender`, nên không ai có thể spam like hoặc bỏ thích thay người khác.
- **Hỏi: Vì sao trong `Twitter` lại lưu cả `Event` (`TweetCreated`, `TweetLiked`, `ReplyCreated`, `ReplyToReplyCreated`)?**
  - *Trả lời*: Event ghi log nhẹ hơn nhiều so với lưu trữ storage, giúp các ứng dụng bên ngoài (DApp, trình duyệt blockchain, indexer) theo dõi và lắng nghe lịch sử thay đổi trạng thái theo thời gian thực.
- **Hỏi: Không dùng MetaMask thì làm sao ứng dụng local ký được giao dịch?**
  - *Trả lời*: `ganache.provider()` tự khởi tạo sẵn các tài khoản cục bộ kèm private key trong bộ nhớ và cấp `1000 ETH` thử nghiệm; `web-demo.cjs` lấy các `Signer` thông qua `provider.getSigner(0/1)` và gọi `contract.connect(wallets[i])` để ký giao dịch thay cho thao tác bấm xác nhận trên MetaMask.
- **Hỏi: Khi chạy local, làm thế nào để chứng minh các điều kiện `require` trong Solidity thực sự hoạt động?**
  - *Trả lời*: Có thể chứng minh trực tiếp trên giao diện (chuyển sang Ví B chưa tạo hồ sơ rồi bấm Like/Đăng bài để hiện lỗi `USER NOT REGISTERED`, hoặc nhập quá 280 byte để hiện lỗi `Tweet is too long bro!`) hoặc chạy `npm.cmd run demo -- 28` để xem danh sách các kịch bản kiểm thử tự động đánh dấu `(bị từ chối)`.
