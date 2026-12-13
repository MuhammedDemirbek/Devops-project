# Self-hosted setup

Server met 8 Docker-containers achter de reverse proxy Traefik, bereikbaar via HTTPS.
Uitleg over de diensten en waarom ik ze gebruik vind je op `informatiepagina/index.html`.

## Diensten

| Dienst              | Adres                      | Login                                             |
| ------------------- | -------------------------- | ------------------------------------------------- |
| Informatiepagina    | `https://info.<domein>`    | nee                                               |
| Budget-app          | `https://budget.<domein>`  | nee                                               |
| Nextcloud + MariaDB | `https://cloud.<domein>`   | ja                                                |
| Vikunja             | `https://taken.<domein>`   | ja                                                |
| Uptime Kuma         | `https://status.<domein>`  | ja (statuspagina `/status/diensten` zonder login) |
| Traefik-dashboard   | `https://traefik.<domein>` | basicAuth                                         |

## Vereisten

- Een Linux-server (Ubuntu 24.04 met 4 GB RAM) met een publiek IPv4-adres
- Firewall: TCP 22 (SSH), 80 en 443 open
- Domein waarvan alle subdomeinen naar de server wijzen (bv. via DuckDNS)

## Deployment

### 1. Docker installeren

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
```

### 2. Repository clonen

```bash
git clone https://github.com/MuhammedDemirbek/devops-project.git
cd devops-project
```

### 3. Secrets invullen

```bash
cp .env.example .env
chmod 600 .env
nano .env
```

| Variabele                  | Wat                                                                             | Hoe maken                             |
| -------------------------- | ------------------------------------------------------------------------------- | ------------------------------------- |
| `DOMEIN`                   | het domein, bv. `md-devops.duckdns.org`                                         |                                       |
| `MYSQL_ROOT_PASSWORD`      | root-wachtwoord van MariaDB                                                     | `openssl rand -hex 16`                |
| `MYSQL_PASSWORD`           | wachtwoord van databasegebruiker van Nextcloud                                  | `openssl rand -hex 16`                |
| `NEXTCLOUD_ADMIN_USER`     | gebruikersnaam van de beheerder van Nextcloud                                   | zelf kiezen                           |
| `NEXTCLOUD_ADMIN_PASSWORD` | wachtwoord van de beheerder van Nextcloud                                       | `openssl rand -hex 16`                |
| `VIKUNJA_DB_PASSWORD`      | wachtwoord van de databasegebruiker van Vikunja                                 | `openssl rand -hex 16`                |
| `VIKUNJA_SECRET`           | sleutel waarmee Vikunja de login-tokens ondertekent                             | `openssl rand -hex 32`                |
| `ACME_EMAIL`               | e-mailadres voor Let's Encrypt                                                  |                                       |
| `ACME_CASERVER`            | eerst de staging-server, daarna productie (zie stap 5)                          |                                       |
| `DASHBOARD_AUTH`           | login voor het dashboard: `'gebruiker:hash'` tussen **enkele** aanhalingstekens | hash maken met `openssl passwd -apr1` |

`.env` staat in `.gitignore` en komt nooit in Git.

### 4. Opstarten

```bash
docker compose up -d
```

Vikunja draait niet als root. Geef het volume eenmalig de juiste rechten:

```bash
docker run --rm -v devops-project_vikunja-files:/data alpine:3.20 chown -R 1000:0 /data
docker compose up -d vikunja
```

Open `https://status.<domein>` en maak het beheerdersaccount van Uptime Kuma aan (database: SQLite). De eerste bezoeker wordt beheerder.

### 5. Van staging naar een echt certificaat

Controleer dat het testcertificaat van Let's Encrypt komt:

```bash
echo | openssl s_client -connect info.<domein>:443 -servername info.<domein> 2>/dev/null | openssl x509 -noout -issuer
```

Staat er `(STAGING)` en `Let's Encrypt`? Zet dan in `.env`:

```
ACME_CASERVER=https://acme-v02.api.letsencrypt.org/directory
```

Verwijder de testcertificaten en herstart Traefik:

```bash
rm letsencrypt/acme.json
docker compose up -d traefik
```

### 6. Accounts aanmaken

**Vikunja** (registratie staat uit; het wachtwoord wordt gevraagd):

```bash
docker compose exec vikunja /app/vikunja/vikunja user create -u <naam> -e <email>
```

**Nextcloud**: inloggen met het beheerdersaccount uit `.env`, andere accounts aanmaken via **Accounts**.

**Uptime Kuma**: monitors toevoegen met de interne servicenamen:

- `http://budget`
- `http://informatiepagina`
- `http://nextcloud/status.php`
- `http://vikunja:3456`

Daarna een publieke statuspagina maken met slug `diensten`.

## Updates

Wijzigingen gebeuren lokaal, worden gecommit en naar GitHub gepusht. Op de server:

```bash
git pull
docker compose up -d --build
```

## Back-ups

- Automatische dagelijkse back-ups van de hele server via Hetzner (de laatste 7 worden bewaard).
- Manuele back-up: server uitzetten (`poweroff`), in de Hetzner Console **Run Manual Backup**, daarna de server weer aanzetten. Zo zijn de databases consistent.
- Terugzetten: in de Hetzner Console bij de back-up → **Rebuild**.
