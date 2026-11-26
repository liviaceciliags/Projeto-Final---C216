# Plano incremental da Feira da Terra

## Requisitos e origem

O PDF é a referência de avaliação. Os arquivos das aulas orientam a implementação; comandos de exemplo e instruções de entrega nos materiais não são autorizações automáticas para publicar, enviar mensagens ou entregar atividades em nome do aluno.

| Origem | Requisito | Evidência esperada |
| --- | --- | --- |
| PDF | Domínio original e fluxo completo | Produtor anuncia, cliente compra, entrega ou retirada |
| PDF e aulas | FastAPI em camadas | Rotas → serviços → repositórios; schemas e models separados |
| PDF e aulas | PostgreSQL, SQLAlchemy, Alembic | Migrações versionadas e volume persistente |
| PDF e aulas | React, JavaScript, Vite, Tailwind | Formulários, listagens e estados de carregamento/erro/sucesso |
| PDF | CRUD completo pela interface | Criação, edição, consulta e exclusão de produtos |
| PDF e aulas | Poetry, Ruff, Biome, Makefile | Dependências travadas e comandos reproduzíveis |
| PDF | Pytest, Vitest/Testing Library e Playwright | Regras, autorização, componentes e fluxo persistido |
| PDF | Docker Compose e CI | Stack integrada e GitHub Actions |
| Usuária | Cadastro, login, perfis e segurança | Cliente, produtor, entregador e administrador |
| Usuária | Branch por funcionalidade | Branches abaixo integradas em projeto-final |
| Usuária | Design do Figma | Interface responsiva, a conferir com acesso à referência |
| PDF | Entrega | PR projeto-final → main aberto, CI aprovado e vídeo autoral |

## Incrementos

Cada incremento deve ser implementado, testado e commitado antes do próximo. Os commits representam mudanças reais, sem datas retroativas nem divisão artificial de uma implementação pronta.

1. `docs/plano-do-projeto`: escopo, arquitetura, convenções e critérios de aceite.
2. `build/base-do-projeto`: FastAPI, configuração, Poetry, Makefile e testes de saúde/CORS.
3. `feat/autenticacao-perfis`: cadastro, login, logout, sessão revogável e perfil; admin somente por comando local.
4. `feat/catalogo-produtos`: CRUD do produtor, busca pública por nome/categoria/região e modalidade de entrega.
5. `feat/pedidos-entregas`: compra, estoque transacional, estados de pedido e atribuição de entregador.
6. `feat/administracao`: suspensão de contas e moderação de anúncios com autorização no servidor.
7. `feat/interface-marketplace`: telas React integradas, acessíveis e responsivas; testes de componentes.
8. `ci/integracao-fullstack`: Docker Compose, migrações, E2E isolado e GitHub Actions.
9. `docs/guia-de-entrega`: reprodução, evidências de verificação e roteiro de vídeo.
10. `feat/fotos-produtos-perfis`: foto anexada ou capturada, capa do anúncio e avatar.
11. `feat/formas-pagamento`: cartão, Pix e dinheiro declarados pelo produtor.
12. `feat/avaliacoes-compras`: avaliação verificada por pedido concluído e consulta pública.
13. `feat/historico-produtor`: identificação privada de produtores com compras concluídas.
14. `feat/validade-produtos`: datas reais de colheita/coleta e validade, ocultação de vencidos e preservação de anúncios legados.
15. `feat/central-notificacoes`: central privada e persistente para pedidos, entregas e disponibilidade, com leitura e testes entre os perfis.
13. `test/incrementos-marketplace`: E2E dos incrementos e preservação de dados nas migrações.

## Escopo do MVP

O nome provisório é Feira da Terra. O visitante navega sem conta. No cadastro escolhe cliente, produtor ou entregador; nunca administrador. Cada conta tem um papel. Produtores informam cidade/UF, local de retirada e disponibilidade de entrega em seus produtos. Clientes compram um produto por pedido, escolhendo quantidade e modalidade. O preço final vem do servidor. Pagamento é combinado com o produtor, sem integração bancária ou armazenamento de cartão.

O produtor confirma e prepara o pedido. Na retirada ele o conclui; na entrega um entregador da mesma cidade/UF assume e conclui o transporte. Pedidos guardam o nome/preço do produto e endereços da compra para preservar o histórico. Produtos com histórico são desativados, não removem pedidos. Cancelamento antes da preparação devolve estoque uma única vez.

