-- Migration: 20260818190000_seed_module_questions.sql
-- Description: Inserção de questões oficiais com UUIDs válidos para os módulos da plataforma S.O.S Saber

DO $$
DECLARE
  v_mod RECORD;
BEGIN
  FOR v_mod IN SELECT id, slug FROM public.modules LOOP
    -- Garantir que cada módulo publicado possua questões ativas com UUIDs válidos
    IF NOT EXISTS (SELECT 1 FROM public.questions WHERE module_id = v_mod.id) THEN

      -- Questão 1: Frequência de compressões
      INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
      VALUES (
        gen_random_uuid(), v_mod.id,
        'Ao se deparar com um adulto em parada cardiorrespiratória (PCR) presenciada, qual deve ser a frequência das compressões torácicas?',
        jsonb_build_array('60 a 80 compressões por minuto.', '80 a 100 compressões por minuto.', '100 a 120 compressões por minuto.', 'Pelo menos 140 compressões por minuto.'),
        2,
        'As diretrizes oficiais da AHA recomendam compressões torácicas frequentes, entre 100 a 120 por minuto, para otimizar o fluxo de sangue vital.',
        'Compressões', 'medio', true
      );

      -- Questão 2: Profundidade das compressões
      INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
      VALUES (
        gen_random_uuid(), v_mod.id,
        'Qual é a profundidade ideal recomendada para as compressões torácicas em um adulto em parada cardiorrespiratória?',
        jsonb_build_array('Cerca de 2 a 3 centímetros.', 'Pelo menos 5 centímetros, evitando exceder 6 centímetros.', 'Exatamente 4 centímetros.', 'Qualquer profundidade contanto que seja rápida.'),
        1,
        'Compressões profundas o suficiente (pelo menos 5 cm) são essenciais para bombear sangue do coração para o resto do corpo.',
        'Compressões', 'medio', true
      );

      -- Questão 3: Uso do DEA
      INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
      VALUES (
        gen_random_uuid(), v_mod.id,
        'O que deve ser feito imediatamente após a chegada do DEA (Desfibrilador Externo Automático) no local da ocorrência?',
        jsonb_build_array('Completar 5 ciclos inteiros de RCP antes de abri-lo.', 'Ligar o aparelho imediatamente e seguir suas instruções de voz.', 'Aplicar os eletrodos sem ligar o aparelho.', 'Aguardar a chegada da ambulância antes de usá-lo.'),
        1,
        'O DEA deve ser ligado assim que chega. O aparelho guia o socorrista por voz e analisa o ritmo cardíaco rapidamente.',
        'DEA', 'basico', true
      );

      -- Questão 4: Proporção compressão/ventilação
      INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
      VALUES (
        gen_random_uuid(), v_mod.id,
        'Durante a RCP em adultos por um único socorrista, qual é a proporção recomendada entre compressões e ventilações?',
        jsonb_build_array('15 compressões para 2 ventilações.', '30 compressões para 2 ventilações.', '50 compressões para 5 ventilações.', 'Compressões contínuas sem ventilações em todos os casos.'),
        1,
        'A proporção padrão recomendada para RCP em adultos por socorrista único ou em dupla é de 30 compressões para 2 ventilações.',
        'Sequência RCP', 'basico', true
      );

      -- Questão 5: Interrupções nas compressões
      INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
      VALUES (
        gen_random_uuid(), v_mod.id,
        'Qual das seguintes ações representa um erro comum na RCP que reduz as chances de sobrevivência da vítima?',
        jsonb_build_array('Permitir o retorno total do tórax após cada compressão.', 'Interromper as compressões torácicas por mais de 10 segundos.', 'Colocar a vítima sobre uma superfície rígida.', 'Comprimir a uma frequência de 110 por minuto.'),
        1,
        'Interrupções nas compressões reduzem a perfusão coronária e cerebral. Mantenha as interrupções abaixo de 10 segundos.',
        'Erros Comuns', 'dificil', true
      );

    END IF;
  END LOOP;
END $$;
