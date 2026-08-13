-- ============================================================
-- Migration: Admin Role + Quiz Teste Módulo 1
-- Created: 2026-08-13
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- 1. Dar role super_admin ao usuário vctrzmk@gmail.com
-- ────────────────────────────────────────────────────────────
DO $$
DECLARE
  v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'vctrzmk@gmail.com' LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE NOTICE 'Usuário vctrzmk@gmail.com não encontrado. Execute após o primeiro login.';
  ELSE
    INSERT INTO public.platform_user_roles (user_id, role)
    VALUES (v_user_id, 'super_admin')
    ON CONFLICT (user_id, role) DO NOTHING;

    RAISE NOTICE 'Role super_admin atribuída ao usuário %', v_user_id;
  END IF;
END;
$$;

-- ────────────────────────────────────────────────────────────
-- 2. Inserir questões de teste para o Módulo 1
--    (o módulo com menor order_index, ou seja, o primeiro)
-- ────────────────────────────────────────────────────────────
DO $$
DECLARE
  v_module_id uuid;
  v_user_id   uuid;
BEGIN
  SELECT id INTO v_module_id FROM public.modules ORDER BY order_index ASC LIMIT 1;

  IF v_module_id IS NULL THEN
    RAISE NOTICE 'Nenhum módulo encontrado.';
    RETURN;
  END IF;

  SELECT id INTO v_user_id FROM auth.users WHERE email = 'vctrzmk@gmail.com' LIMIT 1;

  INSERT INTO public.questions (module_id, prompt, options, correct_index, explanation, category, difficulty, active, created_by)
  VALUES (
    v_module_id,
    'Ao se deparar com um adulto em parada cardiorrespiratória (PCR) presenciada, qual deve ser a frequência das compressões torácicas?',
    '["60 a 80 compressões por minuto.", "80 a 100 compressões por minuto.", "100 a 120 compressões por minuto.", "Pelo menos 140 compressões por minuto."]'::jsonb,
    2,
    'As diretrizes oficiais da AHA recomendam compressões torácicas frequentes, entre 100 a 120 por minuto, para otimizar o fluxo de sangue vital.',
    'Compressões', 'medio', true, v_user_id
  ) ON CONFLICT DO NOTHING;

  INSERT INTO public.questions (module_id, prompt, options, correct_index, explanation, category, difficulty, active, created_by)
  VALUES (
    v_module_id,
    'Qual é a profundidade ideal recomendada para as compressões torácicas em um adulto em parada cardiorrespiratória?',
    '["Cerca de 2 a 3 centímetros.", "Pelo menos 5 centímetros, evitando exceder 6 centímetros.", "Exatamente 4 centímetros.", "Qualquer profundidade contanto que seja rápida."]'::jsonb,
    1,
    'Compressões profundas o suficiente (pelo menos 5 cm) são essenciais para bombear sangue do coração para o resto do corpo.',
    'Compressões', 'medio', true, v_user_id
  ) ON CONFLICT DO NOTHING;

  INSERT INTO public.questions (module_id, prompt, options, correct_index, explanation, category, difficulty, active, created_by)
  VALUES (
    v_module_id,
    'O que deve ser feito imediatamente após a chegada do DEA (Desfibrilador Externo Automático) no local da ocorrência?',
    '["Completar 5 ciclos inteiros de RCP antes de abri-lo.", "Ligar o aparelho imediatamente e seguir suas instruções de voz.", "Aplicar os eletrodos sem ligar o aparelho.", "Aguardar a chegada da ambulância antes de usá-lo."]'::jsonb,
    1,
    'O DEA deve ser ligado assim que chega. O aparelho guia o socorrista por voz e analisa o ritmo cardíaco rapidamente.',
    'DEA', 'basico', true, v_user_id
  ) ON CONFLICT DO NOTHING;

  INSERT INTO public.questions (module_id, prompt, options, correct_index, explanation, category, difficulty, active, created_by)
  VALUES (
    v_module_id,
    'Durante a RCP em adultos por um único socorrista, qual é a proporção recomendada entre compressões e ventilações?',
    '["15 compressões para 2 ventilações.", "30 compressões para 5 ventilações.", "30 compressões para 2 ventilações.", "5 compressões para 1 ventilação."]'::jsonb,
    2,
    'A proporção padrão recomendada para RCP em adultos por socorrista único ou em dupla é de 30 compressões para 2 ventilações.',
    'Sequência RCP', 'basico', true, v_user_id
  ) ON CONFLICT DO NOTHING;

  INSERT INTO public.questions (module_id, prompt, options, correct_index, explanation, category, difficulty, active, created_by)
  VALUES (
    v_module_id,
    'Qual das seguintes ações representa um erro comum na RCP que reduz as chances de sobrevivência da vítima?',
    '["Permitir o retorno total do tórax após cada compressão.", "Interromper as compressões torácicas por mais de 10 segundos.", "Colocar a vítima sobre uma superfície rígida.", "Comprimir a uma frequência de 110 por minuto."]'::jsonb,
    1,
    'Interrupções nas compressões reduzem a perfusão coronária e cerebral. Mantenha as interrupções abaixo de 10 segundos.',
    'Erros Comuns', 'dificil', true, v_user_id
  ) ON CONFLICT DO NOTHING;

  RAISE NOTICE 'Questões inseridas com sucesso no módulo %', v_module_id;
END;
$$;
