# 🚀 Servidor Unificado KLIMATEK na Hostinger (Dados + CRM + Laudos + PMOC + Estoque + Fotos — 100 GB)

Este servidor roda direto no seu **VPS Ubuntu 24.04 da Hostinger (`72.62.100.169`)** e guarda **TUDO** da KLIMATEK com **88 GB livres** e **backup diário automático em disco**:
- ✅ CRM & Cadastro de Clientes
- ✅ Ordens de Serviço & Escalação + GPS
- ✅ Laudos Técnicos PMOC + Fotos em alta qualidade (1080px)
- ✅ Contratos PMOC, Estoque, Financeiro, Avaliações e Auditoria

---

## Passo 1 — Criar o subdomínio `fotos.klimatek.com.br` na Cloudflare
1. Acesse **https://dash.cloudflare.com** → clique em **`klimatek.com.br`** → menu esquerdo **DNS → Records**.
2. Clique em **+ Add record** e preencha:
   - **Type:** `A`
   - **Name:** `fotos`
   - **IPv4 address:** `72.62.100.169`
   - **Proxy status:** deixe **`DNS only`** *(nuvem cinza)* para o Certbot emitir o HTTPS
   - Clique em **Save**.

---

## Passo 2 — Instalar no VPS Hostinger (Console Web ou `ssh root@72.62.100.169`)

### 2.1 Instalar Node.js, Nginx e Certbot (HTTPS grátis)
```bash
apt update && apt install -y nodejs nginx certbot python3-certbot-nginx git
mkdir -p /opt/klimatek-vps /var/www/klimatek-dados /var/www/klimatek-fotos
```

### 2.2 Baixar o arquivo `server.js` direto do seu GitHub
```bash
curl -fsSL https://raw.githubusercontent.com/RhaonyFerraz/klimatek/main/vps-fotos/server.js -o /opt/klimatek-vps/server.js
```

### 2.3 Ativar como serviço automático (`systemd`)
*(Troque `KLIMATEK-SEGREDO-2026` por uma senha forte só sua!)*
```bash
cat <<'EOF' > /etc/systemd/system/klimatek-vps.service
[Unit]
Description=KLIMATEK Servidor Unificado (Dados + Fotos)
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/klimatek-vps
Environment=PORT=3456
Environment=DATA_DIR=/var/www/klimatek-dados
Environment=UPLOAD_DIR=/var/www/klimatek-fotos
Environment=PUBLIC_BASE_URL=https://fotos.klimatek.com.br
Environment=KLIMATEK_API_KEY=KLIMATEK-SEGREDO-2026
ExecStart=/usr/bin/node /opt/klimatek-vps/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now klimatek-vps
curl http://127.0.0.1:3456/health
```

### 2.4 Ativar Nginx + HTTPS grátis em `https://fotos.klimatek.com.br`
```bash
cat <<'EOF' > /etc/nginx/sites-available/klimatek-vps
server {
    listen 80;
    server_name fotos.klimatek.com.br;
    client_max_body_size 18M;

    location / {
        proxy_pass http://127.0.0.1:3456;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
EOF

ln -sf /etc/nginx/sites-available/klimatek-vps /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d fotos.klimatek.com.br
```

---

## Passo 3 — Conectar no Portal KLIMATEK (Tudo no seu VPS!)
1. Abra **`https://klimatek.com.br`** → entre como Gerente (`rhaony`) → **Equipe & Backup → Nuvem**.
2. Em **Banco de Dados na Nuvem**:
   - **URL:** `https://fotos.klimatek.com.br`
   - **Token / Chave Secreta:** `KLIMATEK-SEGREDO-2026` *(a mesma que você escolheu no passo 2.3)*
   - Clique em **🔗 Conectar e Sincronizar Nuvem**.
3. Em **Servidor de Fotos dos Laudos (VPS 100 GB)**:
   - **URL:** `https://fotos.klimatek.com.br`
   - **Chave Secreta:** `KLIMATEK-SEGREDO-2026`
   - Clique em **🔗 Testar & Salvar Servidor de Fotos**.

Pronto! **100% do seu CRM, Clientes, O.S., Laudos PMOC, Estoque, Financeiro e Fotos** passam a morar no seu VPS Hostinger de 100 GB com backup diário automático!
