-- Run in Supabase SQL Editor so Settings persist in the database (optional; server falls back to backend/data/app-settings.json).
CREATE TABLE IF NOT EXISTS public.app_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  language text NOT NULL DEFAULT 'Cebuano',
  timezone text NOT NULL DEFAULT 'GMT+8 (Philippines)',
  store_name text NOT NULL DEFAULT 'Sari-Sari Store',
  store_address text NOT NULL DEFAULT '123 Barangay St, Example City',
  low_stock_alert boolean NOT NULL DEFAULT true,
  new_order_alert boolean NOT NULL DEFAULT true,
  new_user_alert boolean NOT NULL DEFAULT false,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow read app_settings"
  ON public.app_settings FOR SELECT USING (true);

CREATE POLICY "allow insert app_settings"
  ON public.app_settings FOR INSERT WITH CHECK (true);

CREATE POLICY "allow update app_settings"
  ON public.app_settings FOR UPDATE USING (true) WITH CHECK (true);

INSERT INTO public.app_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;
