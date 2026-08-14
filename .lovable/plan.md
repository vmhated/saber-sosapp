# Redesign do Dashboard do Aluno - S.O.S Saber

## 1. Arquitetura da Informação e Hierarquia
O redesenho seguirá uma hierarquia de prioridade decrescente para guiar o aluno:
1. **Hero de Boas-Vindas**: Saudação personalizada + mini-avatar + XP/Nível.
2. **Ação Principal (Continuar Aprendendo)**: Card de alta visibilidade com progresso detalhado da aula atual.
3. **Próximo Passo Inteligente**: Sugestão dinâmica baseada no estado (ex: "Faça o simulado" ou "Leia o PDF").
4. **Visão Geral (Bento Grid)**: Métricas de progresso, desempenho em simulados e conquistas recentes.
5. **Jornada de Aprendizado**: Lista visual dos módulos com status claros (Concluído, Em andamento, Bloqueado).
6. **Conteúdo Contextual**: Dica do dia e revisão recomendada.
7. **Social e Certificados**: Seção de conquistas e certificados conquistados.

## 2. Componentes
### Reutilizados/Refatorados:
- `useLearningPath`: Estendido para incluir lógica de XP e próximos passos inteligentes.
- `Dica do Dia`: Redesenhada para estilo premium.
- `Barra de Busca`: Integrada de forma mais orgânica.

### Novos Componentes:
- `GamificationCard`: Exibe Nível e barra de XP.
- `SmartNextStep`: Componente lógico para recomendações.
- `AchievementBadge`: Componente visual para conquistas.
- `StatsGrid`: Grid de estatísticas rápidas com ícones premium.
- `CertificateCard`: Visualização em miniatura do certificado.

## 3. Dados
### Existentes:
- Perfil (nome, avatar, cidade).
- Módulos e aulas (progresso, conclusão).
- Simulados (notas, tentativas).
- Dicas.
- Certificados.

### A adicionar (Via Migração):
- `profiles`: Colunas `xp` e `level`.
- `user_achievements`: Tabela para armazenar medalhas e conquistas.

## 4. Conflitos e Considerações
- O sistema de níveis será calculado inicialmente no frontend para agilidade, mas o backend (Supabase) manterá a verdade absoluta via triggers (futuro).
- A navegação mobile deve ser preservada, garantindo que o "Central S.O.S" continue acessível.
