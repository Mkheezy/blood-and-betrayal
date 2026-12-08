const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (Boolean(url) !== Boolean(key))
  throw Error(
    "Provide both public Supabase settings or leave both empty for the exhibition edition.",
  );
if (
  url &&
  !/^https:\/\//.test(url) &&
  !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url)
)
  throw Error("Use HTTPS for a remote Supabase project.");
if (
  Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) !==
  Boolean(process.env.SUBMISSION_HASH_KEY)
)
  throw Error("The editorial inbox needs both server-only settings.");
