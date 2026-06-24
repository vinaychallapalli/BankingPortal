import client from './client';

export const checkPin = () =>
  client.get('/account/pin/check');

export const createPin = (pin, password) =>
  client.post('/account/pin/create', { pin, password });

export const updatePin = (oldPin, newPin, password) =>
  client.post('/account/pin/update', { oldPin, newPin, password });

export const deposit = (pin, amount) =>
  client.post('/account/deposit', { pin, amount });

export const withdraw = (pin, amount) =>
  client.post('/account/withdraw', { pin, amount });

export const fundTransfer = (targetAccountNumber, amount, pin) =>
  client.post('/account/fund-transfer', { targetAccountNumber, amount, pin });

export const getTransactions = () =>
  client.get('/account/transactions');

export const sendStatement = () =>
  client.get('/account/send-statement');
