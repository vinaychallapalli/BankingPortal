package com.webapp.bankingportal;

import java.util.UUID;

import lombok.val;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.http.MediaType;

import com.webapp.bankingportal.entity.Account;
import com.webapp.bankingportal.entity.User;
import com.webapp.bankingportal.service.AccountService;
import com.webapp.bankingportal.util.ApiMessages;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

public class GlobalExceptionHandlerTest extends BaseTest {

    @MockitoBean
    private AccountService accountService;

    @Test
    void whenRedisConnectionFails_shouldReturn503() throws Exception {
        Mockito.when(accountService.createAccount(Mockito.any(User.class)))
               .thenAnswer(invocation -> {
                   val user = invocation.getArgument(0, User.class);
                   val account = new Account();
                   account.setAccountNumber(UUID.randomUUID().toString().replace("-", "").substring(0, 10));
                   account.setBalance(0.0);
                   account.setUser(user);
                   return account;
               });

        val userDetails = createAndLoginUser();
        val token = userDetails.get("token");

        Mockito.when(accountService.isPinCreated(Mockito.anyString()))
               .thenThrow(new RedisConnectionFailureException("Redis down"));

        mockMvc.perform(get("/api/account/pin/check")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isServiceUnavailable())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message")
                .value(ApiMessages.REDIS_CONNECTION_FAILURE.getMessage()));
    }
}
