// SPDX-License-Identifier: MIT

// Bài tập — Token mẫu hỗ trợ tạm dừng chuyển tiền.
pragma solidity ^0.8.0;

contract PausableToken {
    address public owner;
    bool public paused;
    // Mapping tra cứu dữ liệu theo địa chỉ ví.
    mapping(address => uint) public balances;

    // Chạy một lần khi triển khai hợp đồng.
    constructor() {
        owner = msg.sender;
        paused = false;
        balances[owner] = 1000;
    }

    // Chỉ chủ sở hữu được gọi hàm sử dụng modifier này.
    modifier onlyOwner() {
        // Nếu điều kiện sai, giao dịch bị revert.
        require(msg.sender == owner, "Only owner can perform this action");
        // Thực thi thân hàm sử dụng modifier tại vị trí này.
        _;
    }

    // Chặn thao tác khi hợp đồng đang tạm dừng.
    modifier notPaused() {
        // Nếu điều kiện sai, giao dịch bị revert.
        require(!paused, "Contract is paused");
        // Thực thi thân hàm sử dụng modifier tại vị trí này.
        _;
    }

    // Tạm dừng chuyển token.
    function pause() public onlyOwner {
        paused = true;
    }

    // Cho phép chuyển token trở lại.
    function unpause() public onlyOwner {
        paused = false;
    }

    // Kiểm tra số dư, trừ ở người gửi và cộng ở người nhận.
    function transfer(address to, uint amount) public notPaused {
        // Nếu điều kiện sai, giao dịch bị revert.
        require(balances[msg.sender] >= amount, "Insufficient balance");

        balances[msg.sender] -= amount;
        balances[to] += amount;
    }
}
