# Database Setup — TradeFlow Backend

This guide walks you through setting up PostgreSQL locally for TradeFlow development.

---

## 1. Install PostgreSQL 15+

### macOS

Using [Homebrew](https://brew.sh):

```bash
brew install postgresql@15
brew services start postgresql@15
```

Add the CLI to your PATH (add to `~/.zshrc` or `~/.bash_profile`):

```bash
export PATH="/opt/homebrew/opt/postgresql@15/bin:$PATH"
```

Reload your shell:

```bash
source ~/.zshrc
```

### Windows

1. Download the installer from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/)
2. Run the installer and follow the setup wizard
3. Set a password for the `postgres` superuser when prompted
4. Keep the default port `5432`
5. After installation, open **pgAdmin** or use the **SQL Shell (psql)** from the Start menu

Alternatively, use [Chocolatey](https://chocolatey.org):

```powershell
choco install postgresql15
```

### Linux (Ubuntu / Debian)

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

---

## 2. Create the Database and User

### Create the database

```bash
createdb tradeflow_dev
```

### Create the user

```bash
createuser tradeflow_user --pwprompt
```

You will be prompted to enter and confirm a password. Choose something memorable for local development (e.g. `tradeflow_dev_password`).

### Grant privileges

Connect to PostgreSQL as the superuser and grant the new user access:

```bash
psql -U postgres
```

Then run:

```sql
GRANT ALL PRIVILEGES ON DATABASE tradeflow_dev TO tradeflow_user;
\q
```

### Verify the connection

```bash
psql -U tradeflow_user -d tradeflow_dev -h localhost
```

---

## 3. Connection String Format

The `DATABASE_URL` follows this format:

```
postgresql://<user>:<password>@<host>:<port>/<database>
```

For local development:

```
postgresql://tradeflow_user:password@localhost:5432/tradeflow_dev
```

| Part       | Value              |
|------------|--------------------|
| user       | `tradeflow_user`   |
| password   | your chosen password |
| host       | `localhost`        |
| port       | `5432` (default)   |
| database   | `tradeflow_dev`    |

---

## 4. Configure the .env File

Copy the example env file:

```bash
cp .env.example .env
```

Open `tradeflow/backend/.env` and set `DATABASE_URL` to your local connection string:

```env
DATABASE_URL="postgresql://tradeflow_user:password@localhost:5432/tradeflow_dev"
```

Replace `password` with the password you set when running `createuser`.

> **Note:** Never commit your `.env` file. It is already listed in `.gitignore`.

---

## 5. Run Migrations and Seed Data

Once the database is set up and `.env` is configured, run the following from the `tradeflow/backend` directory:

```bash
# Generate the Prisma client from the schema
npm run db:generate

# Run migrations to create all tables
npm run db:migrate

# Seed the database with demo data
npm run db:seed
```

---

## 6. Useful Database Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Generate client | `npm run db:generate` | Regenerate Prisma client after schema changes |
| Run migrations | `npm run db:migrate` | Apply pending migrations (development) |
| Deploy migrations | `npm run db:migrate:prod` | Apply migrations in production (no prompts) |
| Open Prisma Studio | `npm run db:studio` | Visual database browser at `localhost:5555` |
| Reset database | `npm run db:reset` | Drop and recreate the database, re-run all migrations and seed |

---

## Troubleshooting

**`createdb: error: database creation failed: ERROR: role "tradeflow_user" does not exist`**
Run `createuser tradeflow_user --pwprompt` first, then retry `createdb tradeflow_dev`.

**`FATAL: database "tradeflow_dev" does not exist`**
Run `createdb tradeflow_dev` to create the database.

**`Connection refused` on port 5432**
PostgreSQL is not running. Start it:
- macOS: `brew services start postgresql@15`
- Linux: `sudo systemctl start postgresql`
- Windows: Open Services and start `postgresql-x64-15`

**`password authentication failed for user "tradeflow_user"`**
Double-check the password in your `DATABASE_URL` matches what you set during `createuser`.

**`permission denied for database tradeflow_dev`**
Re-run the `GRANT ALL PRIVILEGES` command in step 2 as the `postgres` superuser.
