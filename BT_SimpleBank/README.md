# Bài tập SimpleBank

Hợp đồng Solidity quản lý tiền gửi Ether theo địa chỉ ví.

## Chức năng

- `deposit()` nhận ETH qua `msg.value` và cộng vào số dư người gọi.
- `withdraw(amount)` rút số tiền tính bằng wei. Hợp đồng kiểm tra số dư và cập nhật trước khi chuyển ETH bằng `call`.
- `getMyBalance()` trả về số dư của địa chỉ gọi.
- `getBankBalance()` trả về lượng ETH thực tế hợp đồng đang giữ.

Các hàm truy vấn trả về đơn vị wei. 1 ETH = 10^18 wei.

## Chạy kiểm thử

Mở PowerShell tại thư mục này, sau đó chạy

```powershell
npm.cmd install
npm.cmd test
```

Kiểm thử biên dịch bằng solc và triển khai trên Ganache trong bộ nhớ. Hai ví gửi tiền, rút tiền và kiểm tra số dư. Kiểm thử cũng kiểm tra việc từ chối rút quá số dư và số tiền bằng 0.

Nếu Ganache báo không tương thích µWS, nó có thể tự chuyển sang JavaScript. Hãy kiểm tra kết quả cuối cùng của bài test.

## Thử trên Remix

1. Tạo file `SimpleBank.sol` và dán nội dung trong `contracts/SimpleBank.sol`.
2. Biên dịch bằng Solidity 0.8.24, chọn môi trường Remix VM và deploy.
3. Nhập 1 ở ô Value, chọn Ether rồi gọi `deposit`. Đặt Value về 0 sau khi gửi.
4. Gọi `getMyBalance` và `getBankBalance`. Để rút 0,5 ETH, truyền `500000000000000000` vào `withdraw`.
5. Chuyển sang tài khoản khác để thử số dư riêng.

Hợp đồng phục vụ bài tập. Chưa được kiểm toán để sử dụng với tiền thật.
