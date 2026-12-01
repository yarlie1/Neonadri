DO $migration$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.reserve_launch_reward_claim(bigint,text)'::regprocedure) INTO definition;
  IF position('reason := ''ended''' in definition) = 0 THEN
    IF position('  perform pg_advisory_xact_lock' in definition) = 0 THEN RAISE EXCEPTION 'Reservation function changed'; END IF;
    definition := replace(definition, '  perform pg_advisory_xact_lock', $guard$
  if now() >= timestamptz '2026-12-01 08:00:00+00' then
    accepted := false;
    reason := 'ended';
    claim_id := null;
    active_claim_count := public.launch_reward_active_claim_count();
    return next;
    return;
  end if;

  perform pg_advisory_xact_lock$guard$);
    EXECUTE definition;
  END IF;
END;
$migration$;