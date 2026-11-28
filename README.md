# Feira da Terra

Marketplace de agricultura local desenvolvido para a disciplina C216 — Sistemas Distribuídos (2026.2), do Instituto Nacional de Telecomunicações (Inatel). O objetivo é aproximar produtores rurais de consumidores da região, facilitar a comercialização de alimentos frescos e incentivar a agricultura local. Produtores anunciam alimentos, clientes compram com retirada ou entrega, e entregadores acompanham o transporte na mesma cidade. 
A versão final do projeto está disponível na branch [`projeto-final`](https://github.com/liviaceciliags/Projeto-Final---C216).

## Vídeo demonstrativo

**Link do vídeo:** [Feira da Terra - YouTube](https://youtu.be/Px5EcewQtMY)

O vídeo apresenta o objetivo do projeto, a arquitetura, a execução com Docker Compose, as principais funcionalidades, a persistência dos dados e os testes automatizados.

## Funcionalidades

| Perfil | Funcionalidades |
| --- | --- |
| Visitante | Catálogo público, busca por nome/cidade, categorias e filtro de entrega |
| Cliente | Cadastro, login, foto de perfil, compra, acompanhamento e cancelamento antes do preparo, avaliações, histórico de compras por produtor e notificações |
| Produtor | Perfil com foto e pagamentos aceitos, CRUD de anúncios com foto, estoque, datas de colheita e validade, confirmação/preparo, conclusão de retirada e notificações |
| Entregador | Perfil, entregas prontas na sua cidade/UF, atribuição, conclusão e notificações |
| Administrador | Consulta, suspensão/reativação de contas e moderação de anúncios |

Cada pedido contém um produto e uma quantidade. Na entrega, a cidade/UF do cliente deve coincidir com a do produto. O produtor informa se aceita cartão, Pix e/ou dinheiro; o pagamento é combinado diretamente com ele. O local de retirada é público; o endereço do cliente fica restrito aos envolvidos no pedido e ao administrador. Anúncios com foto usam a imagem enviada como capa; os demais mantêm a ilustração da categoria.

## Fotos, avaliações e pagamentos aceitos

- Em **Novo produto** ou **Editar produto**, escolha **Anexar foto** ou **Tirar foto**. Confira a prévia e salve. A foto aparece na feira, na lista do produtor e no detalhe do anúncio. É possível substituí-la, removê-la ou desfazer a seleção antes de salvar.
- Em **Meu perfil**, todos os papéis podem adicionar/remover a foto de perfil. Ela é pública e aparece também no anúncio do produtor e nas avaliações do cliente.
- A câmera só é solicitada ao clicar em **Tirar foto**, depende de permissão e de contexto seguro (HTTPS ou localhost). O navegador deve ter câmera disponível; em navegadores compatíveis sem acesso direto, o seletor nativo oferece a captura. Sempre é possível anexar um arquivo. A conexão local continua restrita ao computador; acesso pelo celular exige configurar hospedagem HTTPS e origens explicitamente.
- Fotos aceitas: JPEG, PNG ou WebP estático, até 8 MB e 32 megapixels. A API valida o conteúdo, corrige orientação, redimensiona para até 1600 pixels e recodifica em JPEG sem metadados EXIF/GPS. O PostgreSQL armazena uma foto por produto/perfil; substituir/remover não acumula arquivos antigos. As imagens não são carregadas nas consultas de listagem.
- Se os dados do formulário forem salvos e o envio da foto falhar, a tela informa o ocorrido e permite tentar novamente sem duplicar o produto.
- Em **Meu perfil**, o produtor marca **Cartão**, **Pix** e/ou **Dinheiro**. A seleção aparece em todos os seus anúncios. Sem seleção, o cliente é orientado a combinar com o produtor. Nenhum dado de cartão ou chave Pix é solicitado.
- Em **Meus pedidos**, o cliente pode **Avaliar compra** após o pedido chegar a **Concluído**. Uma nota inteira de 1 a 5 e um comentário opcional de até 1000 caracteres ficam vinculados à compra. Há uma avaliação por pedido, protegida também por chave primária no banco. Não é possível avaliar compra de outra pessoa, cancelada ou ainda em andamento.
- A feira mostra média e quantidade de avaliações. O detalhe do produto lista comentários paginados, nota, primeiro nome e foto do cliente, identificando a compra verificada. E-mail, endereço e identificador do cliente não são publicados. Avaliações publicadas não possuem edição neste incremento.

As migrações `004`–`008` acrescentam fotos, pagamentos aceitos, avaliações, datas dos produtos e notificações, sem apagar os cadastros, anúncios e pedidos existentes. Para atualizar uma instalação, execute `docker compose up --build -d --wait`; não remova o volume PostgreSQL.

## Histórico, validade e notificações

- O cliente vê **Você já comprou deste produtor** na feira e no anúncio quando possui pelo menos um pedido concluído daquele produtor. Pedidos cancelados ou em andamento não contam. A informação é privada: visitantes e outras contas não recebem o histórico do cliente.
- O produtor informa **Data de colheita/coleta** e **Data de validade** ao criar ou editar um anúncio. A colheita não pode estar no futuro e a validade não pode preceder a colheita. O produto fica disponível até o fim da validade no fuso **America/Sao_Paulo**; a API impede novas compras a partir do dia seguinte.
- Produtos vencidos saem da vitrine e da consulta pública, mas continuam na área do produtor com aviso. Pedidos existentes e seu histórico são preservados. Para uma nova colheita, cadastre um novo anúncio com suas datas reais.
- **Anúncios cadastrados antes deste incremento ficam fora da vitrine até o produtor preencher as datas.** Nenhuma data é inventada pela migração. Abra **Meus produtos → Editar** para completá-las.
- O sino abre a central privada de **Notificações**. Cliente e produtor recebem as mudanças do pedido; o entregador recebe as mudanças das entregas assumidas. Entregadores ativos na mesma cidade/UF também recebem aviso quando um pedido fica pronto para entrega.
- A central inclui avisos de vencimento, de datas pendentes para o produtor e de mudanças de disponibilidade de anúncios. Clientes e entregadores envolvidos em pedidos em andamento também são avisados quando o produto vence. Os avisos ficam persistidos, podem ser marcados individualmente ou todos como lidos e não se repetem a cada consulta.
- Com a conta aberta, as notificações são consultadas a cada 30 segundos e ao retornar à janela. Os avisos de vencimento e de datas pendentes são gerados na próxima consulta da conta, inclusive após um período offline. A retirada de produtos vencidos da vitrine e o bloqueio de compra independem dessa consulta. Este recurso é interno ao site; não envia e-mails ou notificações push.

## Tecnologias e organização

Backend: Python, FastAPI, Pydantic, SQLAlchemy 2, Psycopg, PostgreSQL 17, Alembic, Poetry, Ruff e Pytest. Frontend: React em JavaScript, Vite, Tailwind CSS, React Router, Biome, Vitest, Testing Library e Playwright. Infraestrutura: Docker Compose, Nginx e GitHub Actions.

```text
backend/
  app/api/routes/    HTTP, dependências e permissões
  app/schemas/       validação e serialização
  app/services/      regras de negócio e transações
  app/repositories/  consultas e persistência
  app/models/        entidades SQLAlchemy
  app/core/          configuração, segurança e erros
  app/database.py    engine e ciclo de vida das sessões
  alembic/           migrações versionadas
  tests/             testes unitários e de integração
frontend/
  src/components/    componentes compartilhados
  src/context/       usuário autenticado
  src/hooks/         carregamento e atualização de dados
  src/pages/         telas dos fluxos
  src/services/      cliente HTTP
  src/lib/           formatação e ações de pedidos
  tests/             Vitest e Playwright
scripts/e2e.mjs      stack de teste isolada
.github/workflows/ci.yml
```

Rotas chamam serviços, que aplicam regras e usam repositórios. A exclusão de anúncio é lógica e preserva pedidos. Cada pedido guarda nome, preço, unidade, região e endereços da compra. Preços usam `Decimal`/`NUMERIC`; o servidor calcula o total e controla o estoque.

## Executar com Docker

Pré-requisitos: Git, Docker Desktop com mecanismo Linux funcionando (WSL 2 no Windows) e Docker Compose v2. Make é opcional. A execução via Docker não exige Python ou Node no computador.

```bash
git switch projeto-final
```

Na primeira execução, copie o exemplo. No PowerShell:

```powershell
Copy-Item .env.example .env
```

No Linux/macOS: `cp .env.example .env`. Revise `.env` e execute:

```bash
docker compose up --build -d --wait
docker compose ps
```

Equivalente: `make up-build`. A API espera o PostgreSQL saudável e aplica `alembic upgrade head` automaticamente antes de iniciar. O frontend aguarda a API.

- Interface: [http://localhost:5173](http://localhost:5173).
- Documentação da API: [http://localhost:8000/docs](http://localhost:8000/docs).
- Saúde: `/health`; conexão com banco: `/health/ready`.

O banco começa vazio. Cadastre um produtor e publique produtos; depois cadastre um cliente para comprar. Use janelas privadas ou navegadores separados para demonstrar os papéis simultaneamente. O administrador é criado somente por comando local:

```bash
docker compose exec api python -m app.cli create-admin --email admin@example.com --name "Administrador" --city "Santa Rita do Sapucaí" --state MG
```

A senha é solicitada sem exibição e precisa ter ao menos 12 caracteres. Não há senha administrativa padrão; contas existentes não são promovidas pelo comando.

## Configuração

| Variável | Uso / valor do exemplo |
| --- | --- |
| `POSTGRES_USER` | Usuário PostgreSQL: `feira` |
| `POSTGRES_PASSWORD` | Senha local de exemplo; substitua antes de usar dados reais |
| `POSTGRES_DB` | Banco: `feira` |
| `API_PORT` / `FRONTEND_PORT` | Portas publicadas: `8000` / `5173` |
| `VITE_API_URL` | URL pública da API no navegador: `http://localhost:8000`; requer rebuild ao mudar |
| `CORS_ORIGINS` | Origens exatas separadas por vírgulas; sem `*` |
| `COOKIE_SECURE` | `false` apenas em HTTP local; `true` para HTTPS |
| `SESSION_HOURS` | Validade da sessão: `12`, entre 1 e 168 horas |
| `DATABASE_URL` | Backend fora do Docker; no Compose é montada usando o host `db` |
| `TEST_DATABASE_URL` | PostgreSQL de teste para migrações/concorrência; nunca produção |
| `E2E_BASE_URL` | Interface para Playwright em stack existente; padrão `http://localhost:5173` |

No Compose de exemplo, use senha alfanumérica com `_` ou `-`; outros caracteres reservados exigem codificação na URL de conexão. `VITE_*` é público: nunca inclua segredos. Arquivos `.env`, ambientes e artefatos gerados estão ignorados pelo Git.

Frontend e API devem usar o mesmo hostname (ambos `localhost` ou ambos `127.0.0.1`), devido ao cookie SameSite. Ao trocar portas, ajuste `VITE_API_URL` e `CORS_ORIGINS`. No navegador, `localhost` é o computador; dentro da API o banco usa `db`. PostgreSQL não é publicado para fora da rede Compose.

## Manutenção e migrações

```bash
docker compose logs --tail 100
docker compose exec api alembic current
docker compose exec api alembic history
docker compose exec api alembic upgrade head
docker compose restart api
docker compose down
```

`down` preserva o volume de desenvolvimento; não acrescente `--volumes` se quiser manter os dados. Após mudar código ou variáveis do Vite, execute `docker compose up --build -d --wait` novamente.

Para criar uma migração, configure um PostgreSQL de desenvolvimento e, em `backend`, execute `poetry run alembic revision --autogenerate -m "descricao"`. Revise o arquivo, aplique `poetry run alembic upgrade head` e versione a alteração. Não altere migrações já aplicadas em ambiente compartilhado.

## Desenvolvimento e testes

Para ferramentas fora dos contêineres: Python 3.12/3.13, Poetry 2.4.1, Node.js 22.12+ e npm. Os lockfiles registram as versões resolvidas.

```bash
cd backend
poetry install
poetry run ruff check .
poetry run ruff format --check .
poetry run pytest
cd ../frontend
npm ci
npm run check
npm test
npm run build
npx playwright install chromium
cd ..
node scripts/e2e.mjs
```

O último comando (`make e2e`) usa exclusivamente o projeto Compose `feira-e2e`, API em 8001, frontend em 5174 e volume próprio. Exercita Chromium → React → FastAPI → PostgreSQL sem mocks; ao terminar, remove apenas os recursos desse projeto de teste. Não utilize esse nome para dados de desenvolvimento. Relatórios: `frontend/playwright-report`.

Testes comuns do backend usam SQLite em memória para isolamento. Com `TEST_DATABASE_URL`, testes adicionais verificam migrações reais, preservação dos dados anteriores e concorrência PostgreSQL em schema aleatório, removido ao final. O CI fornece o PostgreSQL; SQLite não é utilizado pela aplicação entregue.

Playwright cobre CRUD e fotos persistidos após recarregar, câmera com dispositivo simulado, pagamentos aceitos, compra/preparo/entrega, avaliações com sessões separadas, histórico privado de compras, notificações nos três perfis, vencimento de anúncios e layout mobile. Vitest/Testing Library cobrem carregamento, resultado vazio, conexão, login, cadastro, compra, fotos, pagamentos, avaliações, datas e leitura de notificações. Pytest inclui validade inclusiva, produtos legados, autorização dos avisos, deduplicação e migrações/concorrência em PostgreSQL real. A captura usa câmera simulada nos testes; nenhum teste acessa a câmera física do usuário.

| Make | Finalidade |
| --- | --- |
| `install` / `frontend-install` | Dependências |
| `test` / `frontend-test` | Testes backend/frontend |
| `lint` / `frontend-check` | Lint e formatação |
| `format` | Formata backend; frontend: `npm --prefix frontend run format` |
| `run` / `frontend-dev` | Servidores de desenvolvimento |
| `frontend-build` | Build de produção |
| `up-build` / `down` / `ps` / `logs` | Contêineres |
| `db-upgrade` / `db-current` | Migrações |
| `e2e` / `check-all` | E2E / todas as verificações |

Para API fora do Docker, copie `backend/.env.example` para `backend/.env` e configure um PostgreSQL acessível. Para desenvolver só a interface, mantenha a API ligada e use `npm --prefix frontend run dev`; se a porta 5173 estiver ocupada pelo Compose, pare apenas seu frontend com `docker compose stop frontend`.

## Segurança e limites

Senhas usam Argon2. Sessões têm tokens aleatórios, hash no banco, expiração e cookie HttpOnly/SameSite; logout revoga a sessão, e suspensão revoga todas as sessões da conta. Mutações exigem origem permitida quando presente e `X-Requested-With: FeiraDaTerra`, forçando preflight em requisições de outra origem. Isso complementa a autorização por papel e propriedade no servidor. Chamadas manuais também precisam desse cabeçalho.

Login/cadastro têm limite de 30 solicitações por IP/minuto em memória, adequado ao processo único do MVP. Múltiplas instâncias exigem limite compartilhado. Para operação comercial ainda são necessários HTTPS, backups, observabilidade, auditoria administrativa, política de privacidade e recuperação de senha. O Compose destina-se à avaliação local e publica portas somente no loopback.

Estoque e pedido são atualizados na mesma transação, com bloqueio e atualização condicional. Uma chave de idempotência evita duplicar compras repetidas. Cancelamento só é permitido antes do estado `ready` e restitui estoque uma vez. O entregador só assume pedidos prontos na sua região.

## Histórico e entrega acadêmica

O projeto foi desenvolvido incrementalmente, com versionamento Git, commits progressivos e integração das funcionalidades na branch `projeto-final`. Consulte o [guia de contribuição](CONTRIBUTING.md), o [plano](docs/PLANO.md), o [design](docs/DESIGN.md) e o [roteiro de vídeo](docs/ROTEIRO_VIDEO.md).

Na última validação registrada durante o desenvolvimento, foram aprovados 83 testes automatizados:

| Tipo de teste | Testes aprovados |
| --- | ---: |
| Backend — Pytest | 55 |
| Frontend — Vitest e Testing Library | 23 |
| Ponta a ponta — Playwright | 5 |
| **Total** | **83** |

A integração contínua com GitHub Actions executa verificações de qualidade de código, formatação, testes e build. Os resultados por commit estão disponíveis na aba Checks do Pull Request e no histórico de workflows.

- [Repositório GitHub](https://github.com/liviaceciliags/Projeto-Final---C216)
- [Branch projeto-final](https://github.com/liviaceciliags/Projeto-Final---C216/tree/projeto-final)
- [Pull Request de avaliação #1](https://github.com/liviaceciliags/Projeto-Final---C216/pull/1) — de `projeto-final` para `main`, mantido aberto para avaliação.
- [GitHub Actions](https://github.com/liviaceciliags/Projeto-Final---C216/actions)

