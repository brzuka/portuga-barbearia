# Ativar agenda compartilhada da PORTUGA

O site agora tem uma área do barbeiro para bloquear um horário ou o dia inteiro. O código do painel só é validado no servidor. A configuração abaixo é necessária para que bloqueios e reservas apareçam para todos os clientes.

## 1. Criar o banco Supabase

1. Crie um projeto Supabase.
2. No **SQL Editor**, execute o arquivo `supabase-schema.sql`.
3. Em **Project Settings → API Keys**, copie o Project URL e a chave **secret** do projeto. Não use a chave secret no HTML nem a envie em mensagens.

## 2. Configurar o Netlify

O link temporário criado pelo Netlify Drop expira e não executa as funções. Reivindique o site em uma conta Netlify e publique esta pasta como um projeto Netlify com as funções ativadas. A configuração está em `netlify.toml`; as funções ficam em `netlify/functions/`.

No painel do Netlify, adicione estas variáveis de ambiente para **Functions**:

- `SUPABASE_URL` — Project URL do Supabase.
- `SUPABASE_SECRET_KEY` — chave secret do Supabase.
- `BARBER_ADMIN_SECRET` — crie uma chave longa e aleatória para o painel do barbeiro; não use um PIN curto.

Depois, faça um novo deploy para aplicar as variáveis. O Netlify disponibiliza variáveis de ambiente às funções; segredos devem ficar no painel do serviço, fora dos arquivos do site.

## 3. Usar o painel

Abra diretamente `/barbeiro.html` no endereço do site. A página de bloqueios fica fora do agendamento público e não tem link visível para clientes. Informe `BARBER_ADMIN_SECRET`, escolha a data, selecione um horário ou o dia inteiro e toque em **Bloquear**. Use **Desbloquear** para liberar os bloqueios manuais. Reservas já existentes não são apagadas quando o dia é bloqueado.

O painel também lista as reservas por horário. Use **Cancelar** para remover uma reserva e liberar aquele horário. A tabela atual guarda somente data, horário e situação; por isso o painel ainda não mostra nome do cliente ou serviços escolhidos.

O endereço separado ajuda a manter o painel fora da navegação dos clientes, mas não substitui a chave secreta. A função do servidor exige `BARBER_ADMIN_SECRET` para alterar a agenda compartilhada.

As reservas e bloqueios são guardados na mesma tabela com uma chave única por data e horário. Se duas pessoas tentarem reservar o mesmo horário ao mesmo tempo, o banco aceita apenas uma.

O banco guarda somente data, horário e se o período está reservado ou bloqueado. Nome e serviços não são gravados nele.

> A prévia temporária do Netlify Drop não tem banco nem funções. Até reivindicar e publicar o projeto com essas variáveis, a agenda compartilhada permanecerá indisponível.
