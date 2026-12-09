UPDATE public.cake_configurator_settings
SET settings = '{
  "basePriceByLayers": {"1": 90, "2": 175, "3": 260},
  "servingsByLayers": {"1": 12, "2": 24, "3": 36},
  "massSurcharge": {
    "butter": 0,
    "white": 5,
    "chocolate": 8,
    "red-velvet": 12,
    "carrot": 7,
    "pao-de-lo": 5
  },
  "fillingPerLayer": {
    "brigadeiro": 18,
    "ninho-morango": 26,
    "doce-de-leite": 20,
    "frutas-vermelhas": 25,
    "beijinho": 18,
    "chocolate": 20,
    "ninho": 22,
    "nutella": 28,
    "ninho-nutella": 30,
    "mousse-maracuja": 18
  },
  "coveragePerLayer": {
    "chantilly": 12,
    "ganache": 22,
    "american-paste": 30,
    "naked": 10,
    "brigadeiro": 20,
    "chocolate": 18,
    "churros": 20
  },
  "finishOnce": {
    "strawberries": 22,
    "edible-flowers": 25,
    "macarons": 32,
    "gold-drip": 24,
    "sprinkles": 12
  },
  "topperOnce": {
    "candles": 8,
    "happy-birthday": 15,
    "number": 12
  }
}'::jsonb,
updated_at = now()
WHERE id = 1;
