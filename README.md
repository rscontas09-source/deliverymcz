# O Pastelão Bebidas 24hrs

App web mobile-first (React + Vite + Tailwind + Supabase + Mercado Pago), pronto para GitHub Pages.

Sem Supabase configurado, roda em **modo demonstração**: tudo funciona, mas fica salvo só no aparelho e qualquer e-mail entra sem confirmação.

## Rodar no computador
```bash
npm install
npm run dev
```
Para gerar a versão de demonstração (sem banco): `npx vite build --mode demo`.

## Colocar no ar

Loja publicada no Netlify: https://pastelaodelivery.netlify.app

### 1. Supabase
1. **Já feito:** projeto `pastelao-bebidas` (São Paulo).
2. **Já feito:** `supabase/schema.sql` aplicado e função `create-payment` instalada.
3. **Authentication > URL Configuration**: em *Site URL* e *Redirect URLs*, ponha a URL do site: `https://pastelaodelivery.netlify.app/`.
4. **Authentication > Emails > SMTP Settings**: configure um SMTP próprio (Resend, Brevo etc.). **Obrigatório para vender:** o e-mail padrão do Supabase só envia para membros do projeto e tem limite baixíssimo.
5. Opcional: no template *Magic Link* (e *Confirm signup*), inclua `{{ .Token }}` para o cliente poder digitar o código.
6. **Nunca desligue "Confirm email"**: o acesso de admin é decidido pelo e-mail confirmado.

### Aviso de pedido no Telegram
O banco chama a função `avisar-pedido` a cada pedido (o online, só depois de pago).
1. No Telegram, abra o **@BotFather**, mande `/newbot` e guarde o token.
2. Abra o seu bot e toque em **Iniciar** (sem isso ele não pode te escrever).
3. Abra o **@userinfobot** para ver o seu *Id*.
4. No Supabase, salve os secrets `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID`.

### 2. Mercado Pago
```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase secrets set MP_ACCESS_TOKEN=APP_USR-xxxx
npx supabase functions deploy create-payment --no-verify-jwt
```
- O token fica só no Supabase. Nunca no `.env` nem no GitHub.
- A conta do Mercado Pago precisa ter uma **chave Pix** cadastrada.
- O webhook já vai em cada cobrança (`notification_url`); não precisa cadastrar nada no painel.
- Pix: QR Code e copia e cola dentro do app. Cartão: página segura do Mercado Pago (Checkout Pro), até 12x.
- Faça um pedido real de valor baixo antes de divulgar.

### 3. GitHub Pages
1. Suba o projeto na branch `main`.
2. **Settings > Secrets and variables > Actions > Variables**: crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (chave pública/publishable). Sem elas, a publicação é pulada.
3. **Settings > Pages > Source**: *GitHub Actions*. Depois, cada push na `main` publica; a primeira vez pode ser em **Actions > Run workflow**.

O modal "Configuração Supabase" do Admin grava só no aparelho em que foi usado. Para **todos os clientes**, valem as variáveis do passo 3.

## Antes de vender
- Revise os preços em **Admin > Estoque**. Os que não estavam nos prints são exemplos (marcados com `EX` em `src/data/catalogo.js`).
- Defina o adicional de frete por bairro em **Admin > Ajustes** (começa em R$ 0,00).
- Preencha o WhatsApp em `src/config.js`.

- As artes ficam em `public/img`. Ligue, desligue ou troque banners em **Admin > Ajustes**. O banner "Verão tá on" começa **pausado**: anuncia R$ 3,99, mas as águas estão indisponíveis e não há isotônico no catálogo.
- Mudou um preço que aparece escrito numa arte (combo, destilados, sacooler)? Troque a arte também.

## Regras do negócio
- Preço, frete, estoque e cupom são recalculados no banco (`criar_pedido`). O navegador só manda ids e quantidades.
- Turbo e Rápida têm preço base em **dois lugares**: `src/config.js` e na função `criar_pedido` de `supabase/schema.sql`. Mude os dois.
- O cupom zera o frete (Rápida ou Turbo) da 1ª compra por conta.
- Pedido online só entra na fila de preparo depois de pago. O prazo para pagar é de 35 minutos.
- Sócio vê apenas valores, nunca nome, telefone ou endereço de clientes.
- Cancelar um pedido já pago **não** estorna: faça o estorno no painel do Mercado Pago.

Mudou o catálogo inicial ou `supabase/_estrutura.sql`? Rode `npm run sql` para gerar o `schema.sql` de novo.
