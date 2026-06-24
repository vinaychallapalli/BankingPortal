package com.webapp.bankingportal.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.webapp.bankingportal.service.AdminService;
import com.webapp.bankingportal.util.JsonUtil;

import lombok.RequiredArgsConstructor;
import lombok.val;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/users")
    public ResponseEntity<String> getAllUsers() {
        val users = adminService.getAllUsers();
        return ResponseEntity.ok(JsonUtil.toJson(users));
    }

    @GetMapping("/accounts")
    public ResponseEntity<String> getAllAccounts() {
        val accounts = adminService.getAllAccounts();
        return ResponseEntity.ok(JsonUtil.toJson(accounts));
    }

    @GetMapping("/users/{accountNumber}")
    public ResponseEntity<String> getUserByAccountNumber(@PathVariable String accountNumber) {
        val userDetails = adminService.getUserByAccountNumber(accountNumber);
        return ResponseEntity.ok(JsonUtil.toJson(userDetails));
    }

    @PutMapping("/accounts/{accountNumber}/status")
    public ResponseEntity<String> updateAccountStatus(
            @PathVariable String accountNumber,
            @RequestBody Map<String, String> request) {
        val status = request.get("status");
        val result = adminService.updateAccountStatus(accountNumber, status);
        return ResponseEntity.ok(JsonUtil.toJson(result));
    }
}
