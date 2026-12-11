import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  Award,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  HelpCircle,
  Clock,
  ArrowLeft,
  BookOpen,
  FileText,
  Check,
  ListChecks,
  Activity,
  Siren,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useLearningPath, useRole } from "@/hooks/use-platform";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchQuestions, submitQuizAttempt, issueModuleCertificate } from "@/lib/queries";
import { shuffle } from "@/lib/platform";

function formatSlugLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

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
        <div className="flex h-64 items-center justify-center">
          <p className="text-muted-foreground">Carregando simulado...</p>
        </div>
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

      if (passed) {
        try {
          await issueModuleCertificate(state.module.id);
        } catch {
          toast.info("Certificado será emitido após a conclusão de todas as aulas do módulo.");
        }
      }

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
        <div className="max-w-3xl mx-auto space-y-8">
          <div>
            <Link
              to="/modulos/$slug"
              params={{ slug }}
              className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
            >
              ← Voltar para o módulo
            </Link>
          </div>

          {quizPassed ? (
            /* CONGRATS PANEL */
            <div className="soft-card border border-success/20 bg-success/5 p-6 md:p-8 text-center space-y-4">
              <span className="inline-grid size-16 place-items-center rounded-2xl bg-success text-success-foreground text-3xl mx-auto">
                🎉
              </span>
              <div className="space-y-1">
                {finishedAsPractice ? (
                  <>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-foreground">
                      Treino Aprovado!
                    </h1>
                    <p className="text-muted-foreground text-sm max-w-md mx-auto">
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
                      Simulado Aprovado!
                    </h1>
                    <p className="text-muted-foreground text-sm max-w-md mx-auto">
                      Parabéns! Você alcançou {quizScore}% no simulado final de {state.module.title}
                      . O certificado é liberado quando todas as aulas do módulo estiverem
                      concluídas.
                    </p>
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto text-sm border-t border-b border-border py-4 my-2">
                <div>
                  <dt className="text-muted-foreground">Nota Final</dt>
                  <dd className="text-lg font-bold text-success">{quizScore}%</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Carga Horária</dt>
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
                      className="rounded-full px-6"
                    >
                      Fazer simulado oficial
                    </Button>
                  ) : (
                    <Button asChild size="lg" className="rounded-full px-6">
                      <Link
                        to="/auth"
                        search={{ mode: "login", redirect: `/modulos/${slug}/simulado` }}
                      >
                        Entrar para fazer o simulado oficial
                      </Link>
                    </Button>
                  )
                ) : (
                  <Button asChild size="lg" className="rounded-full px-6">
                    <Link to="/certificados">
                      <Award className="size-4 mr-2" /> Acessar Certificado
                    </Link>
                  </Button>
                )}
                {!finishedAsPractice && nextModule && (
                  <Button asChild size="lg" variant="outline" className="rounded-full px-6">
                    <Link to="/modulos/$slug" params={{ slug: nextModule.slug }}>
                      Ir para próximo módulo <ChevronRight className="size-4 ml-1" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            /* FAIL PANEL */
            <div className="soft-card border border-destructive/20 bg-destructive/5 p-6 md:p-8 text-center space-y-4">
              <span className="inline-grid size-16 place-items-center rounded-2xl bg-destructive text-destructive-foreground text-2xl mx-auto">
                ⚠️
              </span>
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold text-foreground">
                  Aproveitamento Insuficiente
                </h1>
                <p className="text-muted-foreground text-sm max-w-md mx-auto">
                  Você obteve <strong className="text-foreground">{quizScore}%</strong> no simulado.
                  É necessário atingir pelo menos <strong className="text-foreground">85%</strong>{" "}
                  de acertos para concluir o módulo e emitir o certificado.
                </p>
              </div>

              <div className="pt-2">
                <Button onClick={handleRetry} className="rounded-full px-6">
                  <RefreshCw className="size-4 mr-2" /> Refazer Simulado
                </Button>
              </div>
            </div>
          )}

          {/* SIMULADO REVIEW SECTION */}
          <section className="space-y-4 border-t border-border pt-6">
            <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
              <ListChecks className="size-5 text-primary" /> Revisão do Simulado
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
                    className="soft-card border border-border p-5 bg-card/40 space-y-3"
                  >
                    <div className="flex gap-2">
                      <span className="grid size-6 place-items-center rounded-lg bg-muted text-xs font-bold text-muted-foreground uppercase shrink-0">
                        {idx + 1}
                      </span>
                      <h3 className="font-semibold text-sm text-foreground">{q.prompt}</h3>
                    </div>

                    <div className="pl-8 space-y-2">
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
                            className={`p-2.5 rounded-xl border text-xs flex gap-2 items-center ${style}`}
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
                      <div className="pl-8 text-xs text-muted-foreground/90 border-l-2 border-primary/20 bg-muted/20 p-3 rounded-r-xl">
                        <strong className="text-foreground/80 block mb-0.5">Explicação:</strong>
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
  const progressPercent = Math.round(((currentIdx + 1) / questions.length) * 100);

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
        {/* TOP COMMAND CONSOLE BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-3xl bg-gradient-to-r from-card via-muted/40 to-card border border-border shadow-sm">
          <div className="flex items-center gap-3">
            <Link
              to="/modulos/$slug"
              params={{ slug }}
              aria-label="Voltar para o módulo"
              className="p-2 rounded-xl border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-[#E53935] animate-ping" />
                <span className="text-[11px] font-black tracking-widest text-[#E53935] uppercase">
                  Simulação de Emergência APH
                </span>
              </div>
              <h1 className="text-sm font-extrabold text-foreground">{state?.module.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isStaff && isTestMode && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleAutoFillTest}
                className="text-xs font-bold border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 rounded-full"
              >
                🧪 Gabarito de Teste
              </Button>
            )}
            <div className="px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-black text-primary flex items-center gap-1.5">
              <Activity className="size-3.5 animate-pulse" />
              <span>
                Cenário {currentIdx + 1} / {questions.length}
              </span>
            </div>
          </div>
        </div>

        {/* Banner Informativo do Modo de Testes (Sem salvar progresso) */}
        {isTestMode ? (
          <div className="p-4 border border-amber-500/30 bg-amber-500/10 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-2.5">
              <span className="text-lg">🧪</span>
              <div>
                <strong className="font-black block text-amber-900 dark:text-amber-200">
                  Modo de Treino
                </strong>
                <span>Nenhum dado é salvo no seu progresso ou histórico.</span>
              </div>
            </div>
            {user ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsTestMode(false)}
                className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 underline shrink-0"
              >
                Modo de Certificação Real
              </Button>
            ) : (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 underline shrink-0"
              >
                <Link to="/auth" search={{ mode: "login", redirect: `/modulos/${slug}/simulado` }}>
                  Entrar para registrar o simulado
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="p-3 border border-emerald-500/30 bg-emerald-500/10 rounded-2xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <span className="text-base">🏆</span>
              <span>
                <strong>Simulado oficial:</strong> o resultado será gravado no seu histórico. Com
                85% ou mais e todas as aulas concluídas, o certificado é liberado.
              </span>
            </div>
            {isStaff && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsTestMode(true)}
                className="text-[11px] font-bold underline shrink-0"
              >
                Modo de Treino (equipe)
              </Button>
            )}
          </div>
        )}

        {/* STEP TIMELINE TRACKER */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs font-bold text-muted-foreground px-1">
            <span>Progresso da Avaliação Clínica</span>
            <span className="text-foreground font-mono">{progressPercent}% Concluído</span>
          </div>

          <div className="flex flex-wrap sm:grid sm:grid-cols-10 gap-1.5">
            {questions.map((q, idx) => {
              const isAnswered = answers[q.id] !== undefined;
              const isCurrent = idx === currentIdx;

              let style = "bg-muted text-muted-foreground border-transparent";
              if (isCurrent) {
                style =
                  "bg-primary text-primary-foreground font-black ring-2 ring-primary/40 shadow-md shadow-primary/20 scale-105";
              } else if (isAnswered) {
                style = "bg-emerald-500 text-white font-bold border-emerald-600";
              }

              return (
                <button
                  key={q.id || idx}
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Ir para o cenário ${idx + 1}${isAnswered ? " (respondido)" : ""}`}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`h-7 sm:h-8 flex-1 min-w-[28px] sm:min-w-0 rounded-xl text-xs flex items-center justify-center transition-all duration-200 ${style}`}
                >
                  {isAnswered && !isCurrent ? "✓" : idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* SCENARIO BRIEFING & DECISION MATRIX */}
        {activeQuestion && (
          <div className="space-y-4 sm:space-y-6">
            {/* Ocorrência / Chamado APH Card */}
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-primary/20 bg-gradient-to-b from-card via-card/90 to-background p-4 sm:p-8 shadow-xl">
              <div className="absolute top-0 right-0 p-4 opacity-10 hidden sm:block">
                <Siren className="size-32 text-primary" />
              </div>

              <div className="relative space-y-3 sm:space-y-4">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-[#E53935]/15 border border-[#E53935]/30 text-[#E53935] text-[10px] sm:text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="size-3 sm:size-3.5" /> Chamado de Emergência
                  </span>
                  {activeQuestion.category && (
                    <span className="px-2.5 py-0.5 sm:py-1 rounded-full bg-muted text-muted-foreground text-[10px] sm:text-[11px] font-bold">
                      {activeQuestion.category}
                    </span>
                  )}
                  {activeQuestion.difficulty && (
                    <span className="px-2 py-0.5 sm:py-1 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold uppercase">
                      {activeQuestion.difficulty}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <span className="text-[10px] sm:text-xs font-black text-muted-foreground/80 uppercase tracking-widest block">
                    Cenário Prático #{currentIdx + 1}
                  </span>
                  <p className="text-sm sm:text-lg font-bold text-foreground leading-relaxed break-words">
                    {activeQuestion.prompt}
                  </p>
                </div>
              </div>
            </div>

            {/* Decision Options Matrix */}
            <div className="space-y-2.5 sm:space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] sm:text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
                  Selecione a Conduta Técnica:
                </span>
                <span className="text-[11px] text-muted-foreground font-medium hidden sm:inline">
                  Dica: Toque na opção desejada para selecionar.
                </span>
              </div>

              <div className="grid gap-2.5 sm:gap-3">
                {activeQuestion.options.map((option: string, idx: number) => {
                  const isSelected = chosenOption === idx;
                  const letter = String.fromCharCode(65 + idx);

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(idx)}
                      className={`group relative w-full text-left p-3.5 sm:p-5 rounded-2xl border transition-all duration-200 flex gap-3 sm:gap-4 items-center ${
                        isSelected
                          ? "border-primary bg-primary/10 text-foreground font-bold shadow-md shadow-primary/10 ring-2 ring-primary/30 sm:translate-x-1"
                          : "border-border/80 bg-card hover:bg-muted/40 hover:border-primary/40 text-foreground/90"
                      }`}
                    >
                      <span
                        className={`grid size-7 sm:size-9 shrink-0 place-items-center rounded-xl font-black text-xs sm:text-sm uppercase transition-all duration-200 ${
                          isSelected
                            ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                            : "bg-muted/80 group-hover:bg-primary/20 group-hover:text-primary text-muted-foreground"
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-xs sm:text-base leading-relaxed flex-1 break-words">
                        {option}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="size-4 sm:size-5 text-primary shrink-0 animate-in zoom-in-50 duration-200" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Controls footer */}
        <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 pt-4 sm:pt-6 border-t border-border mt-6 sm:mt-8">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={currentIdx === 0}
            className="rounded-full px-5 font-bold w-full sm:w-auto"
          >
            <ChevronLeft className="size-4 mr-1" /> Anterior
          </Button>

          {currentIdx === questions.length - 1 ? (
            <Button
              onClick={handleSubmit}
              loading={isSubmitting}
              loadingText="Enviando..."
              disabled={Object.keys(answers).length < questions.length}
              className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-black px-6 sm:px-8 py-5 sm:py-6 text-xs sm:text-sm shadow-lg shadow-primary/20 w-full sm:w-auto"
            >
              🏆 Concluir Avaliação Clínica
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={chosenOption === undefined}
              className="rounded-full px-6 font-bold w-full sm:w-auto"
            >
              Próximo Cenário <ChevronRight className="size-4 ml-1" />
            </Button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
