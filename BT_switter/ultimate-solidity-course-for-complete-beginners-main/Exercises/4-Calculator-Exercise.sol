// SPDX-License-Identifier: MIT

// Bài tập — Máy tính lưu kết quả và cập nhật qua từng phép toán.
pragma solidity ^0.8.0;

// 0. Make a contract called Calculator ✅
// 1. Create Result variable to store result ✅
// 2. Create functions to add, subtract, and multiply to result ✅
// 3. Create a function to get result ✅

contract Calculator {

    uint256 result = 0;

    // Cộng num vào kết quả đang lưu.
    function add( uint256 num) external {
        result += num;
    }

    // Trừ num khỏi kết quả. Solidity 0.8 sẽ revert nếu kết quả âm.
    function subtract(uint256 num) public {
        result -= num;
    }

    // Nhân kết quả hiện tại với num.
    function multiply(uint256 num) public {
        result *= num;
    }

    // Đọc kết quả mà không thay đổi trạng thái.
    function get() public view  returns (uint256) {
        return result;
    }

}
