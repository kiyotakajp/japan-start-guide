-- Optional association only. Existing goals, balances and transactions are unchanged.
ALTER TABLE budget_plans ADD COLUMN route_key varchar(20)
    CHECK (route_key IN ('personal:study', 'personal:work', 'personal:move', 'personal:travel'));
ALTER TABLE budget_plans ADD CONSTRAINT budget_route_currency_check
    CHECK (route_key IS NULL OR currency = 'JPY');
CREATE UNIQUE INDEX budget_plans_user_route_idx ON budget_plans(user_id, route_key)
    WHERE route_key IS NOT NULL;
