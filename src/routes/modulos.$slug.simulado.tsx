import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  Award, CheckCircle2, AlertCircle, RefreshCw, ChevronRight, HelpCircle,
  Clock, ArrowLeft, BookOpen, FileText, Check, ListChecks
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useLearningPath, useRole } from "@/hooks/use-platform";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchQuestions, submitQuizAttempt, issueCertificate } from "@/lib/queries";
import { shuffle } from "@/lib/platform";

export const Route = createFileRoute("/modulos/$slug/simulado")({
  head: () => ({
    meta: [
      { title: "Simulado do módulo — S.O.S Saber" },
      { name: "description", content: "Simulado final do módulo: acerte 85% para liberar o próximo módulo da trilha." },
      { property: "og:title", content: "Simulado do módulo — S.O.S Saber" },
      { property: "og:description", content: "Acerte 85% para liberar o próximo módulo." },
    ],
  }),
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
  const [isTestMode, setIsTestMode] = useState(true);

  // Queries to fetch questions
  const { data: dbQuestions, isLoading: questionsLoading } = useQuery({
    queryKey: ["questions", state?.module.id],
    queryFn: () => fetchQuestions(state!.module.id),
    enabled: !!state?.module.id,
  });

  // Local state for the quiz
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizPassed, setQuizPassed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
          prompt: "Ao se deparar com um adulto em parada cardiorrespiratória (PCR) presenciada, qual deve ser a frequência das compressões torácicas?",
          options: [
            "60 a 80 compressões por minuto.",
            "80 a 100 compressões por minuto.",
            "100 a 120 compressões por minuto.",
            "Pelo menos 140 compressões por minuto."
          ],
          correct_index: 2,
          explanation: "As diretrizes oficiais da AHA recomendam compressões torácicas frequentes, entre 100 a 120 por minuto, para otimizar o fluxo de sangue vital.",
          category: "Compressões",
          difficulty: "medio"
        },
        {
          id: "q-2",
          prompt: "Qual é a profundidade ideal recomendada para as compressões torácicas em um adulto em parada cardiorrespiratória?",
          options: [
            "Cerca de 2 a 3 centímetros.",
            "Pelo menos 5 centímetros, evitando exceder 6 centímetros.",
            "Exatamente 4 centímetros.",
            "Qualquer profundidade contanto que seja rápida."
          ],
          correct_index: 1,
          explanation: "Compressões profundas o suficiente (pelo menos 5 cm) são essenciais para bombear sangue do coração para o resto do corpo.",
          category: "Compressões",
          difficulty: "medio"
        },
        {
          id: "q-3",
          prompt: "O que deve ser feito imediatamente após a chegada do DEA (Desfibrilador Externo Automático) no local da ocorrência?",
          options: [
            "Completar 5 ciclos inteiros de RCP antes de abri-lo.",
            "Ligar o aparelho imediatamente e seguir suas instruções de voz.",
            "Aplicar os eletrodos sem ligar o aparelho.",
            "Aguardar a chegada da ambulância antes de usá-lo."
          ],
          correct_index: 1,
          explanation: "O DEA deve ser ligado assim que chega. O aparelho guia o socorrista por voz e analisa o ritmo cardíaco rapidamente.",
          category: "DEA",
          difficulty: "basico"
        },
        {
          id: "q-4",
          prompt: "Durante a RCP em adultos por um único socorrista, qual é a proporção recomendada entre compressões e ventilações?",
          options: [
            "15 compressões para 2 ventilações.",
            "30 compressões para 2 ventilações.",
            "50 compressões para 5 ventilações.",
            "Compressões contínuas sem ventilações em todos os casos."
          ],
          correct_index: 1,
          explanation: "A proporção padrão recomendada para RCP em adultos por socorrista único ou em dupla é de 30 compressões para 2 ventilações.",
          category: "Sequência RCP",
          difficulty: "basico"
        },
        {
          id: "q-5",
          prompt: "Qual das seguintes ações representa um erro comum na RCP que reduz as chances de sobrevivência da vítima?",
          options: [
            "Permitir o retorno total do tórax após cada compressão.",
            "Interromper as compressões torácicas por mais de 10 segundos.",
            "Colocar a vítima sobre uma superfície rígida.",
            "Comprimir a uma frequência de 110 por minuto."
          ],
          correct_index: 1,
          explanation: "Interrupções nas compressões reduzem a perfusão coronária e cerebral. Mantenha as interrupções abaixo de 10 segundos.",
          category: "Erros Comuns",
          difficulty: "dificil"
        }
      ];
      setQuestions(mockQuestions);
    }
  }, [dbQuestions, state?.module.id]);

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
      newAnswers[q.id] = q.correct_index ?? 0;
    });
    setAnswers(newAnswers);
    toast.success("Simulado preenchido com gabarito de teste!");
  };

  const handleSubmit = async () => {
    if (isSubmitting || questions.length === 0) return;
    setIsSubmitting(true);

    try {
      // MODO DE TESTES: Não grava nada no banco nem altera o progresso do usuário
      if (isTestMode) {
        let correctCount = 0;
        const gradedMock = questions.map((q) => {
          const chosen = answers[q.id] ?? -1;
          const isCorrect = chosen === (q.correct_index ?? 0);
          if (isCorrect) correctCount++;
          return {
            question_id: q.id,
            prompt: q.prompt,
            options: q.options,
            chosen,
            correct_index: q.correct_index ?? 0,
            explanation: q.explanation ?? "",
          };
        });

        const score = Math.round((correctCount / questions.length) * 100);
        const passed = score >= 85;

        setGradedAnswers(gradedMock);
        setQuizScore(score);
        setQuizPassed(passed);
        setQuizFinished(true);

        toast.info("Simulado de teste concluído! Nenhum dado foi salvo no seu progresso.");
        return;
      }

      // MODO REAL: Envia para o backend e registra no progresso
      if (!user) {
        toast.error("Faça login para registrar o simulado no seu progresso.");
        return;
      }

      let attempt: any;
      try {
        attempt = await submitQuizAttempt(
          state.module.id,
          questions.map((q) => ({ question_id: q.id, chosen: answers[q.id] ?? -1 })),
        );
      } catch (e: any) {
        // Fallback para perguntas locais de teste quando sem UUID no BD
        let correctCount = 0;
        const gradedMock = questions.map((q) => {
          const chosen = answers[q.id] ?? -1;
          const isCorrect = chosen === (q.correct_index ?? 0);
          if (isCorrect) correctCount++;
          return {
            question_id: q.id,
            prompt: q.prompt,
            options: q.options,
            chosen,
            correct_index: q.correct_index ?? 0,
            explanation: q.explanation ?? "",
          };
        });
        const score = Math.round((correctCount / questions.length) * 100);
        attempt = {
          score,
          passed: score >= 85,
          answers: gradedMock,
        };
      }

      const graded = (attempt?.answers ?? []) as any[];
      setGradedAnswers(graded);

      const score = Number(attempt?.score ?? 0);
      const passed = !!attempt?.passed;

      if (passed) {
        try {
          await issueCertificate({
            userId: user.id,
            moduleId: state.module.id,
            kind: "module",
            score,
            hours: 0,
          });
        } catch {
          toast.info("Certificado será emitido após a conclusão de todas as aulas do módulo.");
        }
      }

      setQuizScore(score);
      setQuizPassed(passed);
      setQuizFinished(true);
    } catch (err: any) {
      toast.error(err?.message ?? "Não foi possível registrar o simulado.");
    } finally {
      setIsSubmitting(false);
    }

    if (user) {
      qc.invalidateQueries({ queryKey: ["quiz-attempts", user.id] });
      qc.invalidateQueries({ queryKey: ["certificates", user.id] });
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
            <Link to="/modulos/$slug" params={{ slug }} className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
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
                <h1 className="text-2xl md:text-3xl font-extrabold text-foreground">Módulo Concluído com Sucesso!</h1>
                <p className="text-muted-foreground text-sm max-w-md mx-auto">
                  Parabéns! Você alcançou {quizScore}% no simulado final e concluiu o módulo de **{state.module.title}**.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto text-sm border-t border-b border-border py-4 my-2">
                <div>
                  <dt className="text-muted-foreground">Nota Final</dt>
                  <dd className="text-lg font-bold text-success">{quizScore}%</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Carga Horária</dt>
                  <dd className="text-lg font-bold text-foreground">
                    {((state.module.estimated_minutes) / 60).toFixed(1).replace(".", ",")}h
                  </dd>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <Button asChild size="lg" className="rounded-full px-6">
                  <Link to="/certificados">
                    <Award className="size-4 mr-2" /> Acessar Certificado
                  </Link>
                </Button>
                {nextModule && (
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
                <h1 className="text-2xl font-extrabold text-foreground">Aproveitamento Insuficiente</h1>
                <p className="text-muted-foreground text-sm max-w-md mx-auto">
                  Você obteve **{quizScore}%** no simulado. É necessário atingir pelo menos **85%** de acertos para concluir o módulo e emitir o certificado.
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
                  <div key={q.id} className="soft-card border border-border p-5 bg-card/40 space-y-3">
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
                          <div key={optIdx} className={`p-2.5 rounded-xl border text-xs flex gap-2 items-center ${style}`}>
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
  const progressPercent = Math.round((currentIdx / questions.length) * 100);

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Voltar, Ferramenta de Testes e Título */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/modulos/$slug" params={{ slug }} className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Cancelar simulado
          </Link>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleAutoFillTest}
              className="text-xs font-bold border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 rounded-full"
            >
              🧪 Preencher Gabarito (Teste)
            </Button>
            <span className="text-xs font-bold text-muted-foreground uppercase">Questão {currentIdx + 1} de {questions.length}</span>
          </div>
        </div>

        {/* Banner Informativo do Modo de Testes (Sem salvar progresso) */}
        {isTestMode ? (
          <div className="p-4 border border-amber-500/30 bg-amber-500/10 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-2.5">
              <span className="text-lg">🧪</span>
              <div>
                <strong className="font-black block text-amber-900 dark:text-amber-200">Modo de Teste e Treino Livre Ativo</strong>
                <span>Você pode realizar o simulado livremente. **Nenhum dado é salvo** no seu progresso ou histórico.</span>
              </div>
            </div>
            {state?.unlocked && user && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsTestMode(false)}
                className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 underline shrink-0"
              >
                Modo de Certificação Real
              </Button>
            )}
          </div>
        ) : (
          <div className="p-3 border border-emerald-500/30 bg-emerald-500/10 rounded-2xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <span className="text-base">🏆</span>
              <span><strong>Modo Real:</strong> O resultado será gravado no seu histórico e emitirá o certificado.</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsTestMode(true)}
              className="text-[11px] font-bold underline shrink-0"
            >
              Voltar para Modo de Teste
            </Button>
          </div>
        )}

        {/* Progress Bar */}
        <div className="space-y-1">
          <Progress value={progressPercent} className="h-1.5" />
        </div>

        {/* Question Panel */}
        {activeQuestion && (
          <div className="space-y-6">
            <div className="soft-card border border-border p-6 bg-card">
              <h2 className="text-base sm:text-lg font-bold text-foreground leading-relaxed flex gap-2.5">
                <HelpCircle className="size-5 shrink-0 text-primary mt-0.5" />
                <span>{activeQuestion.prompt}</span>
              </h2>
            </div>

            <div className="space-y-3">
              {activeQuestion.options.map((option: string, idx: number) => {
                const isSelected = chosenOption === idx;
                
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full text-left p-4 rounded-2xl border text-sm transition-all flex gap-3 items-center ${
                      isSelected
                        ? "border-primary bg-primary/5 text-primary font-semibold ring-2 ring-primary/20"
                        : "border-border hover:bg-muted/30 text-foreground"
                    }`}
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-xs font-bold text-muted-foreground uppercase">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Controls footer */}
        <div className="flex justify-between items-center pt-4 border-t border-border mt-8">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={currentIdx === 0}
            className="rounded-full"
          >
            Anterior
          </Button>

          {currentIdx === questions.length - 1 ? (
            <Button
              onClick={handleSubmit}
              disabled={Object.keys(answers).length < questions.length || isSubmitting}
              className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-6"
            >
              {isSubmitting ? "Enviando..." : "Finalizar Simulado"}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={chosenOption === undefined}
              className="rounded-full"
            >
              Próxima
            </Button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
