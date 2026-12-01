# MUV — Sistema de Relatório de Actividades

Sistema de controlo e relatório de actividades para colaboradores com CRUD completo, gestão de equipa, configurações personalizáveis e persistência em **MongoDB Atlas**.

## Funcionalidades

- **Painel Executivo**: KPIs do período (`7d`, `30d`, `90d`, `Tudo`), horas por colaborador vs meta semanal, distribuição por categoria e actividades recentes.
- **Actividades (CRUD Completo)**: Criar, visualizar, editar, duplicar, eliminar, filtrar por texto/colaborador/projecto/categoria/estado/prioridade/datas, acções em massa e exportação CSV.
- **Colaboradores (CRUD Completo)**: Gestão de equipa, departamentos, metas semanais de horas, estado e filtro directo das actividades do colaborador.
- **Relatórios Executivos**: Consolidação por colaborador e projecto, impressão/PDF e exportação CSV/JSON.
- **Configurações**: Identidade da marca, regras operacionais, CRUD de Departamentos, Projectos e Categorias, backup JSON e reposição de dados.

## Configuração

1. Copie `.env.example` para `.env` e configure a string de ligação MongoDB:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.oe0akin.mongodb.net/muvrelatoriodb?retryWrites=true&w=majority
   MONGODB_DB_NAME=muvrelatoriodb
   PORT=3001
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Compile o frontend e inicie o servidor:
   ```bash
   npm run build
   npm start
   ```
   Ou em modo de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Execute os testes de API CRUD:
   ```bash
   npm run test:api
   ```
