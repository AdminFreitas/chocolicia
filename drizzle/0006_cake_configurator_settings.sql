CREATE TABLE IF NOT EXISTS public.cake_configurator_settings (
  id integer PRIMARY KEY DEFAULT 1,
  settings jsonb NOT NULL,
  updated_by integer NULL REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cake_configurator_settings_singleton_id_check CHECK (id = 1),
  CONSTRAINT cake_configurator_settings_json_object_check CHECK (jsonb_typeof(settings) = 'object')
);

INSERT INTO public.cake_configurator_settings (id, settings)
VALUES (
  1,
  '{
    "basePriceByLayers": {"1": 159, "2": 269, "3": 379},
    "servingsByLayers": {"1": 12, "2": 24, "3": 36},
    "massSurcharge": {"white": 0, "chocolate": 15},
    "fillingPerLayer": {
      "brigadeiro": 22,
      "beijinho": 18,
      "doce-de-leite": 18,
      "chocolate": 24
    },
    "coveragePerLayer": {"brigadeiro": 18, "chantilly": 15, "chocolate": 24},
    "finishOnce": {"sprinkles": 8, "seasonal-fruit": 25, "simple-topper": 30}
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;
