// SPDX-License-Identifier: MIT

// 1️⃣ Create a loop to calcualte all expenses for the user
// HINT: Create a total expenses variable with uint type
// HINT: Loop over expenses array with for loop
// HINT: add up all expenses cost
// HINT: return total expenses

// Bài tập — Duyệt danh sách chi phí của từng địa chỉ ví.
pragma solidity ^0.8.0;

contract ExpenseTracker {
    // Struct nhóm các trường dữ liệu thành một kiểu.
    struct Expense {
        address user;
        string description;
        uint amount;
    }

    Expense[] public expenses;

    // Chạy một lần khi triển khai hợp đồng.
    constructor() {
        expenses.push(Expense(msg.sender, "Groceries", 50));
        expenses.push(Expense(msg.sender, "Transportation", 30));
        expenses.push(Expense(msg.sender, "Dining out", 25));
    }

    // Thêm khoản chi gắn với người gọi.
    function addExpense(string memory _description, uint _amount) public {
        expenses.push(Expense(msg.sender, _description, _amount));
    }

    // Cộng các khoản chi thuộc người dùng được chọn.
    function getTotalExpenses(address _user) public view returns (uint) {
        // Your code here
        uint256 totalExpenses;

        // Duyệt từng phần tử trong danh sách.
        for(uint i = 0; i < expenses.length; i++){
            if(expenses[i].user == _user){
                totalExpenses += expenses[i].amount;
            }
        }

        return totalExpenses;

    }
}
