-- Offline placeholder Auth tables, never a real Auth backup.
CREATE SCHEMA auth;
REVOKE ALL ON SCHEMA auth FROM PUBLIC;
GRANT USAGE ON SCHEMA auth TO anon,authenticated;
CREATE TABLE auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
CREATE TABLE auth.mfa_factors(user_id uuid not null references auth.users(id),status text not null);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$ SELECT coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb) $$;
