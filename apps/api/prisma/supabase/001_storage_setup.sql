-- Run in Supabase SQL Editor only when Supabase Storage is enabled.
-- The bucket is private; the NestJS API accesses it with the server-side service role key.

ALTER TYPE "StorageDriver" ADD VALUE IF NOT EXISTS 'SUPABASE';

INSERT INTO storage.buckets (id, name, public)
VALUES ('security-erp-documents', 'security-erp-documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;
