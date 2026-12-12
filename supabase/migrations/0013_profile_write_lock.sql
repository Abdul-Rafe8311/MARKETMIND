-- Signed-in people can read their own profile but can't write any column of it. Run once, after 0012_more_indexes.sql.
-- That is already how it works (0001 grants select only), so nothing changes today. This makes it explicit, and removes
-- any grant added by hand in the Supabase dashboard, such as one that lets people edit their own plan or credits.
-- Every profile change goes through the server with the service role: the webhook, the admin panel and the account forms.
--
-- Reading is left alone on purpose. The paywall rules run as the signed-in person and read the whole profile row,
-- so limiting which columns can be read would lock paying customers out of what they paid for.

revoke insert, update, delete, truncate, references, trigger on public.profiles from anon, authenticated;

-- A table-level revoke leaves column-level grants alone, so take those away column by column.
do $$
declare
  v_column text;
begin
  for v_column in
    select column_name from information_schema.columns where table_schema = 'public' and table_name = 'profiles'
  loop
    execute format('revoke insert (%1$I), update (%1$I) on public.profiles from anon, authenticated', v_column);
  end loop;
end;
$$;
