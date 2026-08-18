-- Migration: 20260818190000_seed_module_questions.sql
-- Description: Inserção de questões contextualizadas e cenários práticos de emergência (APH) para os simulados da plataforma

DO $$
DECLARE
  v_mod RECORD;
BEGIN
  FOR v_mod IN SELECT id, slug FROM public.modules LOOP
    -- Limpar questões simples antigas e inserir banco de questões contextualizadas
    DELETE FROM public.questions WHERE module_id = v_mod.id;

    -- Questão 1: PCR em espaço público e uso imediato do DEA
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Você está em um centro comercial quando um homem de 58 anos subitamente desaba no chão. Ao chegar até a vítima, você confirma que ela não responde e não respira normalmente (apenas apresenta respiração agônica/gasping). Um transeunte traz o Desfibrilador Externo Automático (DEA). Qual deve ser a sua conduta IMEDIATA?',
      jsonb_build_array(
        'Ligar o DEA imediatamente, fixar as pás no tórax despido da vítima e seguir as instruções de voz do aparelho.',
        'Realizar 5 ciclos completos de 30 compressões para 2 ventilações antes de ligar o DEA.',
        'Aguardar a chegada da equipe de resgate especializada (SAMU) antes de abrir a tampa do DEA.',
        'Tentar aplicar uma ventilação boca a boca forte para testar a permeabilidade das vias aéreas antes do DEA.'
      ),
      0,
      'O DEA deve ser ligado assim que chega ao local da ocorrência. As diretrizes da AHA enfatizam que a desfibrilação precoce é o fator determinante de sobrevivência na PCR em ritmo chocável.',
      'Suporte Básico de Vida', 'medio', true
    );

    -- Questão 2: Qualidade e métricas das compressões torácicas
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Durante o atendimento a uma vítima de parada cardíaca no saguão de uma estação, você inicia as compressões torácicas. Para garantir uma perfusão coronária e cerebral eficaz segundo as diretrizes de APH, qual combinação de frequência, profundidade e dinâmica deve ser mantida?',
      jsonb_build_array(
        '100 a 120 compressões/minuto, profundidade de pelo menos 5 cm (máx. 6 cm), permitindo o retorno total do tórax e minimizando interrupções a menos de 10 segundos.',
        '80 a 100 compressões/minuto, profundidade de 3 cm, sem necessidade de esperar o tórax retornar para economizar tempo.',
        '140 compressões/minuto de forma contínua sem pausas, independentemente da profundidade atingida.',
        'Compressões rápidas intercaladas com pausas de 20 segundos a cada 10 compressões para checar o pulso carotídeo.'
      ),
      0,
      'Compressões de alta qualidade exigem frequência de 100 a 120/min, profundidade adequada (5 a 6 cm em adultos), retorno completo do tórax e interrupções mínimas (< 10 s).',
      'RCP de Alta Qualidade', 'medio', true
    );

    -- Questão 3: OVACE em adulto consciente (Manobra de Heimlich)
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Em um restaurante, um cliente de 45 anos levanta-se abruptamente levando as duas mãos ao pescoço (sinal universal de engasgo). Ele não consegue tossir, falar ou emitir qualquer som e sua face começa a ficar cianótica. Como socorrista, qual a conduta indicada?',
      jsonb_build_array(
        'Posicionar-se atrás da vítima, envolver sua cintura com os braços e realizar compressões abdominais para dentro e para cima (Manobra de Heimlich) até a desobstrução ou perda de consciência.',
        'Dar tapadas fortes nas costas com a vítima sentada e oferecer um copo de água gelada para ajudar a engolir o objeto.',
        'Inserir os dedos em formato de gancho na garganta da vítima para tentar puxar o corpo estranho às cegas.',
        'Deitar a vítima de costas no chão e iniciar compressões torácicas imediatamente com ela ainda consciente.'
      ),
      0,
      'Em caso de obstrução grave de vias aéreas (impossibilidade de tossir ou falar), a Manobra de Heimlich (compressões subdiafragmáticas) é a intervenção de escolha para adultos conscientes.',
      'Desobstrução de Vias Aéreas', 'basico', true
    );

    -- Questão 4: OVACE com evolução para inconsciência
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Durante a realização da Manobra de Heimlich em uma vítima de engasgo grave, ela perde os sentidos e desaba em seus braços. Qual é o protocolo correto a ser seguido a partir deste momento?',
      jsonb_build_array(
        'Deitar a vítima cuidadosamente em superfície dura, acionar o serviço de emergência (192/193) e iniciar imediatamente ciclos de 30 compressões torácicas, inspecionando a cavidade oral antes de ventilar.',
        'Continuar realizando compressões abdominais com a vítima deitada de lado no chão.',
        'Realizar varredura digital cega na garganta da vítima para retirar o objeto antes de qualquer outra medida.',
        'Aguardar 5 minutos para verificar se o objeto é expelido espontaneamente pela gravidade.'
      ),
      0,
      'Se a vítima de engasgo perder a consciência, posicione-a em decúbito dorsal rígido, chame ajuda de emergência e inicie a RCP com compressões torácicas, que ajudam a expelir o objeto e mantêm a circulação.',
      'Desobstrução de Vias Aéreas', 'dificil', true
    );

    -- Questão 5: Contenção de Hemorragia Arterial Grave em Trauma
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Você atende a um acidente de trabalho onde um operador sofreu um corte profundo na coxa provocado por uma serra circular. Há sangramento pulsátil em grande quantidade (arterial vermelho-vivo). Qual a primeira medida hemodinâmica priorizada no APH?',
      jsonb_build_array(
        'Aplicar pressão direta firme e contínua sobre o local do ferimento com pano/gaze limpa e, se o sangramento persistir em membro, aplicar torniquete arterial adequado 5 a 7 cm acima da lesão.',
        'Lavar o ferimento com água corrente e sabão neutro por 10 minutos antes de qualquer compressão.',
        'Erguer a perna da vítima e aplicar bolsas de gelo diretamente dentro do ferimento aberto.',
        'Fazer um curativo frouxo com faixas e orientar a vítima a caminhar até o posto de saúde mais próximo.'
      ),
      0,
      'O controle imediato de hemorragia exsangüinante em membros é feito com pressão direta firme e uso precoce de torniquete tático/arterial quando a pressão direta é insuficiente.',
      'Hemorragias e Trauma', 'medio', true
    );

    -- Questão 6: Reconhecimento de AVC na Escala FAST/SAMU
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Uma senhora de 68 anos apresenta perda súbita de força no braço direito, assimetria facial ao sorrir (boca torta) e dificuldade extrema para articular palavras (fala enrolada). Ao suspeitar de Acidente Vascular Cerebral (AVC), qual ação é determinante?',
      jsonb_build_array(
        'Anotar imediatamente o horário exato do início dos sintomas, manter a vítima em repouso com a cabeça elevada a 30° e acionar o 192 (SAMU) informando a suspeita de AVC.',
        'Oferecer comprimidos de aspirina (AAS) e água para dissolver um possível coágulo antes de chamar o resgate.',
        'Pedir para a vítima caminhar pelo cômodo e deitar-se de barriga para baixo até a fala melhorar.',
        'Massagear o pescoço da vítima na região da carótida para estimular o fluxo sanguíneo cerebral.'
      ),
      0,
      'No AVC, tempo é cérebro. Registrar o horário de início dos sintomas (janela de trombolítico) e acionar imediatamente o SAMU (192) são as prioridades absolutas. Não se deve dar medicações nem alimentos por via oral.',
      'Emergências Clínicas', 'medio', true
    );

    -- Questão 7: Atendimento à Crise Convulsiva no Ambiente de Trabalho
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Um colega de trabalho cai ao solo com rigidez muscular seguida de abalos clônicos (tremores involuntários intensos) e salivação abundante. Qual a atitude correta e segura do socorrista?',
      jsonb_build_array(
        'Proteger a cabeça da vítima com algo macio, afastar objetos perigosos ao redor, cronometrar a duração da crise, posicioná-la de lado após os tremores e NUNCA introduzir objetos na boca.',
        'Segurar a língua da vítima com uma colher ou os dedos para evitar que ela enrole a língua e sufoque.',
        'Imobilizar com força os braços e pernas da vítima para conter os tremores involuntários.',
        'Jogar água fria no rosto da vítima e oferecer álcool para ela cheirar a fim de reanimá-la.'
      ),
      0,
      'Durante uma crise convulsiva, deve-se proteger a vítima de traumas secundários, afastar objetos e proteger a cabeça. É expressamente proibido colocar qualquer objeto na boca da vítima ou tentar conter as contrações.',
      'Emergências Clínicas', 'basico', true
    );

    -- Questão 8: Manejo Inicial de Queimaduras Térmicas com Bolhas
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Uma vítima sofreu queimadura de 2º grau com bolhas e dor intensa no antebraço após acidente com óleo quente. As roupas estão parcialmente aderidas à pele. Qual o procedimento correto de primeiros socorros?',
      jsonb_build_array(
        'Resfriar a área com água corrente em temperatura ambiente por 10 a 15 minutos, cobrir com pano limpo e seco/úmido, sem arrancar tecidos grudados nem romper bolhas.',
        'Aplicar manteiga, pasta de dente ou borra de café sobre as bolhas para aliviar a ardência.',
        'Furar todas as bolhas com uma agulha e puxar a roupa grudada no ferimento.',
        'Imersão da área queimada em balde com água congelada e pedras de gelo por 30 minutos.'
      ),
      0,
      'O resfriamento inicial deve ser feito exclusivamente com água corrente limpa em temperatura ambiente. Não se deve aplicar pomadas caseiras, usar gelo (que causa vasoconstrição e geladura) nem romper bolhas.',
      'Queimaduras e Ferimentos', 'medio', true
    );

    -- Questão 9: Suspeita de Trauma Raquimedular (TRM) em Acidente
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Um motociclista é atingido por um veículo e arremessado a 5 metros, caindo na pista de rolamento. A vítima está consciente, mas queixa-se de dor cervical intensa e formigamento nas pernas. O que o socorrista deve fazer?',
      jsonb_build_array(
        'Manter a cabeça e o pescoço da vítima imobilizados manualmente em posição neutra, evitar qualquer movimentação da coluna e sinalizar a via até a chegada do resgate especializado (192/193).',
        'Retirar o capacete do motociclista imediatamente e ajudá-lo a sentar-se na calçada para respirar melhor.',
        'Colocar a vítima no banco traseiro de um carro de passeio para levá-la rapidamente ao hospital.',
        'Virar a vítima de bruços para verificar se há ferimentos visíveis nas costas.'
      ),
      0,
      'Em traumas de alta energia com suspeita de lesão medular, a imobilização manual da coluna cervical sem movimentação do paciente é vital para evitar paralisias irreversíveis.',
      'Trauma e Imobilização', 'dificil', true
    );

    -- Questão 10: Uso do DEA em Cenários Especiais (Tórax Molhado/Marcapasso)
    INSERT INTO public.questions (id, module_id, prompt, options, correct_index, explanation, category, difficulty, active)
    VALUES (
      gen_random_uuid(), v_mod.id,
      'Ao preparar a aplicação das pás do DEA em uma vítima de parada cardíaca retirada de uma piscina, o socorrista observa que o tórax da vítima está totalmente molhado e ela possui uma saliência sob a pele na clavícula esquerda (marcapasso implantado). Como proceder corretamente?',
      jsonb_build_array(
        'Secar rapidamente o tórax da vítima antes de colar as pás e posicionar a pá eletrodo a pelo menos 2,5 cm de distância da saliência do marcapasso.',
        'Colar os eletrodos diretamente sobre a pele molhada e exatamente em cima do marcapasso para potencializar a energia.',
        'Não utilizar o DEA sob hipótese alguma em vítimas portadoras de marcapasso cardíaco.',
        'Aplicar o choque com a vítima ainda parcialmente imersa em água para facilitar a condução.'
      ),
      0,
      'O tórax deve ser seco para garantir aderência e evitar dispersão da corrente pela água na pele. As pás do DEA devem ficar a no mínimo 2,5 cm de distância de marcapassos ou dispositivos médicos implantados.',
      'Suporte Básico de Vida', 'dificil', true
    );

  END LOOP;
END $$;
