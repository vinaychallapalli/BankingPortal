package com.webapp.bankingportal;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import com.webapp.bankingportal.service.CacheService;
import com.webapp.bankingportal.service.EmailService;
import com.webapp.bankingportal.service.EmailServiceImpl;
import com.webapp.bankingportal.type.CacheKeyType;

@Configuration
public class TestConfig {

    @Bean
    @Primary
    public EmailService emailService() {
        return new EmailServiceImpl(new GreenMailJavaMailSender());
    }

    @Bean
    @Primary
    public CacheService cacheService() {
        return new CacheService() {
            private final java.util.concurrent.ConcurrentHashMap<String, Object> store = new java.util.concurrent.ConcurrentHashMap<>();

            @Override public boolean exists(CacheKeyType cacheKeyType, String... keyArguments) { return store.containsKey(String.format(cacheKeyType.generateKey(), (Object[]) keyArguments)); }
            @Override public java.util.Optional<String> get(CacheKeyType cacheKeyType, String... keyArguments) { return java.util.Optional.ofNullable((String) store.get(String.format(cacheKeyType.generateKey(), (Object[]) keyArguments))); }
            @Override public <T> java.util.Optional<T> get(CacheKeyType cacheKeyType, Class<T> clazz, String... keyArguments) { return java.util.Optional.ofNullable(clazz.cast(store.get(String.format(cacheKeyType.generateKey(), (Object[]) keyArguments)))); }
            @Override public void put(CacheKeyType cacheKeyType, Object value, String... keyArguments) { store.put(String.format(cacheKeyType.generateKey(), (Object[]) keyArguments), value); }
            @Override public void put(CacheKeyType cacheKeyType, Object value, long ttlSeconds, String... keyArguments) { store.put(String.format(cacheKeyType.generateKey(), (Object[]) keyArguments), value); }
            @Override public void delete(CacheKeyType cacheKeyType, String... keyArguments) { store.remove(String.format(cacheKeyType.generateKey(), (Object[]) keyArguments)); }
            @Override public boolean putIfAbsent(CacheKeyType cacheKeyType, Object value, String... keyArguments) { return store.putIfAbsent(String.format(cacheKeyType.generateKey(), (Object[]) keyArguments), value) == null; }
            @Override public boolean putIfAbsent(CacheKeyType cacheKeyType, Object value, long ttlSeconds, String... keyArguments) { return store.putIfAbsent(String.format(cacheKeyType.generateKey(), (Object[]) keyArguments), value) == null; }
        };
    }
}
