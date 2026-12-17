import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  Award,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Check,
  ListChecks,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useLearningPath, useRole } from "@/hooks/use-platform";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchQuestions, submitQuizAttempt, issueModuleCertificate } from "@/lib/queries";
import { shuffle } from "@/lib/platform";
import { motion } from "framer-motion";
import { ModuleCompleteCelebration } from "@/components/celebrations/ModuleCompleteCelebration";
import { useCalmMotion } from "@/hooks/use-calm-motion";
import { useCountUp } from "@/hooks/use-count-up";
import { XP_RULES } from "@/lib/gamification";

function formatSlugLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const DIFFICULTY_LABELS: Record<string, string> = {
  basico: "nível básico",
  medio: "nível médio",
  dificil: "nível difícil",
};

export const Route = createFileRoute("/modulos/$slug/simulado")({
  staticData: { sitemap: false },
  head: ({ params }) => {
    const name = formatSlugLabel(params.slug);
    const url = `https://saber-sosapp.lovable.app/modulos/${params.slug}/simulado`;
    return {
      meta: [
        { title: `Simulado: ${name} — S.O.S Saber` },
        {
          name: "description",
          content: `Faça o simulado final de ${name} no S.O.S Saber e acerte pelo menos 85% para avançar na trilha de primeiros socorros.`,
        },
        { property: "og:title", content: `Simulado Final: ${name} — S.O.S Saber` },
        {
          property: "og:description",
          content: `Teste seus conhecimentos em ${name} e conquiste sua aprovação no S.O.S Saber.`,
        },
        { property: "og:url", content: url },
        { name: "robots", content: "noindex, follow" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: SimuladoPage,
});

function SimuladoPage() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { states, isLoading: pathLoading } = useLearningPath();
  const { isStaff, ready: roleReady } = useRole();
  const state = states.find((s) => s.module.slug === slug);
  // Logged-in students always take the real (recorded) quiz. Practice mode is for
  // visitors without an account and, on request, for staff testing the content.
  const [staffPractice, setStaffPractice] = useState(false);
  const isTestMode = !user || (isStaff && staffPractice);
  const setIsTestMode = (value: boolean) => setStaffPractice(value);

  // Queries to fetch questions
  const { data: dbQuestions, isLoading: questionsLoading } = useQuery({
    queryKey: ["questions", state?.module.id],
    queryFn: () => fetchQuestions(state!.module.id),
    enabled: !!state?.module.id,
  });
  const isMockQuestions = !(dbQuestions && dbQuestions.length > 0);

  // Questions reach the browser without the answer key. Staff can read it (RLS) to grade practice runs.
  const { data: staffAnswerKey } = useQuery({
    queryKey: ["questions-answer-key", state?.module.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("questions")
        .select("id, correct_index, explanation")
        .eq("module_id", state!.module.id);
      if (error) throw new Error(error.message);
      return (data ?? []) as { id: string; correct_index: number; explanation: string | null }[];
    },
    enabled: isStaff && !!state?.module.id,
  });
  const answerKeyById = Object.fromEntries((staffAnswerKey ?? []).map((k) => [k.id, k]));
  const correctIndexOf = (q: any): number | undefined =>
    typeof q.correct_index === "number" ? q.correct_index : answerKeyById[q.id]?.correct_index;
  const explanationOf = (q: any): string => q.explanation ?? answerKeyById[q.id]?.explanation ?? "";

  // Local state for the quiz
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizPassed, setQuizPassed] = useState(false);
  // Official test passed and the module certificate issued: the module is done.
  const [moduleCompleted, setModuleCompleted] = useState(false);
  const calm = useCalmMotion();
  const shownScore = useCountUp(quizFinished ? quizScore : 0, 900);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [finishedAsPractice, setFinishedAsPractice] = useState(false);
  // Graded answer key returned by the server after submission (never available before).
  const [gradedAnswers, setGradedAnswers] = useState<any[]>([]);
  const gradedById = Object.fromEntries(gradedAnswers.map((a: any) => [a.question_id, a]));

  // Shuffled questions when loaded
  useEffect(() => {
    if (dbQuestions && dbQuestions.length > 0) {
      setQuestions(shuffle(dbQuestions));
    } else if (state?.module.id) {
      // Fallback questions if database has no questions yet
      const mockQuestions = [
        {
          id: "q-1",
          prompt:
            "Você está em um centro comercial quando um homem de 58 anos subitamente desaba no chão. Ao chegar até a vítima, você confirma que ela não responde e não respira normalmente (apenas apresenta respiração agônica/gasping). Um transeunte traz o Desfibrilador Externo Automático (DEA). Qual deve ser a sua conduta IMEDIATA?",
          options: [
            "Ligar o DEA imediatamente, fixar as pás no tórax despido da vítima e seguir as instruções de voz do aparelho.",
            "Realizar 5 ciclos completos de 30 compressões para 2 ventilações antes de ligar o DEA.",
            "Aguardar a chegada da equipe de resgate especializada (SAMU) antes de abrir a tampa do DEA.",
            "Tentar aplicar uma ventilação boca a boca forte para testar a permeabilidade das vias aéreas antes do DEA.",
          ],
          correct_index: 0,
          explanation:
            "O DEA deve ser ligado assim que chega ao local da ocorrência. As diretrizes da AHA enfatizam que a desfibrilação precoce é o fator determinante de sobrevivência na PCR em ritmo chocável.",
          category: "Suporte Básico de Vida",
          difficulty: "medio",
        },
        {
          id: "q-2",
          prompt:
            "Durante o atendimento a uma vítima de parada cardíaca no saguão de uma estação, você inicia as compressões torácicas. Para garantir uma perfusão coronária e cerebral eficaz segundo as diretrizes de APH, qual combinação de frequência, profundidade e dinâmica deve ser mantida?",
          options: [
            "100 a 120 compressões/minuto, profundidade de pelo menos 5 cm (máx. 6 cm), permitindo o retorno total do tórax e minimizando interrupções a menos de 10 segundos.",
            "80 a 100 compressões/minuto, profundidade de 3 cm, sem necessidade de esperar o tórax retornar para economizar tempo.",
            "140 compressões/minuto de forma contínua sem pausas, independentemente da profundidade atingida.",
            "Compressões rápidas intercaladas com pausas de 20 segundos a cada 10 compressões para checar o pulso carotídeo.",
          ],
          correct_index: 0,
          explanation:
            "Compressões de alta qualidade exigem frequência de 100 a 120/min, profundidade adequada (5 a 6 cm em adultos), retorno completo do tórax e interrupções mínimas (< 10 s).",
          category: "RCP de Alta Qualidade",
          difficulty: "medio",
        },
        {
          id: "q-3",
          prompt:
            "Em um restaurante, um cliente de 45 anos levanta-se abruptamente levando as duas mãos ao pescoço (sinal universal de engasgo). Ele não consegue tossir, falar ou emitir qualquer som e sua face começa a ficar cianótica. Como socorrista, qual a conduta indicada?",
          options: [
            "Posicionar-se atrás da vítima, envolver sua cintura com os braços e realizar compressões abdominais para dentro e para cima (Manobra de Heimlich) até a desobstrução ou perda de consciência.",
            "Dar tapadas fortes nas costas com a vítima sentada e oferecer um copo de água gelada para ajudar a engolir o objeto.",
            "Inserir os dedos em formato de gancho na garganta da vítima para tentar puxar o corpo estranho às cegas.",
            "Deitar a vítima de costas no chão e iniciar compressões torácicas imediatamente com ela ainda consciente.",
          ],
          correct_index: 0,
          explanation:
            "Em caso de obstrução grave de vias aéreas (impossibilidade de tossir ou falar), a Manobra de Heimlich (compressões subdiafragmáticas) é a intervenção de escolha para adultos conscientes.",
          category: "Desobstrução de Vias Aéreas",
          difficulty: "basico",
        },
        {
          id: "q-4",
          prompt:
            "Durante a realização da Manobra de Heimlich em uma vítima de engasgo grave, ela perde os sentidos e desaba em seus braços. Qual é o protocolo correto a ser seguido a partir deste momento?",
          options: [
            "Deitar a vítima cuidadosamente em superfície dura, acionar o serviço de emergência (192/193) e iniciar imediatamente ciclos de 30 compressões torácicas, inspecionando a cavidade oral antes de ventilar.",
            "Continuar realizando compressões abdominais com a vítima deitada de lado no chão.",
            "Realizar varredura digital cega na garganta da vítima para retirar o objeto antes de qualquer outra medida.",
            "Aguardar 5 minutos para verificar se o objeto é expelido espontaneamente pela gravidade.",
          ],
          correct_index: 0,
          explanation:
            "Se a vítima de engasgo perder a consciência, posicione-a em decúbito dorsal rígido, chame ajuda de emergência e inicie a RCP com compressões torácicas, que ajudam a expelir o objeto e mantêm a circulação.",
          category: "Desobstrução de Vias Aéreas",
          difficulty: "dificil",
        },
        {
          id: "q-5",
          prompt:
            "Você atende a um acidente de trabalho onde um operador sofreu um corte profundo na coxa provocado por uma serra circular. Há sangramento pulsátil em grande quantidade (arterial vermelho-vivo). Qual a primeira medida hemodinâmica priorizada no APH?",
          options: [
            "Aplicar pressão direta firme e contínua sobre o local do ferimento com pano/gaze limpa e, se o sangramento persistir em membro, aplicar torniquete arterial adequado 5 a 7 cm acima da lesão.",
            "Lavar o ferimento com água corrente e sabão neutro por 10 minutos antes de qualquer compressão.",
            "Erguer a perna da vítima e aplicar bolsas de gelo diretamente dentro do ferimento aberto.",
            "Fazer um curativo frouxo com faixas e orientar a vítima a caminhar até o posto de saúde mais próximo.",
          ],
          correct_index: 0,
          explanation:
            "O controle imediato de hemorragia exsangüinante em membros é feito com pressão direta firme e uso precoce de torniquete tático/arterial quando a pressão direta é insuficiente.",
          category: "Hemorragias e Trauma",
          difficulty: "medio",
        },
        {
          id: "q-6",
          prompt:
            "Uma senhora de 68 anos apresenta perda súbita de força no braço direito, assimetria facial ao sorrir (boca torta) e dificuldade extrema para articular palavras (fala enrolada). Ao suspeitar de Acidente Vascular Cerebral (AVC), qual ação é determinante?",
          options: [
            "Anotar imediatamente o horário exato do início dos sintomas, manter a vítima em repouso com a cabeça elevada a 30° e acionar o 192 (SAMU) informando a suspeita de AVC.",
            "Oferecer comprimidos de aspirina (AAS) e água para dissolver um possível coágulo antes de chamar o resgate.",
            "Pedir para a vítima caminhar pelo cômodo e deitar-se de barriga para baixo até a fala melhorar.",
            "Massagear o pescoço da vítima na região da carótida para estimular o fluxo sanguíneo cerebral.",
          ],
          correct_index: 0,
          explanation:
            "No AVC, tempo é cérebro. Registrar o horário de início dos sintomas (janela de trombolítico) e acionar imediatamente o SAMU (192) são as prioridades absolutas.",
          category: "Emergências Clínicas",
          difficulty: "medio",
        },
        {
          id: "q-7",
          prompt:
            "Um colega de trabalho cai ao solo com rigidez muscular seguida de abalos clônicos (tremores involuntários intensos) e salivação abundante. Qual a atitude correta e segura do socorrista?",
          options: [
            "Proteger a cabeça da vítima com algo macio, afastar objetos perigosos ao redor, cronometrar a duração da crise, posicioná-la de lado após os tremores e NUNCA introduzir objetos na boca.",
            "Segurar a língua da vítima com uma colher ou os dedos para evitar que ela enrole a língua e sufoque.",
            "Imobilizar com força os braços e pernas da vítima para conter os tremores involuntários.",
            "Jogar água fria no rosto da vítima e oferecer álcool para ela cheirar a fim de reanimá-la.",
          ],
          correct_index: 0,
          explanation:
            "Durante uma crise convulsiva, deve-se proteger a vítima de traumas secundários, afastar objetos e proteger a cabeça. É expressamente proibido colocar qualquer objeto na boca da vítima.",
          category: "Emergências Clínicas",
          difficulty: "basico",
        },
        {
          id: "q-8",
          prompt:
            "Uma vítima sofreu queimadura de 2º grau com bolhas e dor intensa no antebraço após acidente com óleo quente. As roupas estão parcialmente aderidas à pele. Qual o procedimento correto de primeiros socorros?",
          options: [
            "Resfriar a área com água corrente em temperatura ambiente por 10 a 15 minutos, cobrir com pano limpo e seco/úmido, sem arrancar tecidos grudados nem romper bolhas.",
            "Aplicar manteiga, pasta de dente ou borra de café sobre as bolhas para aliviar a ardência.",
            "Furar todas as bolhas com uma agulha e puxar a roupa grudada no ferimento.",
            "Imersão da área queimada em balde com água congelada e pedras de gelo por 30 minutos.",
          ],
          correct_index: 0,
          explanation:
            "O resfriamento inicial deve ser feito exclusivamente com água corrente limpa em temperatura ambiente. Não se deve aplicar pomadas caseiras nem romper bolhas.",
          category: "Queimaduras e Ferimentos",
          difficulty: "medio",
        },
        {
          id: "q-9",
          prompt:
            "Um motociclista é atingido por um veículo e arremessado a 5 metros, caindo na pista de rolamento. A vítima está consciente, mas queixa-se de dor cervical intensa e formigamento nas pernas. O que o socorrista deve fazer?",
          options: [
            "Manter a cabeça e o pescoço da vítima imobilizados manualmente em posição neutra, evitar qualquer movimentação da coluna e sinalizar a via até a chegada do resgate especializado (192/193).",
            "Retirar o capacete do motociclista imediatamente e ajudá-lo a sentar-se na calçada para respirar melhor.",
            "Colocar a vítima no banco traseiro de um carro de passeio para levá-la rapidamente ao hospital.",
            "Virar a vítima de bruços para verificar se há ferimentos visíveis nas costas.",
          ],
          correct_index: 0,
          explanation:
            "Em traumas de alta energia com suspeita de lesão medular, a imobilização manual da coluna cervical sem movimentação do paciente é vital para evitar paralisias irreversíveis.",
          category: "Trauma e Imobilização",
          difficulty: "dificil",
        },
        {
          id: "q-10",
          prompt:
            "Ao preparar a aplicação das pás do DEA em uma vítima de parada cardíaca retirada de uma piscina, o socorrista observa que o tórax da vítima está totalmente molhado e ela possui uma saliência sob a pele na clavícula esquerda (marcapasso implantado). Como proceder corretamente?",
          options: [
            "Secar rapidamente o tórax da vítima antes de colar as pás e posicionar a pá eletrodo a pelo menos 2,5 cm de distância da saliência do marcapasso.",
            "Colar os eletrodos diretamente sobre a pele molhada e exatamente em cima do marcapasso para potencializar a energia.",
            "Não utilizar o DEA sob hipótese alguma em vítimas portadoras de marcapasso cardíaco.",
            "Aplicar o choque com a vítima ainda parcialmente imersa em água para facilitar a condução.",
          ],
          correct_index: 0,
          explanation:
            "O tórax deve ser seco para garantir aderência e evitar dispersão da corrente pela água na pele. As pás do DEA devem ficar a no mínimo 2,5 cm de distância de marcapassos implantados.",
          category: "Suporte Básico de Vida",
          difficulty: "dificil",
        },
      ];
      // The fallback list always has the right answer first; shuffle the options so it is not always "A".
      setQuestions(
        shuffle(mockQuestions).map((q) => {
          const order = shuffle(q.options.map((_, i) => i));
          return {
            ...q,
            options: order.map((i) => q.options[i]),
            correct_index: order.indexOf(q.correct_index),
          };
        }),
      );
    }
  }, [dbQuestions, state?.module.id]);

  if (!pathLoading && !state) {
    return (
      <AppShell>
        <div className="flex h-64 flex-col items-center justify-center gap-4">
          <p className="text-muted-foreground">Módulo não encontrado.</p>
          <Button asChild>
            <Link to="/modulos">Voltar para módulos</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  if (pathLoading || questionsLoading || !state) {
    return (
      <AppShell>
        <PageSkeleton label="Carregando simulado" />
      </AppShell>
    );
  }

  const handleSelectOption = (idx: number) => {
    const activeQ = questions[currentIdx];
    setAnswers((prev) => ({ ...prev, [activeQ.id]: idx }));
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      setCurrentIdx((prev) => prev - 1);
    }
  };

  const handleAutoFillTest = () => {
    const newAnswers: Record<string, number> = {};
    questions.forEach((q) => {
      newAnswers[q.id] = correctIndexOf(q) ?? 0;
    });
    setAnswers(newAnswers);
    toast.success("Simulado preenchido com gabarito de teste!");
  };

  const handleSubmit = async () => {
    if (isSubmitting || questions.length === 0) return;
    setIsSubmitting(true);

    try {
      // MODO DE TREINO: corrige localmente e não grava nada no banco.
      if (isTestMode) {
        if (questions.some((q) => correctIndexOf(q) === undefined)) {
          toast.error(
            "A correção do treino não está disponível. Entre na sua conta para enviar o simulado e receber a correção.",
          );
          return;
        }
        let correctCount = 0;
        const gradedLocal = questions.map((q) => {
          const chosen = answers[q.id] ?? -1;
          const correctIndex = correctIndexOf(q)!;
          if (chosen === correctIndex) correctCount++;
          return {
            question_id: q.id,
            prompt: q.prompt,
            options: q.options,
            chosen,
            correct_index: correctIndex,
            explanation: explanationOf(q),
          };
        });

        const score = Math.round((correctCount / questions.length) * 100);

        setGradedAnswers(gradedLocal);
        setQuizScore(score);
        setQuizPassed(score >= 85);
        setModuleCompleted(false);
        setFinishedAsPractice(true);
        setQuizFinished(true);

        toast.info("Treino concluído! Nenhum dado foi salvo no seu progresso.");
        return;
      }

      // MODO REAL: a correção e o registro acontecem no servidor.
      if (!state.unlocked && !isStaff) {
        toast.error("Este módulo está bloqueado. Conclua o simulado do módulo anterior primeiro.");
        return;
      }
      if (isMockQuestions) {
        toast.error(
          "Este módulo ainda não tem questões cadastradas para o simulado oficial. Avise a coordenação.",
        );
        return;
      }

      const attempt: any = await submitQuizAttempt(
        state.module.id,
        questions.map((q) => ({ question_id: q.id, chosen: answers[q.id] ?? -1 })),
      );

      const graded = (attempt?.answers ?? []) as any[];
      setGradedAnswers(graded);

      const score = Number(attempt?.score ?? 0);
      const passed = !!attempt?.passed;

      let issued = false;
      if (passed) {
        try {
          issued = !!(await issueModuleCertificate(state.module.id));
        } catch {
          toast.info("Certificado será emitido após a conclusão de todas as aulas do módulo.");
        }
      }
      setModuleCompleted(issued);

      setQuizScore(score);
      setQuizPassed(passed);
      setFinishedAsPractice(false);
      setQuizFinished(true);
    } catch (err: any) {
      toast.error(
        `Não foi possível registrar o simulado. Suas respostas continuam aqui; tente enviar de novo. (${err?.message ?? "erro desconhecido"})`,
      );
    } finally {
      setIsSubmitting(false);
    }

    if (user) {
      qc.invalidateQueries({ queryKey: ["quiz-attempts", user.id] });
      qc.invalidateQueries({ queryKey: ["certificates", user.id] });
      qc.invalidateQueries({ queryKey: ["modules-eligibility", user.id] });
      qc.invalidateQueries({ queryKey: ["final-eligibility", user.id] });
      qc.invalidateQueries({ queryKey: ["lesson-progress", user.id] });
    }
  };

  const handleRetry = () => {
    setQuestions(shuffle(questions));
    setCurrentIdx(0);
    setAnswers({});
    setQuizFinished(false);
  };

  // Find next module details
  const currentIndex = states.findIndex((s) => s.module.id === state.module.id);
  const nextState = states[currentIndex + 1] ?? null;
  const nextModule = nextState?.module ?? null;

  // QUIZ FINISHED COMPONENT
  if (quizFinished) {
    return (
      <AppShell>
        <div className="stack-page mx-auto max-w-3xl">
          <div className="flex">
            <Link
              to="/modulos/$slug"
              params={{ slug }}
              className="-mb-4 -mt-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-md text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <ArrowLeft className="size-4" aria-hidden /> Voltar para o módulo
            </Link>
          </div>

          {quizPassed && moduleCompleted && !finishedAsPractice ? (
            <div className="space-y-4">
              <ModuleCompleteCelebration
                moduleTitle={state.module.title}
                score={quizScore}
                xp={XP_RULES.quizPassed + XP_RULES.moduleCompleted}
              />
              {nextModule && (
                <div className="flex justify-center">
                  <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                    <Link to="/modulos/$slug" params={{ slug: nextModule.slug }}>
                      Próximo módulo <ChevronRight />
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          ) : quizPassed ? (
            /* CONGRATS PANEL */
            <div className="space-y-5 rounded-3xl border border-success/25 bg-success/5 px-4 py-8 text-center duration-500 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 sm:p-8">
              <motion.span
                className="mx-auto grid size-16 place-items-center rounded-full bg-success text-white"
                initial={calm ? false : { scale: 1.3, rotate: -8, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.15, ease: [0.34, 1.4, 0.64, 1] }}
              >
                <Check className="size-8" strokeWidth={3} aria-hidden />
              </motion.span>
              <div className="space-y-1">
                {finishedAsPractice ? (
                  <>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-foreground">
                      Treino aprovado
                    </h1>
                    <p className="mx-auto max-w-md text-pretty leading-relaxed text-muted-foreground">
                      Você alcançou {quizScore}% neste treino. Nada foi salvo:{" "}
                      {user
                        ? "faça o simulado oficial"
                        : "entre na sua conta e faça o simulado oficial"}{" "}
                      para concluir o módulo e liberar o certificado.
                    </p>
                  </>
                ) : (
                  <>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-foreground">
                      Simulado aprovado
                    </h1>
                    <p className="mx-auto max-w-md text-pretty leading-relaxed text-muted-foreground">
                      Parabéns! Você alcançou {quizScore}% no simulado final de {state.module.title}
                      . O certificado é liberado quando todas as aulas do módulo estiverem
                      concluídas.
                    </p>
                  </>
                )}
              </div>

              <div className="mx-auto grid max-w-sm grid-cols-2 gap-4 border-y border-border py-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Nota final</dt>
                  <dd className="text-lg font-bold tabular-nums text-success">{shownScore}%</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Carga horária</dt>
                  <dd className="text-lg font-bold text-foreground">
                    {(state.module.estimated_minutes / 60).toFixed(1).replace(".", ",")}h
                  </dd>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                {finishedAsPractice ? (
                  user ? (
                    <Button
                      onClick={() => {
                        setIsTestMode(false);
                        handleRetry();
                      }}
                      size="lg"
                      className="w-full sm:w-auto"
                    >
                      Fazer simulado oficial
                    </Button>
                  ) : (
                    <Button asChild size="lg" className="w-full sm:w-auto">
                      <Link
                        to="/auth"
                        search={{ mode: "login", redirect: `/modulos/${slug}/simulado` }}
                      >
                        Entrar para fazer o simulado oficial
                      </Link>
                    </Button>
                  )
                ) : (
                  <Button asChild size="lg" className="w-full sm:w-auto">
                    <Link to="/certificados">
                      <Award /> Ver certificado
                    </Link>
                  </Button>
                )}
                {!finishedAsPractice && nextModule && (
                  <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                    <Link to="/modulos/$slug" params={{ slug: nextModule.slug }}>
                      Próximo módulo <ChevronRight />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            /* FAIL PANEL */
            <div className="space-y-5 rounded-3xl border border-border bg-card px-4 py-8 text-center sm:p-8">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
                <RefreshCw className="size-7" aria-hidden />
              </span>
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold text-foreground">
                  Ainda não foi desta vez
                </h1>
                <p className="mx-auto max-w-md text-pretty leading-relaxed text-muted-foreground">
                  Você obteve <strong className="text-foreground">{quizScore}%</strong> no simulado.
                  É necessário atingir pelo menos <strong className="text-foreground">85%</strong>{" "}
                  de acertos para concluir o módulo e emitir o certificado.
                </p>
              </div>

              <div className="pt-2">
                <Button onClick={handleRetry} className="w-full sm:w-auto">
                  <RefreshCw /> Refazer simulado
                </Button>
              </div>
            </div>
          )}

          {/* SIMULADO REVIEW SECTION */}
          <section className="space-y-4 border-t border-border pt-6">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <ListChecks className="size-5 text-primary" aria-hidden /> Revisão das respostas
            </h2>
            <div className="space-y-4">
              {questions.map((q, idx) => {
                const graded = gradedById[q.id];
                const chosenIdx = graded?.chosen ?? answers[q.id] ?? -1;
                const correctIdx = graded?.correct_index ?? q.correct_index ?? -1;
                const explanation = graded?.explanation ?? q.explanation;

                return (
                  <div
                    key={q.id}
                    className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
                  >
                    <div className="flex gap-2">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold text-muted-foreground">
                        {idx + 1}
                      </span>
                      <h3 className="text-pretty pt-0.5 font-semibold leading-snug text-foreground">{q.prompt}</h3>
                    </div>

                    <div className="space-y-1.5 sm:pl-9">
                      {q.options.map((opt: string, optIdx: number) => {
                        const isChosen = chosenIdx === optIdx;
                        const isCorrectOpt = optIdx === correctIdx;

                        let style = "text-muted-foreground border-transparent";
                        if (isCorrectOpt) {
                          style = "text-success font-semibold border-success/20 bg-success/5";
                        } else if (isChosen) {
                          style = "text-destructive border-destructive/25 bg-destructive/5";
                        }

                        return (
                          <div
                            key={optIdx}
                            className={`flex items-start gap-2 rounded-xl border p-2.5 text-sm leading-snug ${style}`}
                          >
                            <span className="w-4 shrink-0 font-bold">
                              {isCorrectOpt ? "✓" : isChosen ? "✗" : "•"}
                            </span>
                            <span>{opt}</span>
                          </div>
                        );
                      })}
                    </div>

                    {explanation && (
                      <div className="rounded-xl bg-muted p-3 text-sm leading-relaxed text-muted-foreground sm:ml-9">
                        <strong className="text-foreground/80 block mb-0.5">Explicação</strong>
                        {explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </AppShell>
    );
  }

  // QUIZ ACTIVE COMPONENT
  const activeQuestion = questions[currentIdx];
  const chosenOption = activeQuestion ? answers[activeQuestion.id] : undefined;

  return (
    <AppShell>
      <div className="mx-auto flex max-w-3xl flex-col gap-5 sm:gap-6">
        <div className="flex items-center gap-2">
          <Link
            to="/modulos/$slug"
            params={{ slug }}
            aria-label="Voltar para o módulo"
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">Simulado</p>
            <h1 className="truncate text-lg font-bold leading-tight">{state?.module.title}</h1>
          </div>
          {isStaff && isTestMode && (
            <Button variant="outline" size="sm" onClick={handleAutoFillTest} className="shrink-0">
              Preencher gabarito
            </Button>
          )}
        </div>

        {/* Banner Informativo do Modo de Testes (Sem salvar progresso) */}
        {isTestMode ? (
          <div className="flex flex-col justify-between gap-x-4 gap-y-1 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:text-amber-200 sm:flex-row sm:items-center">
            <p>
              <strong>Modo de treino:</strong> nada é salvo no seu progresso.
            </p>
            {user ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsTestMode(false)}
                className="-mx-2 shrink-0 self-start px-2 text-amber-900 underline hover:bg-amber-500/20 dark:text-amber-200 sm:mx-0 sm:self-auto"
              >
                Fazer simulado oficial
              </Button>
            ) : (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="-mx-2 shrink-0 self-start px-2 text-amber-900 underline hover:bg-amber-500/20 dark:text-amber-200 sm:mx-0 sm:self-auto"
              >
                <Link to="/auth" search={{ mode: "login", redirect: `/modulos/${slug}/simulado` }}>
                  Entrar para registrar o simulado
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col justify-between gap-x-4 gap-y-1 rounded-2xl bg-success/10 px-4 py-3 text-sm leading-relaxed sm:flex-row sm:items-center">
            <p>
              <strong>Simulado oficial:</strong> o resultado será gravado no seu histórico. Com 85%
              ou mais e todas as aulas concluídas, o certificado é liberado.
            </p>
            {isStaff && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsTestMode(true)}
                className="-mx-2 shrink-0 self-start px-2 underline sm:mx-0 sm:self-auto"
              >
                Modo de treino (equipe)
              </Button>
            )}
          </div>
        )}

        <div className="space-y-2.5">
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">
              Questão {currentIdx + 1} de {questions.length}
            </span>
            <span className="tabular-nums">, {Object.keys(answers).length}{" "}
              {Object.keys(answers).length === 1 ? "respondida" : "respondidas"}
            </span>
          </p>

          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {questions.map((q, idx) => {
              const isAnswered = answers[q.id] !== undefined;
              const isCurrent = idx === currentIdx;

              let style = "border-border bg-card text-muted-foreground hover:border-primary/40";
              if (isCurrent) {
                style = "border-primary bg-primary text-primary-foreground";
              } else if (isAnswered) {
                style = "border-transparent bg-foreground/10 text-foreground";
              }

              return (
                <button
                  key={q.id || idx}
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Ir para a questão ${idx + 1}${isAnswered ? " (respondida)" : ""}`}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex h-11 items-center justify-center gap-1 rounded-xl border text-sm font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 sm:h-9 ${style}`}
                >
                  {idx + 1}
                  {isAnswered && !isCurrent && (
                    <Check className="size-3.5" strokeWidth={3} aria-hidden />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {activeQuestion && (
          <div key={activeQuestion.id} className="space-y-5">
            <div>
              {(activeQuestion.category || activeQuestion.difficulty) && (
                <p className="text-sm font-medium text-primary">
                  {[activeQuestion.category, DIFFICULTY_LABELS[activeQuestion.difficulty]]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              )}
              <h2 className="mt-1.5 break-words text-pretty text-lg font-bold leading-snug tracking-tight sm:text-xl">
                {activeQuestion.prompt}
              </h2>
            </div>

            <div className="grid gap-2.5">
              {activeQuestion.options.map((option: string, idx: number) => {
                const isSelected = chosenOption === idx;

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectOption(idx)}
                    aria-pressed={isSelected}
                    className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border p-3.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 sm:p-4 ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border bg-card hover:border-primary/40"
                    }`}
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="min-w-0 flex-1 break-words text-base leading-snug">
                      {option}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Controls footer */}
        <div className="grid grid-cols-2 gap-3 border-t border-border pt-5 sm:flex sm:justify-between">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={currentIdx === 0}
            className="w-full sm:w-auto"
          >
            <ChevronLeft /> Anterior
          </Button>

          {currentIdx === questions.length - 1 ? (
            <Button
              onClick={handleSubmit}
              loading={isSubmitting}
              loadingText="Enviando..."
              disabled={Object.keys(answers).length < questions.length}
              className="w-full sm:w-auto"
            >
              Enviar respostas
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={chosenOption === undefined}
              className="w-full sm:w-auto"
            >
              Próxima <ChevronRight />
            </Button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
