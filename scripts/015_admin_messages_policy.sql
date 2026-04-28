-- Allow admins/moderators to insert messages in any conversation (for support/chamados)
CREATE POLICY messages_admin_insert ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'admin' OR profiles.role = 'moderator' OR profiles.is_admin = true)
    )
  );

-- Allow admins/moderators to select messages from any conversation
CREATE POLICY messages_admin_select ON messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'admin' OR profiles.role = 'moderator' OR profiles.is_admin = true)
    )
  );
