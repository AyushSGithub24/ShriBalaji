CREATE TABLE IF NOT EXISTS princorr_inventory (
  id integer PRIMARY KEY CHECK (id = 1),
  version integer NOT NULL,
  body jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS princorr_orders (
  id uuid PRIMARY KEY,
  body jsonb NOT NULL,
  tracking_code text GENERATED ALWAYS AS (left(id::text, 8)) STORED,
  provider_order text GENERATED ALWAYS AS (body #>> '{payment,orderId}') STORED,
  provider_payment text GENERATED ALWAYS AS (body #>> '{payment,paymentId}') STORED,
  created_at text GENERATED ALWAYS AS (body ->> 'created') STORED,
  paid_at text GENERATED ALWAYS AS (body #>> '{payment,paidAt}') STORED
);
CREATE UNIQUE INDEX IF NOT EXISTS princorr_orders_provider_order ON princorr_orders (provider_order);
CREATE UNIQUE INDEX IF NOT EXISTS princorr_orders_provider_payment ON princorr_orders (provider_payment);
CREATE INDEX IF NOT EXISTS princorr_orders_tracking ON princorr_orders (tracking_code);
CREATE INDEX IF NOT EXISTS princorr_orders_created ON princorr_orders (created_at);
CREATE INDEX IF NOT EXISTS princorr_orders_paid ON princorr_orders (paid_at);
CREATE INDEX IF NOT EXISTS princorr_orders_customer ON princorr_orders ((body ->> 'customerAccountId'), created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS princorr_traffic (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  observed_on date NOT NULL DEFAULT current_date,
  legacy_key text UNIQUE,
  body jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS princorr_traffic_date ON princorr_traffic (observed_on, id);

DO $$ BEGIN
  CREATE TYPE role AS ENUM ('CUSTOMER', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  phone_number text NOT NULL,
  role role NOT NULL DEFAULT 'CUSTOMER',
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_subject text;
CREATE UNIQUE INDEX IF NOT EXISTS princorr_users_google_subject ON users (google_subject);
