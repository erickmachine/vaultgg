-- Add document verification and profile image fields to profiles table

-- Add new columns to profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS banner_url TEXT,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS document_front_url TEXT,
ADD COLUMN IF NOT EXISTS document_back_url TEXT,
ADD COLUMN IF NOT EXISTS document_status TEXT DEFAULT 'none' CHECK (document_status IN ('none', 'pending', 'approved', 'rejected')),
ADD COLUMN IF NOT EXISTS document_submitted_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS document_reviewed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS document_reviewed_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS document_rejection_reason TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS cpf TEXT;

-- Create index for document review queries
CREATE INDEX IF NOT EXISTS idx_profiles_document_status ON profiles(document_status);

-- Create a view for public profile info (no sensitive data)
CREATE OR REPLACE VIEW public_profiles AS
SELECT 
  id,
  display_name,
  avatar_url,
  banner_url,
  bio,
  is_verified,
  reputation_score,
  created_at,
  CASE WHEN document_status = 'approved' THEN true ELSE false END as documents_verified
FROM profiles;
