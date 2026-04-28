-- Fix listings RLS to allow sellers to see all their own listings (not just active ones)

-- Drop existing select policy that only shows active listings
DROP POLICY IF EXISTS "listings_select_active" ON listings;

-- Create new policy that allows:
-- 1. Everyone to see active listings (for marketplace)
-- 2. Sellers to see ALL their own listings (for dashboard)
CREATE POLICY "listings_select_all" ON listings
FOR SELECT USING (
  status = 'active' 
  OR seller_id = auth.uid()
);

-- Also ensure admin select policy exists
DROP POLICY IF EXISTS "listings_admin_select" ON listings;
CREATE POLICY "listings_admin_select" ON listings
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND (profiles.role = 'admin' OR profiles.role = 'moderator')
  )
);

-- Ensure sellers can update their own listings
DROP POLICY IF EXISTS "listings_update_own" ON listings;
CREATE POLICY "listings_update_own" ON listings
FOR UPDATE USING (seller_id = auth.uid())
WITH CHECK (seller_id = auth.uid());

-- Ensure sellers can delete their own listings
DROP POLICY IF EXISTS "listings_delete_own" ON listings;
CREATE POLICY "listings_delete_own" ON listings
FOR DELETE USING (seller_id = auth.uid());

-- Ensure admins can update any listing
DROP POLICY IF EXISTS "listings_admin_update" ON listings;
CREATE POLICY "listings_admin_update" ON listings
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND (profiles.role = 'admin' OR profiles.role = 'moderator')
  )
);
