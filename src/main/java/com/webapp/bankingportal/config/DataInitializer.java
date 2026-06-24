package com.webapp.bankingportal.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.webapp.bankingportal.entity.Account;
import com.webapp.bankingportal.entity.User;
import com.webapp.bankingportal.repository.AccountRepository;
import com.webapp.bankingportal.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Component
@ConditionalOnProperty(name = "admin.default.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.findByEmail("admin@manitbank.com").isPresent()) {
            return;
        }

        var user = new User();
        user.setName("System Admin");
        user.setPassword(passwordEncoder.encode("Admin@123"));
        user.setRole("ADMIN");
        user.setEmail("admin@manitbank.com");
        user.setCountryCode("IN");
        user.setPhoneNumber("+919999999999");
        user.setAddress("Admin Office");

        user = userRepository.save(user);

        var account = new Account();
        account.setUser(user);
        account.setAccountNumber("ADMIN01");
        account.setAccountType("Savings");
        account.setBranch("NIT");
        account.setIfscCode("NIT001");
        account.setBalance(0.0);
        account.setAccountStatus("ACTIVE");

        accountRepository.save(account);

        log.info("Default admin user created (admin@manitbank.com / Admin@123)");
    }
}
