# SIGP São Paulo Roleplay — 1.0.0-rc.1
Sistema independente para RP. Não possui integração automática com Roblox/Greenville. Registros são declarados pelos policiais.

## Publicação
Faça backup do repositório e do Supabase. Extraia o ZIP e copie os arquivos para a raiz do repositório existente, preservando as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no Vercel. Não publique chaves service_role. Não execute reset do banco. O projeto pressupõe as tabelas, funções e políticas já instaladas.

## Validação obrigatória
- Execute npm install e npm run build ou confira o deploy no Vercel.
- Teste início e fim do serviço, inclusive falha de rede e duas abas. Confirme status FINALIZADO e duração calculada pelo trigger do banco.
- Teste cadastro de chamado com estabelecimento selecionado, classificação, despacho, encerramento, confirmação e mapa de calor.
- Teste relatório vinculado, revisão e permissões com conta comum e administração.
- Teste alteração de cidadão e comunicado, inclusive tentativa sem permissão.
- Confira RLS e funções diretamente no Supabase. O ZIP não contém o estado real do banco.

## Limitações e decisões
Código Penal permanece sem artigos oficiais; autuações locais foram desativadas, sem apagar dados antigos do navegador. Patentes usam níveis 1, 2, 4, 5 já conhecidos; nível 3 não foi inventado. Coordenadas são aproximadas, provenientes do mapa wiki, e não GPS. Chamados com local livre não recebem coordenadas automaticamente. A atribuição CAD continua pelo comando; autoatribuição e encerramento administrativo de turnos exigem funções de banco adicionais e não foram habilitados. Não há migração SQL obrigatória para esta revisão, desde que as funções e colunas anteriores estejam instaladas. O build completo não foi executado neste ambiente por falta das dependências npm em cache. A versão é candidata a lançamento, não certificada para produção.
