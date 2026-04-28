-- Promote user erickmod to admin (search by username)
UPDATE profiles 
SET role = 'admin' 
WHERE LOWER(username) = LOWER('erickmod');

-- Verify the update
SELECT id, username, display_name, role FROM profiles WHERE role = 'admin';
