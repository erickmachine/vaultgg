-- Create moderator_requests table for support tickets
CREATE TABLE IF NOT EXISTS moderator_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved', 'closed')),
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_moderator_requests_status ON moderator_requests(status);
CREATE INDEX IF NOT EXISTS idx_moderator_requests_created ON moderator_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moderator_requests_requester ON moderator_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_moderator_requests_conversation ON moderator_requests(conversation_id);

-- Enable RLS
ALTER TABLE moderator_requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can create moderator requests" ON moderator_requests;
DROP POLICY IF EXISTS "Users can view their own requests" ON moderator_requests;
DROP POLICY IF EXISTS "Admins can view all requests" ON moderator_requests;
DROP POLICY IF EXISTS "Admins can update requests" ON moderator_requests;

-- Create policies
CREATE POLICY "Users can create moderator requests" ON moderator_requests
  FOR INSERT WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Users can view their own requests" ON moderator_requests
  FOR SELECT USING (auth.uid() = requester_id);

CREATE POLICY "Admins can view all requests" ON moderator_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND (role IN ('admin', 'moderator') OR is_admin = true)
    )
  );

CREATE POLICY "Admins can update requests" ON moderator_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND (role IN ('admin', 'moderator') OR is_admin = true)
    )
  );

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_moderator_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_moderator_requests_updated_at ON moderator_requests;
CREATE TRIGGER trigger_update_moderator_requests_updated_at
  BEFORE UPDATE ON moderator_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_moderator_requests_updated_at();
