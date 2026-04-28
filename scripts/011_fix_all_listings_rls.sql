-- Comprehensive fix for all listings RLS policies

-- First, drop ALL existing policies on listings to start fresh
DROP POLICY IF EXISTS "listings_select_all" ON listings;
DROP POLICY IF EXISTS "listings_select_active" ON listings;
DROP POLICY IF EXISTS "listings_admin_select" ON listings;
DROP POLICY IF EXISTS "listings_insert_own" ON listings;
DROP POLICY IF EXISTS "listings_update_own" ON listings;
DROP POLICY IF EXISTS "listings_delete_own" ON listings;
DROP POLICY IF EXISTS "listings_admin_update" ON listings;
DROP POLICY IF EXISTS "listings_admin_delete" ON listings;

-- SELECT: Allow public to see active listings, sellers to see their own, admins to see all
CREATE POLICY "listings_select_policy" ON listings
FOR SELECT USING (
  -- Public can see active listings
  status = 'active'
  -- Sellers can see all their own listings
  OR seller_id = auth.uid()
  -- Admins can see all listings
  OR EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND (profiles.role = 'admin' OR profiles.role = 'moderator' OR profiles.is_admin = true)
  )
);

-- INSERT: Only authenticated users can create listings
CREATE POLICY "listings_insert_policy" ON listings
FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL 
  AND seller_id = auth.uid()
);

-- UPDATE: Sellers can update their own, admins can update any
CREATE POLICY "listings_update_policy" ON listings
FOR UPDATE USING (
  seller_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND (profiles.role = 'admin' OR profiles.role = 'moderator' OR profiles.is_admin = true)
  )
) WITH CHECK (
  seller_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND (profiles.role = 'admin' OR profiles.role = 'moderator' OR profiles.is_admin = true)
  )
);

-- DELETE: Sellers can delete their own, admins can delete any
CREATE POLICY "listings_delete_policy" ON listings
FOR DELETE USING (
  seller_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND (profiles.role = 'admin' OR profiles.role = 'moderator' OR profiles.is_admin = true)
  )
);
