package com.webapp.bankingportal.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PinUpdateRequest(String oldPin, String newPin, String password) {
}
