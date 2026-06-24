import client from './client';

export const login = (identifier, password) =>
  client.post('/users/login', { identifier, password });

export const register = (data) =>
  client.post('/users/register', data);

export const generateOtp = (identifier) =>
  client.post('/users/generate-otp', { identifier });

export const verifyOtp = (identifier, otp) =>
  client.post('/users/verify-otp', { identifier, otp });

export const passwordResetSendOtp = (identifier) =>
  client.post('/auth/password-reset/send-otp', { identifier });

export const passwordResetVerifyOtp = (identifier, otp) =>
  client.post('/auth/password-reset/verify-otp', { identifier, otp });

export const passwordReset = (identifier, resetToken, newPassword) =>
  client.post('/auth/password-reset', { identifier, resetToken, newPassword });

export const changePassword = (currentPassword, newPassword) =>
  client.put('/users/change-password', { currentPassword, newPassword });

export const logout = () =>
  client.post('/users/logout');
