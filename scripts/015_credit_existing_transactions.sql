-- Credit balance for existing completed transactions that were not credited before
-- This is a one-time fix for transactions completed before the balance system was implemented

-- First, let's see which completed transactions exist and their sellers
-- Then credit the sellers based on the transaction price (minus 5% fee)

DO $$
DECLARE
    tx RECORD;
    seller_amount DECIMAL;
BEGIN
    -- Loop through all completed transactions
    FOR tx IN 
        SELECT t.id, t.seller_id, t.amount, p.display_name
        FROM transactions t
        JOIN profiles p ON p.id = t.seller_id
        WHERE t.status = 'completed'
    LOOP
        -- Calculate seller amount (amount minus 5% platform fee)
        seller_amount := tx.amount * 0.95;
        
        -- Credit the seller's balance
        UPDATE profiles 
        SET balance = COALESCE(balance, 0) + seller_amount,
            total_sales = COALESCE(total_sales, 0) + 1
        WHERE id = tx.seller_id;
        
        RAISE NOTICE 'Credited % to seller % (%) for transaction %', 
            seller_amount, tx.display_name, tx.seller_id, tx.id;
    END LOOP;
END $$;

-- Verify the balances after crediting
SELECT id, display_name, balance, total_sales 
FROM profiles 
WHERE balance > 0 OR total_sales > 0;
