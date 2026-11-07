-- =====================================================================
-- MIGRATION: 20261107_create_avatars_bucket.sql
-- Description: Create public storage bucket for user profile avatars
-- =====================================================================

-- 1. Create 'avatars' storage bucket if it does not exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880, -- 5 MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- 2. Storage Policies for Avatars
DO $$
BEGIN
  -- Public Read Policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'objects' AND schemaname = 'storage' AND policyname = 'Public Access for Avatars'
  ) THEN
    CREATE POLICY "Public Access for Avatars"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'avatars');
  END IF;

  -- Authenticated Upload Policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'objects' AND schemaname = 'storage' AND policyname = 'Authenticated Users Can Upload Avatars'
  ) THEN
    CREATE POLICY "Authenticated Users Can Upload Avatars"
      ON storage.objects FOR INSERT
      WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');
  END IF;

  -- User Update/Delete Policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'objects' AND schemaname = 'storage' AND policyname = 'Users Can Manage Own Avatars'
  ) THEN
    CREATE POLICY "Users Can Manage Own Avatars"
      ON storage.objects FOR UPDATE
      USING (bucket_id = 'avatars' AND auth.role() = 'authenticated');
  END IF;
END $$;