Fora deste MVP: carrinho com vários produtores, pagamento eletrônico, geolocalização, chat e recuperação por e-mail. Em incremento solicitado pela usuária, foram incluídos fotos de produtos/perfis, avaliações de compras concluídas e pagamentos aceitos pelo produtor. Produtos sem foto mantêm as ilustrações locais por categoria.

## Modelo de dados planejado

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : possui
    USERS ||--o{ PRODUCTS : anuncia
    USERS ||--o{ ORDERS : compra
    PRODUCTS ||--o{ ORDERS : origina
    USERS ||--o{ ORDERS : entrega
    USERS ||--o{ PRODUCER_PAYMENT_METHODS : aceita
    ORDERS ||--o| REVIEWS : recebe
```

`users`: identificação, e-mail único normalizado, hash de senha, papel, cidade/UF, biografia e ativo. `sessions`: hash do token aleatório, usuário, expiração. `products`: produtor, nome, descrição, categoria, preço decimal, unidade, estoque inteiro, região, retirada, entrega e ativo. `orders`: cliente, produtor, produto, entregador opcional, quantidade, preço e nome congelados, modalidade, endereço, estado e datas.

Restrições no banco: chaves estrangeiras, e-mail único, papéis/estados permitidos, preço positivo, quantidade positiva e estoque não negativo. Atualização de estoque deve ser atômica. Permissões dependem do usuário autenticado e da propriedade do recurso, nunca de um ID de usuário enviado pelo cliente.

Incrementos: `users` e `products` recebem foto binária opcional com versão, carregada separadamente. `producer_payment_methods` usa chave composta de produtor e método, restrito a `card`, `pix` e `cash`. `reviews` usa o pedido como chave primária/estrangeira, nota entre 1 e 5, comentário e data; cliente e produto são obtidos do pedido. Migrações incrementais preservam os registros existentes. Fotos são validadas e recodificadas; avaliações exigem propriedade da compra e estado concluído no servidor.

`products.harvested_on` e `expires_on` usam DATE, com restrição de ordem no banco e validação de colheita não futura na API. São nulos apenas para anúncios legados pendentes; novos cadastros e edições exigem ambos. O estado de validade é calculado no fuso de Brasília, sem depender de um processo agendado. `notifications` contém destinatário, chave de evento, título, mensagem, caminho interno, leitura e data. A chave única por destinatário/evento impede duplicação, inclusive em consultas simultâneas. Eventos de pedido são gravados na mesma transação da mudança de estado. Consultas e alterações de leitura filtram pelo usuário autenticado.

## Segurança e convenções

- Python: `snake_case`, classes `PascalCase`, tipos em funções públicas. JavaScript: `camelCase`, componentes `PascalCase`.
- Commits: `tipo(escopo): verbo e mudança`, com `feat`, `fix`, `test`, `docs`, `build`, `ci`, `refactor` ou `chore`.
- Rotas traduzem HTTP; serviços decidem regras; repositórios consultam/persistem. Transações de compra abrangem estoque e pedido.
- Senhas com Argon2; sessões aleatórias com expiração, revogação e apenas hash no banco. Cookies HttpOnly/SameSite, Secure em HTTPS; origem validada nas mutações do navegador e cabeçalho anti-CSRF obrigatório.
- Sem segredos no Git, sem senha padrão de administrador, sem dados pessoais nos logs. CORS com origens explícitas.
- Controles de propriedade, papel, suspensão de conta e estoque devem ter testes negativos.
- Produção exige HTTPS, limites no proxy, backups e validação operacional; o Compose destina-se à avaliação local.

Referências técnicas: [FastAPI — segurança](https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/) e [OWASP — sessões](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

## Critério de conclusão

Executar lint/formatação, testes unitários e de integração, build, Compose com PostgreSQL e E2E sem mocks. Registrar o que passou e o que ficou bloqueado. Verificar persistência ao recarregar a página e reiniciar os serviços. Revisar a implementação e explicar decisões antes da gravação de 5–10 minutos pelo aluno. Somente marcar CI remoto aprovado após observar os Checks no GitHub.
