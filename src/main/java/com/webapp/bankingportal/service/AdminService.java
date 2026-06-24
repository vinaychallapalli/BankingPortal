package com.webapp.bankingportal.service;

import java.util.List;
import java.util.Map;

import com.webapp.bankingportal.dto.AccountResponse;
import com.webapp.bankingportal.dto.UserResponse;

public interface AdminService {

    List<UserResponse> getAllUsers();

    List<AccountResponse> getAllAccounts();

    Map<String, Object> updateAccountStatus(String accountNumber, String status);

    Map<String, Object> getUserByAccountNumber(String accountNumber);
}
