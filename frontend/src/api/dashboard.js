import client from './client';

export const getUserProfile = () =>
  client.get('/dashboard/user');

export const getAccountInfo = () =>
  client.get('/dashboard/account');

export const updateProfile = (data) =>
  client.post('/users/update', data);
