package com.webapp.bankingportal.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record FundTransferRequest(String targetAccountNumber, double amount, String pin) {
}
