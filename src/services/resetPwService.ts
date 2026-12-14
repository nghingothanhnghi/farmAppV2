// src/services/resetPwService.ts
import apiClient from '../api/client';

// export const requestResetCode = (email: string) =>
//     apiClient.post('/password/forgot', { email });

// export const verifyResetCode = (email: string, code: string) =>
//     apiClient.post('/password/verify-code', { email, code });

// export const resetPassword = (email: string, new_password: string) =>
//     apiClient.post('/password/reset', { email, new_password });

export const requestResetCode = (email: string) =>
    apiClient.post('/password/forgot', { email });

// Response now includes { msg, reset_token, expires_in }
export const verifyResetCode = (email: string, code: string) =>
    apiClient.post('/password/verify-code', { email, code });

// Takes the reset_token from verifyResetCode instead of the email
export const resetPassword = (resetToken: string, new_password: string) =>
    apiClient.post('/password/reset', { reset_token: resetToken, new_password });
