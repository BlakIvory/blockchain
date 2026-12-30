# Hướng dẫn kiểm tra bài tập

Các hợp đồng đã được hoàn thiện trong thư mục Exercises, tham khảo Solutions của khóa học.

Cài Node.js, mở terminal tại thư mục này và chạy

    npm ci
    npm test

Lệnh test biên dịch riêng từng tệp Solidity bằng solc 0.8.24. OpenZeppelin 4.9.6 được dùng cho các bài Ownable. Đây là kiểm tra biên dịch, chưa phải kiểm thử giao dịch trên EVM.

Giới hạn tweet trong các bài sử dụng số byte UTF-8 theo gợi ý của khóa học. Các bài 22 và 29 liên kết đến CodeSandbox trong readme gốc, không có mã DApp trong thư mục Exercises.

# Demo giao dịch cục bộ

Trong PowerShell, mở thư mục dự án và chạy

    npm.cmd ci
    npm.cmd run demo -- 28

Bài 28 tạo hồ sơ rồi đăng tweet trên blockchain giả lập trong bộ nhớ. Có thể đổi 28 thành 4, 7-11, 13, 15, 16, 17, 18, 20, 21, 23, 24, 25, 26 hoặc 27.

Chạy tất cả bằng

    npm.cmd run demo -- all

Demo tự triển khai hợp đồng, gửi giao dịch và kiểm tra kết quả. Mỗi lần chạy tạo blockchain mới, không cần MetaMask hay ETH thật. Địa chỉ ví và số block có thể thay đổi. Ganache có thể hiển thị cảnh báo µWS trên phiên bản Node mới và tiếp tục bằng JavaScript.

Các thư viện demo có cảnh báo bảo mật từ npm, gồm các gói phụ thuộc của Ganache. Chỉ dùng môi trường mô phỏng cục bộ này cho bài học.

# Demo giao diện nhập và xuất

    npm.cmd run demo:web

Mở http://127.0.0.1:3000. Giữ cửa sổ PowerShell đang chạy. Dừng bằng Ctrl+C.

Bài 4 chọn phép toán, nhập số rồi bấm Gọi hàm để xem kết quả lưu trong hợp đồng.

Bài 28 chọn Ví A, nhập tên và tiểu sử, tạo hồ sơ rồi đăng tweet. Chuyển sang Ví B và thử đăng khi chưa có hồ sơ để xem lỗi. Tạo hồ sơ cho B rồi thích tweet ID 0 của A. Phần trạng thái hiển thị hồ sơ, tweet và lượt thích.

Mỗi lần khởi động tạo blockchain mới. Giao diện dùng các hợp đồng trong Exercises và chạy trên máy cục bộ.

# Demo Like và Reply

Chạy npm.cmd run demo:web rồi mở http://127.0.0.1:3000.

1. Ví A tạo hồ sơ và đăng tweet.
2. Chọn Ví B, tạo hồ sơ.
3. Nhập ID 0 của tweet A và bấm Thích tweet.
4. Nhập nội dung trả lời và bấm Gửi Reply.
5. Xem lượt thích và phản hồi trong trạng thái Twitter.
6. Bấm Bỏ thích để giảm lượt thích của Ví B.

Mỗi ví chỉ có một lượt thích trên mỗi tweet. Chỉ ví đã thích mới bỏ thích được. Reply yêu cầu hồ sơ, tweet tồn tại và nội dung từ 1 đến giới hạn byte của tweet.

Kiểm tra tự động bài 28 bằng npm.cmd run demo -- 28.
