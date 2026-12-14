# Instagram automático do @ultraorcabr

O GitHub publica sozinho, todo dia:

- **07:00** um story (dica, recurso do app, pergunta, frase ou data comemorativa)
- **18:30** um post no feed, só às **terças e quintas** (carrossel na terça, post único na quinta). Data de profissão (Dia do Eletricista, do Pedreiro...) sai no próprio dia e ocupa uma dessas vagas, então continua sendo 2 por semana.

O calendário completo está em `CALENDARIO.md` (até 31/12/2027). Custo: R$ 0.

---

## Configuração (uma vez só, uns 30 minutos)

### 0. Colocar o robô no lugar

O arquivo do robô está em `carousels/instagram-post.yml`. Copie ele por cima de `.github/workflows/instagram-post.yml` (no PowerShell, dentro da pasta do projeto):

```
Copy-Item carousels\instagram-post.yml .github\workflows\instagram-post.yml -Force
```

Depois faça o commit e o push de tudo (`git add -A`, `git commit`, `git push`).

### 1. Instagram como conta Empresa

Story pela API só funciona em conta **Empresa** (Business). Criador de conteúdo não serve.

Instagram → Perfil → ☰ → Configurações → Tipo de conta e ferramentas → Mudar para conta profissional → **Empresa**. Ligue a conta a uma Página do Facebook (pode criar uma página nova só pra isso).

### 2. App no Meta

1. Entre em [developers.facebook.com/apps](https://developers.facebook.com/apps) → **Criar app** → tipo **Empresa**.
2. No app, adicione o produto **Instagram** (API com login do Facebook).

### 3. Token que não expira (usuário do sistema)

1. Abra [business.facebook.com/settings](https://business.facebook.com/settings) → **Usuários → Usuários do sistema → Adicionar**. Nome: `robo-instagram`, função **Admin**.
2. Clique nele → **Atribuir ativos**: marque a Página do Facebook, a conta do Instagram e o app, com controle total.
3. **Gerar novo token** → escolha o app → validade **Nunca** → marque:
   `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `business_management`.
4. Copie o token. Ele é o `META_ACCESS_TOKEN`.

> Se o Meta não deixar criar usuário do sistema, use o token de 60 dias do [Graph API Explorer](https://developers.facebook.com/tools/explorer) com as mesmas permissões. Funciona igual, mas a cada 60 dias você gera outro e troca o segredo no GitHub (o GitHub te avisa por e-mail quando der erro).

### 4. ID da conta do Instagram

No [Graph API Explorer](https://developers.facebook.com/tools/explorer), com o token acima, rode:

```
me/accounts?fields=name,instagram_business_account
```

O número dentro de `instagram_business_account` (começa com `1784...`) é o `IG_USER_ID`.

### 5. Segredos no GitHub

No repositório `ultraorca-frontend` → **Settings → Secrets and variables → Actions → New repository secret**. Crie os 4:

| Nome | Valor |
|---|---|
| `IG_USER_ID` | o número do passo 4 |
| `META_ACCESS_TOKEN` | o token do passo 3 |
| `SUPABASE_URL` | `https://ixaggpnuhtlcnrxlbuiy.supabase.co` |
| `SUPABASE_SERVICE_KEY` | Supabase → Project Settings → API keys → `service_role` (é a mesma que vai na Vercel) |

As imagens ficam alguns segundos num bucket público `instagram` do Supabase (o robô cria sozinho) e são apagadas depois que o Instagram publica.

### 6. Testar antes de ligar

GitHub → aba **Actions** → **Instagram — posts automáticos** → **Run workflow**:

1. `mode: previa` → gera as imagens dos próximos 14 dias. Baixe o ZIP no fim da página da execução e confira.
2. `mode: publicar`, `slot: story` → publica o story de hoje de verdade.

Deu certo? Pronto: a partir daí ele roda sozinho nos horários.

---

## Rodar na VPS (recomendado) com o GitHub de reserva

A VPS publica no horário exato (07:00 e 18:30). O GitHub roda 1h depois: se a VPS já publicou, ele só confere e para; se ela estiver fora do ar, ele publica.

1. Faça o push de tudo do PC primeiro (a VPS baixa o projeto do GitHub).
2. No PowerShell do PC, mande o script e rode (troque `minha-vps` pelo nome que você usa no `ssh`):

```
scp carousels\vps\setup-vps.sh minha-vps:~/
ssh minha-vps "bash ~/setup-vps.sh"
```

3. Ele para 2 vezes pedindo uma coisa: colar uma chave em GitHub → Settings → Deploy keys (só leitura), e preencher `carousels/.env` com os 4 valores do passo 5. Depois de cada uma, rode `bash ~/setup-vps.sh` de novo.
4. No fim ele testa, liga o cron e mostra as duas linhas criadas. O log fica em `~/instagram.log`.

## Mudar o conteúdo

- Textos, dicas, perguntas, datas e fotos: `carousels/lib/content.cjs`
- Carrosséis e os 30 stories antigos: `carousels/slides/*.html`
- Depois de mudar `content.cjs`, gere o calendário de novo:

```
cd carousels
npm install
npx playwright install chromium
node plan.cjs        # refaz schedule.json e CALENDARIO.md
node preview.cjs     # imagens dos próximos 14 dias em output/preview/index.html
```

O que já foi publicado não sai de novo (fica anotado no Supabase em `instagram/_estado/publicados.json`).

## Fotos

As fotos de fundo são do [Pexels](https://www.pexels.com/license/) (uso comercial liberado, crédito não é obrigatório). Se alguma foto sair do ar, o post é publicado com o fundo azul padrão, sem quebrar.

## Se der erro

O GitHub manda e-mail quando uma execução falha. Os mais comuns:

- **token expirado ou inválido** → gere outro token (passo 3) e atualize `META_ACCESS_TOKEN`.
- **The user is not an Instagram Business** → a conta voltou a ser pessoal/criador. Refaça o passo 1.
- **Falta a variável ...** → algum segredo do passo 5 ficou faltando.

Se o repositório for público e ficar 60 dias sem nenhum commit, o GitHub pausa os horários. É só entrar em Actions e clicar em **Enable workflow**.
