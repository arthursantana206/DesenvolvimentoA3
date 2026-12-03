# Termoterapia - protótipo de alta fidelidade

Abra `index.html` no Chrome ou no Edge (ou use a extensão Live Server do VS Code).
Sem servidor e sem bibliotecas. A fonte de leitura fácil (Atkinson Hyperlegible) também vem do Google Fonts. As fontes (Baloo 2 e Figtree) vêm do Google Fonts; sem internet o app usa fontes do sistema.

## Arquivos
- `index.html`: estrutura da página.
- `css/estilo.css`: cores e medidas (variáveis no `:root`) e estilos.
- `js/app.js`: tudo o resto, nesta ordem:
  1. Conteúdo: recursos (`R`), condições (`C`), objetivos (`O`), segurança (`SEG`), triagem (`Q`), orientações (`ORI`), informações (`INF`).
  2. Estado e navegação.
  3. Telas (objeto `V`, uma função por tela).
  4. Eventos (clique, change, input).

## Onde editar o conteúdo
- Fichas e textos científicos: `R`, `EX` e `SEG` em `js/app.js` (campos "a preencher" ficam nas telas `ficha` e `comp`).
- Perguntas e regra da triagem: `Q` e `decide`.
- Cores: `:root` em `css/estilo.css`.

## Dados salvos no navegador (localStorage)
`t_role`, `t_user` (nome, e-mail, CREFITO e, no paciente, o `id` da conta na API; a senha não é guardada no navegador), `t_reg`, `t_fav`, `t_lemb`, `t_notas`, `t_chat`, `t_ult`, `t_acc` (preferências de acessibilidade), `t_art` (biblioteca de artigos do fisioterapeuta).
Em Perfil > Apagar dados, tudo é removido, exceto o login (no paciente, os dados também são apagados no servidor).

Paciente: login, triagem, registros, lembretes e chat usam a API (ver "Conexão com a API"). Fisioterapeuta: continua tudo local (a API não tem rotas para ele); artigos e anotações ficam no navegador. A lista de fisioterapeutas próximos vem da API, mas é de exemplo.

## Conexão com a API
1. Rode a API (repositório API-Termoterapia): `npm install` e `npm start` (porta 3000). Requer Node 22.13+.
2. Abra o app (Live Server ou `index.html`). O endereço padrão é `http://localhost:3000/api`.
3. Para usar outro endereço, defina antes do `app.js` no `index.html`:
   `<script>window.TERMO_API='https://seu-servidor.com/api'</script>`

Como funciona (`js/app.js`, bloco "API" no topo): a função `api()` faz as chamadas `fetch`; `sync()` baixa registros, lembretes, chat e última orientação e guarda no `localStorage` no formato que as telas já usavam. Ao criar, apagar ou enviar algo, o app chama a API e só então atualiza a tela.

| Tela / ação | Rota da API |
|---|---|
| Entrar / criar conta (paciente) | `POST /pacientes` |
| Triagem | `POST /pacientes/:id/triagem` (se a API cair, decide localmente) |
| Registrar como me senti | `POST /pacientes/:id/registros` |
| Lembretes | `POST` e `DELETE /pacientes/:id/lembretes` |
| Chat | `POST /pacientes/:id/chat` |
| Fisioterapeutas próximos | `GET /fisioterapeutas-proximos` |
| Apagar meus dados | `DELETE /pacientes/:id/dados` |

Observações: o id do paciente fica em `t_user`; contas antigas só locais (sem id) pedem novo login. A API não usa token: quem souber o id acessa os dados daquele paciente (ok para o trabalho, não para produção). Se o app for publicado em HTTPS, a API também precisa estar em HTTPS.

## Acessibilidade
Aba "Acessib." (e botão "Aa" antes do login): tamanho do texto, contraste (padrão, alto, escuro), negrito, espaçamento, fonte de leitura fácil, botões maiores, reduzir animações e leitura em voz alta. Código: `ACC`, `ap()` e `V.acc` em `js/app.js`; estilos `html[data-...]` em `css/estilo.css`.


## Biblioteca de artigos (fisioterapeuta)
Aba "Artigos": cadastro com título, autores, revista, ano, DOI ou link, tipo de estudo, certeza da evidência, condições e recursos relacionados, resultados e aplicação clínica. Os artigos vinculados aparecem na ficha do recurso (resultados, certeza e referências) e na contagem dos resultados da busca. Ficam salvos no navegador de cada pessoa; use "Importar ou exportar" para compartilhar com o grupo. O app não traz nenhum artigo pré-cadastrado, para não inventar referências. "Apagar dados" no Perfil não remove a biblioteca.


## Imagens
O app não traz imagens: os locais delas aparecem como espaços vazios com contorno tracejado, prontos para as fotos e ilustrações do grupo de fisioterapia. A tela inicial usa uma fotografia de fundo se existir o arquivo `img/fundo-inicio.jpg`; sem ele, mostra o fundo azul-marinho. Veja `img/LEIA-ME.txt` para a lista de espaços, tamanhos e como preencher (objeto `IM` e constante `FOTO` em `js/app.js`).
No arquivo único `termoterapia-app.html` (e no link publicado) não há pasta `img/`; lá as imagens precisam ir embutidas (endereço `data:` em `IM` e em `FOTO`). Se você me enviar as imagens, eu embuto.
