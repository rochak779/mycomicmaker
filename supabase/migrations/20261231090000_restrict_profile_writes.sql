-- Profiles hold billing state (credits, subscription_status, stripe_customer_id),
-- so only the server may write them. Rows are created by the handle_new_user
-- trigger and updated by edge functions using the service role; the app only
-- ever reads its own row.
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

-- Grants as well as policies, so a future policy can't reopen this by accident.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.profiles FROM anon, authenticated;
