package com.webapp.bankingportal;

import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

import com.jayway.jsonpath.JsonPath;

import com.webapp.bankingportal.dto.LoginRequest;
import com.webapp.bankingportal.entity.Account;
import com.webapp.bankingportal.entity.User;
import com.webapp.bankingportal.repository.AccountRepository;
import com.webapp.bankingportal.util.JsonUtil;

import lombok.val;

public class AdminControllerTests extends BaseTest {

    @Autowired
    private AccountRepository accountRepository;

    private String createAdminAndLogin() throws Exception {
        val admin = new User();
        admin.setName("Test Admin");
        admin.setPassword(passwordEncoder.encode("Admin@123"));
        admin.setRole("ADMIN");
        admin.setEmail("admin@test.com");
        admin.setCountryCode("US");
        admin.setPhoneNumber("+12125551234");
        admin.setAddress("Admin Office");
        userRepository.save(admin);

        val account = new Account();
        account.setUser(admin);
        account.setAccountNumber("ADM001");
        account.setAccountType("Savings");
        account.setBranch("NIT");
        account.setIfscCode("NIT001");
        account.setBalance(0.0);
        account.setAccountStatus("ACTIVE");
        accountRepository.save(account);

        admin.setAccount(account);

        val loginRequest = new LoginRequest("ADM001", "Admin@123");
        val loginResult = mockMvc.perform(MockMvcRequestBuilders
                .post("/api/users/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(JsonUtil.toJson(loginRequest)))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andReturn();

        val responseBody = loginResult.getResponse().getContentAsString();
        return JsonPath.read(responseBody, "$.token");
    }

    @Test
    public void test_get_all_users_as_admin() throws Exception {
        val token = createAdminAndLogin();

        val result = mockMvc.perform(MockMvcRequestBuilders
                .get("/api/admin/users")
                .header("Authorization", "Bearer " + token))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andReturn();

        val responseBody = result.getResponse().getContentAsString();
        assertTrue(responseBody.contains("admin@test.com"));
    }

    @Test
    public void test_get_all_accounts_as_admin() throws Exception {
        val token = createAdminAndLogin();

        mockMvc.perform(MockMvcRequestBuilders
                .get("/api/admin/accounts")
                .header("Authorization", "Bearer " + token))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].accountNumber").value("ADM001"));
    }

    @Test
    public void test_get_user_by_account_number_as_admin() throws Exception {
        val token = createAdminAndLogin();

        mockMvc.perform(MockMvcRequestBuilders
                .get("/api/admin/users/ADM001")
                .header("Authorization", "Bearer " + token))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.user.email").value("admin@test.com"))
                .andExpect(MockMvcResultMatchers.jsonPath("$.account.accountNumber").value("ADM001"));
    }

    @Test
    public void test_get_user_by_invalid_account_number_as_admin() throws Exception {
        val token = createAdminAndLogin();

        mockMvc.perform(MockMvcRequestBuilders
                .get("/api/admin/users/INVALID")
                .header("Authorization", "Bearer " + token))
                .andExpect(MockMvcResultMatchers.status().isNotFound());
    }

    @Test
    public void test_update_account_status_as_admin() throws Exception {
        val token = createAdminAndLogin();

        val request = JsonUtil.toJson(java.util.Map.of("status", "INACTIVE"));

        mockMvc.perform(MockMvcRequestBuilders
                .put("/api/admin/accounts/ADM001/status")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(request))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.accountNumber").value("ADM001"))
                .andExpect(MockMvcResultMatchers.jsonPath("$.status").value("INACTIVE"));
    }

    @Test
    public void test_admin_endpoints_rejected_for_regular_user() throws Exception {
        val userDetails = createAndLoginUser();
        val token = userDetails.get("token");

        mockMvc.perform(MockMvcRequestBuilders
                .get("/api/admin/users")
                .header("Authorization", "Bearer " + token))
                .andExpect(MockMvcResultMatchers.status().isBadRequest());
    }
}
