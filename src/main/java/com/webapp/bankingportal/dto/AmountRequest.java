package com.webapp.bankingportal.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AmountRequest(String pin, double amount) {
}
