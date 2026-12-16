Cabeleleila-Leila

Descrição do Projeto

O sistema web permite a criação de agendamentos e parte administrativa para a Leila(Dona do estabelecimento). 
Foi feito com o framework Next.js

Funcionalidades principais do Projeto

Cadastro de usuarios, login e logout
Agendamento de serviço(s)
Calendario interativo e historico de agendamentos do cliente
Alteração do agendamento(com 48 horas de antecedencia)
Visualização administrativa do projeto: confirmar agendamentos, controlar o status de cada serviço(pendente, desistiu ou concluido), remarcar, filtrar por cliente ou serviço, sugerir unificação de agendamentos na mesma semana e acompanhar o desempenho do negocio

Tecnologias e Linguagens

HTML, CSS, TypeScript, MySQL, Workbench

Bibliotecas

Next.js - Framework que reune as paginas, as rotas de API e o proxy que protege as rotas
React - Monta as telas com componentes e reage aos cliques e dados
Mysql2 - Conecta o projeto ao MySQL e executa as consultas SQL
Bcryptjs - Transforma a senha em hash antes de salvar, a senha original nunca fica no banco
Jose - Cria e confere o token de sessão (JWT) que fica no cookie e diz quem está logado e se é cliente ou admin
React-day-picker - Componente de calendario usado nas telas de calendario e na escolha do dia
Tailwind CSS - Estilização por classes direto no HTML, sem arquivos de CSS separados

Instruções de Uso

Rode npm i
Abra o arquivo .env.example e siga as instruções nele
Abra o Workbench e crie o banco localmente e rode os 4 arquivos sql na pasta db, na ordem(01 ao 04)
Rode npm run dev
Realize o cadastro de um ou mais usuarios
Para transformar um usuario em admin use o arquivo existente na pasta db, trocando o email pelo do usuario cadastrado, e depois saia e entre de novo no sistema

Utilização de IA no projeto e Observações

A IA foi utilizada principalmente para a parte de pesquisa, normalmente quando queria fazer algo e não sabia como, e na geração de imagens.
Utilizei de templates em funções que não possuia conhecimento, como por exemplo na map() que era nova para mim e me vi na necessidade de utilizar.
Por fim, um ponto que não fiz, mas queria ter feito foi a responsividade com o celular. Por mais que seja possível usar com o celular, queria ter dedicado algumas modificações só pra isso