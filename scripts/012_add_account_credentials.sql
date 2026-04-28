-- Add account_credentials column to transactions table
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS account_credentials jsonb;

-- Add comment
COMMENT ON COLUMN transactions.account_credentials IS 'Stores the account credentials sent by the seller to the buyer';
