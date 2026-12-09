-- Atualiza somente os novos itens comerciais do configurador de bolos.
-- Preserva todos os demais campos e valores já cadastrados na linha id=1.
UPDATE public.cake_configurator_settings
SET settings = jsonb_set(
  jsonb_set(
    settings,
    '{coveragePerLayer}',
    COALESCE(settings->'coveragePerLayer', '{}'::jsonb) || '{"chantininho": 16}'::jsonb,
    true
  ),
  '{finishOnce}',
  (COALESCE(settings->'finishOnce', '{}'::jsonb) - 'macarons')
    || '{"raspas-chocolate": 18, "suspiros-artesanais": 16}'::jsonb,
  true
),
updated_at = now()
WHERE id = 1;
