-- Add admin role to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false;

-- Create index for admin lookup
CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON public.profiles(is_admin) WHERE is_admin = true;

-- Create a function to check if user is admin (used in RLS policies)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM profiles WHERE id = auth.uid()),
    false
  );
$$;

-- Allow admins to view all profiles
DROP POLICY IF EXISTS "profiles_admin_select" ON public.profiles;
CREATE POLICY "profiles_admin_select" ON public.profiles
FOR SELECT USING (public.is_admin() OR auth.uid() = id);

-- Allow admins to update any profile
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
CREATE POLICY "profiles_admin_update" ON public.profiles
FOR UPDATE USING (public.is_admin() OR auth.uid() = id);

-- Allow admins to view all listings
DROP POLICY IF EXISTS "listings_admin_select" ON public.listings;
CREATE POLICY "listings_admin_select" ON public.listings
FOR SELECT USING (public.is_admin() OR status = 'active' OR seller_id = auth.uid());

-- Allow admins to update any listing
DROP POLICY IF EXISTS "listings_admin_update" ON public.listings;
CREATE POLICY "listings_admin_update" ON public.listings
FOR UPDATE USING (public.is_admin() OR seller_id = auth.uid());

-- Allow admins to view all transactions
DROP POLICY IF EXISTS "transactions_admin_select" ON public.transactions;
CREATE POLICY "transactions_admin_select" ON public.transactions
FOR SELECT USING (
  public.is_admin() OR 
  buyer_id = auth.uid() OR 
  seller_id = auth.uid()
);

-- Allow admins to update any transaction
DROP POLICY IF EXISTS "transactions_admin_update" ON public.transactions;
CREATE POLICY "transactions_admin_update" ON public.transactions
FOR UPDATE USING (
  public.is_admin() OR 
  buyer_id = auth.uid() OR 
  seller_id = auth.uid()
);

-- Allow admins to view all disputes
DROP POLICY IF EXISTS "disputes_admin_select" ON public.disputes;
CREATE POLICY "disputes_admin_select" ON public.disputes
FOR SELECT USING (public.is_admin());

-- Allow admins to update disputes
DROP POLICY IF EXISTS "disputes_admin_update" ON public.disputes;
CREATE POLICY "disputes_admin_update" ON public.disputes
FOR UPDATE USING (public.is_admin());
