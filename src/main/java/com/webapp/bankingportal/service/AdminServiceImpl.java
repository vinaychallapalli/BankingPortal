package com.webapp.bankingportal.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.webapp.bankingportal.dto.AccountResponse;
import com.webapp.bankingportal.dto.UserResponse;
import com.webapp.bankingportal.entity.Account;
import com.webapp.bankingportal.entity.User;
import com.webapp.bankingportal.exception.NotFoundException;
import com.webapp.bankingportal.exception.UnauthorizedException;
import com.webapp.bankingportal.repository.AccountRepository;
import com.webapp.bankingportal.repository.UserRepository;
import com.webapp.bankingportal.util.ApiMessages;
import com.webapp.bankingportal.util.LoggedinUser;

import lombok.RequiredArgsConstructor;
import lombok.val;

@Service
@RequiredArgsConstructor
public class AdminServiceImpl implements AdminService {

    private static final String ADMIN_ROLE = "ADMIN";

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;

    @Override
    public List<UserResponse> getAllUsers() {
        checkAdminRole();
        return userRepository.findAll().stream()
                .map(UserResponse::new)
                .collect(Collectors.toList());
    }

    @Override
    public List<AccountResponse> getAllAccounts() {
        checkAdminRole();
        return accountRepository.findAll().stream()
                .map(AccountResponse::new)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public Map<String, Object> updateAccountStatus(String accountNumber, String status) {
        checkAdminRole();
        val account = accountRepository.findByAccountNumber(accountNumber);
        if (account == null) {
            throw new NotFoundException(ApiMessages.ACCOUNT_NOT_FOUND.getMessage());
        }
        account.setAccountStatus(status);
        accountRepository.save(account);

        val response = new HashMap<String, Object>();
        response.put("accountNumber", accountNumber);
        response.put("status", status);
        response.put("message", "Account status updated successfully");
        return response;
    }

    @Override
    public Map<String, Object> getUserByAccountNumber(String accountNumber) {
        checkAdminRole();
        val user = userRepository.findByAccountAccountNumber(accountNumber)
                .orElseThrow(() -> new NotFoundException(
                        String.format(ApiMessages.USER_NOT_FOUND_BY_ACCOUNT.getMessage(), accountNumber)));

        val response = new HashMap<String, Object>();
        response.put("user", new UserResponse(user));
        response.put("account", new AccountResponse(user.getAccount()));
        return response;
    }

    private void checkAdminRole() {
        val accountNumber = LoggedinUser.getAccountNumber();
        val user = userRepository.findByAccountAccountNumber(accountNumber)
                .orElseThrow(() -> new UnauthorizedException("User not found"));

        if (!ADMIN_ROLE.equals(user.getRole())) {
            throw new UnauthorizedException("Access denied. Admin privileges required.");
        }
    }
}
