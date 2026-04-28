-- Create a function to credit seller balance that bypasses RLS
-- This is needed because the buyer is the one confirming receipt

CREATE OR REPLACE FUNCTION credit_seller_balance(
  p_seller_id UUID,
  p_amount NUMERIC
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles
  SET balance = COALESCE(balance, 0) + p_amount,
      updated_at = NOW()
  WHERE id = p_seller_id;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION credit_seller_balance TO authenticated;

-- Also create a function to update seller stats
CREATE OR REPLACE FUNCTION update_seller_stats(
  p_seller_id UUID,
  p_reputation_score NUMERIC,
  p_total_sales INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles
  SET reputation_score = p_reputation_score,
      total_sales = p_total_sales,
      updated_at = NOW()
  WHERE id = p_seller_id;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION update_seller_stats TO authenticated;
