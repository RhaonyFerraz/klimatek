# 📸 Servidor de Fotos KLIMATEK (VPS Hostinger — Ubuntu 24.04 LTS)

Este servidor super leve (< 25 MB de RAM, zero dependências) salva todas as **fotos dos Laudos PMOC** diretamente nos **88 GB livres do seu VPS**, mantendo o Firebase e os celulares sempre leves e rápidos.

## Instalação rápida no seu VPS (`ssh root@72.62.100.169`)

### 1. Instalar Node.js 20 e Nginx (se ainda não tiver)
```bash
apt update && apt install -y nodejs nginx certbot python3-certbot-nginx
mkdir -p /opt/klimatek-fotos /var/www/klimatek-fotos
```

### 2. Copiar o arquivo `server.js` para `/opt/klimatek-fotos/server.js`
Envie o arquivo `vps-fotos/server.js` via SCP ou cole o conteúdo com `nano /opt/klimatek-fotos/server.js`.

### 3. Criar o serviço automático (`systemd`) para iniciar sempre com o VPS
Substitua `fotos.seudominio.com.br` e `MINHA-CHAVE-FORTE-2026`:
```bash
cat <<'EOF' > /etc/systemd/system/klimatek-fotos.service
[Unit]
Description=KLIMATEK Servidor de Fotos PMOC
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/klimatek-fotos
Environment=PORT=3456
Environment=UPLOAD_DIR=/var/www/klimatek-fotos
Environment=PUBLIC_BASE_URL=https://fotos.seudominio.com.br
Environment=KLIMATEK_UPLOAD_KEY=MINHA-CHAVE-FORTE-2026
ExecStart=/usr/bin/node /opt/klimatek-fotos/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now klimatek-fotos
curl http://127.0.0.1:3456/health
```

### 4. Configurar HTTPS (Nginx + Certbot)
No DNS do seu domínio (Cloudflare ou Registro.br), crie um registro **Tipo `A`**:
- **Nome:** `fotos`
- **IPv4:** `72.62.100.169`

Depois rode no VPS:
```bash
cat <<'EOF' > /etc/nginx/sites-available/klimatek-fotos
server {
    listen 80;
    server_name fotos.seudominio.com.br;
    client_max_body_size 6M;

    location / {
        proxy_pass http://127.0.0.1:3456;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
EOF

ln -sf /etc/nginx/sites-available/klimatek-fotos /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d fotos.seudominio.com.br
```

### 5. Ativar no Sistema KLIMATEK
Abra o Portal Técnico → **Equipe & Backup → Nuvem** → **📸 Servidor de Fotos dos Laudos (VPS 100 GB)**, cole:
- **URL:** `https://fotos.seudominio.com.br`
- **Chave Secreta:** `MINHA-CHAVE-FORTE-2026`
- Clique em **🔗 Testar & Salvar Servidor de Fotos**!
