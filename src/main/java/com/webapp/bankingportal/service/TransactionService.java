package com.webapp.bankingportal.service;

import java.util.List;
import java.util.Map;

import com.webapp.bankingportal.dto.TransactionDTO;

public interface TransactionService {

	List<TransactionDTO> getAllTransactionsByAccountNumber(String accountNumber);

	Map<String, Object> getPaginatedTransactionsByAccountNumber(String accountNumber, int page, int size);

	void sendBankStatementByEmail(String accountNumber);

}
