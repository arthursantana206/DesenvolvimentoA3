# API RESTful em Múltiplas Camadas (FastAPI + SQLite + Nginx) — Projeto A3

API desenvolvida em Python para a entrega final da **A3** da Unidade Curricular de **Sistemas Distribuídos e Mobile** (UniBH — Prof. Fabrício Valadares), projetada para integração com o sistema de *front-end* desenvolvido na UC de **Usabilidade**.

---

## 👥 Integrantes do Grupo (Ordem Alfabética)

* **Arthur Gabriel Santana dos Santos**
* **Caio Martins Pertence**
* **Davi Augusto Domingos da Silva Alves**
* **Lucas Belisário Barbosa Teixeira**
* **Lucas Machado Liz Rocha**

---

## 🎯 Propósito da API

Esta aplicação fornece um serviço de *back-end* RESTful para gerenciamento e persistência de registros, permitindo que aplicações clientes (como interfaces *web* e *mobile*) realizem operações completas de criação, leitura, atualização e exclusão (**CRUD**) de forma desacoplada, segura e padronizada via protocolo HTTP/JSON.

O projeto evoluiu de uma estrutura monolítica inicial para uma **arquitetura em múltiplas camadas**, separando responsabilidades entre roteamento, validação de modelos de dados, persistência relacional e proxy reverso.

---

## 🛠 Tecnologias Utilizadas

* **Python 3.8+**: Linguagem base da aplicação.
* **uv**: Gerenciador de pacotes e ambientes virtuais ultrarrápido para Python.
* **FastAPI**: *Framework web* assíncrono de alta performance com validação de dados via Pydantic.
* **Uvicorn**: Servidor web ASGI responsável por executar a aplicação FastAPI.
* **SQLite**: Banco de dados relacional para persistência local dos registros.
* **Swagger UI (OpenAPI)**: Documentação interativa gerada automaticamente pela API.
* **Nginx**: Servidor web atuando como proxy reverso na camada de borda.

---

## 🏗️ Arquitetura e Estrutura do Projeto

O código da API foi organizado em módulos separados por responsabilidade:

```text
├── main.py          # Camada de Apresentação/Rotas (endpoints REST e status HTTP)
├── models.py        # Camada de Contratos/Modelos (esquemas Pydantic de entrada e saída)
├── database.py      # Camada de Persistência (conexão SQLite e criação de tabelas)
└── pyproject.toml   # Definição de dependências e ambiente gerenciado pelo uv
```

---

## ⚙️ Modo de Execução

### 1. Executando a API Localmente (com `uv`)

1. Clone este repositório para o seu ambiente local:
   ```bash
   git clone <URL_DO_REPOSITORIO>
   cd <PASTA_DO_PROJETO>
   ```

2. Instale o gerenciador **`uv`** (caso ainda não esteja instalado):
   ```bash
   pip install uv
   ```

3. Sincronize e instale as dependências do projeto (`fastapi` e `uvicorn`):
   ```bash
   uv sync
   ```
   *(Caso esteja inicializando o ambiente do zero: `uv init` seguido de `uv add fastapi uvicorn`).*

4. Inicie o servidor local da API:
   ```bash
   uv run uvicorn main:app --reload
   ```
   *(Na primeira execução, o banco de dados SQLite será criado automaticamente).*

5. A API estará disponível localmente em: `http://127.0.0.1:8000`

### 2. Configuração do Proxy Reverso (Nginx — Ambiente Linux/Ubuntu)

Para proteger a porta interna da aplicação e gerenciar o tráfego de borda:

1. Instale o Nginx:
   ```bash
   sudo apt update
   sudo apt install nginx
   ```

2. Configure o bloco `server` no arquivo de site do Nginx (ex.: `/etc/nginx/sites-available/default`) para encaminhar requisições ao Uvicorn:
   ```nginx
   server {
       listen 80;
       server_name _;

       location / {
           proxy_pass http://127.0.0.1:8000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       }
   }
   ```

3. Teste e reinicie o serviço do Nginx:
   ```bash
   sudo nginx -t
   sudo systemctl restart nginx
   ```

---

## 📖 Documentação Interativa (Swagger UI)

A documentação completa da API, contendo esquemas de requisição/resposta e interface para testes diretos no navegador, está disponível via **Swagger UI**:

* **Acesso Local:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
* **Acesso via Proxy Reverso (Nginx):** `http://<IP_OU_DOMINIO_DO_SERVIDOR>/docs`
* **Especificação OpenAPI (JSON):** [http://127.0.0.1:8000/openapi.json](http://127.0.0.1:8000/openapi.json)

---

## 🔌 Forma de Integração

A comunicação entre o *front-end* (projeto da UC de Usabilidade) e esta API ocorre via requisições **HTTP/REST** com payload no formato **`application/json`**.

* **URL Base:** `http://127.0.0.1:8000` (ou endereço configurado no Nginx)
* **Cabeçalho padrão:** `Content-Type: application/json`
* **Exemplo de requisição (`POST /registros`):**
  ```json
  {
    "nome": "Exemplo de Registro",
    "descricao": "Dados enviados pela interface de Usabilidade"
  }
  ```

---

## 🚀 Principais Rotas e Retornos HTTP

A API implementa os quatro verbos principais do protocolo HTTP (`GET`, `POST`, `PUT` e `DELETE`) e utiliza códigos de status HTTP padronizados para indicar o resultado de cada operação:

| Método | Endpoint | Descrição | Principais Códigos de Status |
| :--- | :--- | :--- | :--- |
| **POST** | `/registros` | Cria um novo registro no banco de dados. | `201 Created` (Sucesso)<br>`400 Bad Request` / `422 Unprocessable Entity` (Dados inválidos)<br>`500 Internal Server Error` (Erro interno) |
| **GET** | `/registros` | Retorna a lista completa de registros salvos. | `200 OK` (Sucesso)<br>`500 Internal Server Error` (Erro interno) |
| **GET** | `/registros/{id}` | Busca os detalhes de um registro específico pelo ID. | `200 OK` (Encontrado)<br>`404 Not Found` (ID inexistente) |
| **PUT** | `/registros/{id}` | Atualiza os dados de um registro existente. | `200 OK` (Atualizado)<br>`400 Bad Request` (Dados inválidos)<br>`404 Not Found` (ID inexistente) |
| **DELETE** | `/registros/{id}` | Exclui permanentemente um registro do banco. | `200 OK` (Excluído)<br>`404 Not Found` (ID inexistente) |

---

## 🎥 Vídeo Demonstrativo

* **Link de Demonstração (Back-end + Front-end):** `[(https://youtu.be/2tk8rv82kE0?si=4G5DCJRDy-T5QRxa)]`
