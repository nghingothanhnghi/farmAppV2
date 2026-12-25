
// src/validation/bankAccountSchema.ts
import * as Yup from 'yup';

export const bankAccountSchema = Yup.object({
  bank_bin: Yup.string()
    .trim()
    .required('Bank BIN is required.')
    .matches(/^\d{6}$/, 'Bank BIN must be exactly 6 digits.'),

  account_no: Yup.string()
    .trim()
    .required('Account number is required.')
    .matches(
      /^[A-Za-z0-9]{4,32}$/,
      'Account number must be 4 to 32 letters or digits.'
    ),

  account_name: Yup.string()
    .trim()
    .required('Account holder name is required.')
    .min(2, 'Account holder name must be at least 2 characters.')
    .max(100, 'Account holder name must be at most 100 characters.'),

  bank_code: Yup.string()
    .trim()
    .max(20, 'Bank code can be at most 20 characters.'),
});

export const bankAccountRenameSchema = Yup.object({
  account_name: Yup.string()
    .trim()
    .required('Account holder name is required.')
    .min(2, 'Account holder name must be at least 2 characters.')
    .max(100, 'Account holder name must be at most 100 characters.'),

  bank_code: Yup.string()
    .trim()
    .max(20, 'Bank code can be at most 20 characters.'),
});
