import client from './client';

export const getAdminUsers = () =>
  client.get('/admin/users');

export const getAdminAccounts = () =>
  client.get('/admin/accounts');

export const lookupUser = (accountNumber) =>
  client.get(`/admin/users/${accountNumber}`);

export const updateAccountStatus = (accountNumber, status) =>
  client.put(`/admin/accounts/${accountNumber}/status`, { status });
