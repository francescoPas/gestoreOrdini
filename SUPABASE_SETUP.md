# Guida Setup Supabase - Gestore Ordini

## ✅ Configurazione Completata

Ho configurato con successo la connessione a Supabase per il tuo progetto. Ecco cosa è stato fatto:

### File Creati/Modificati:

1. **`.env.local`** - Credenziali Supabase (NON committare!)
   - VITE_SUPABASE_URL
   - VITE_SUPABASE_ANON_KEY

2. **`src/lib/supabaseClient.ts`** - Client Supabase inizializzato
   - Configura la connessione con i tuoi endpoint

3. **`src/lib/supabaseService.ts`** - Service layer completo
   - Funzioni CRUD per ordini e fornitori
   - Gestione ricezioni ordini
   - Integrazione con il modello dati

4. **`schema.sql`** - Schema database SQL
   - Tabelle: suppliers, orders, order_items, reception_logs
   - Indici per ottimizzare le query

5. **`src/App.tsx`** - Refactored per usare Supabase
   - Rimosso localStorage
   - Integrati handler asincroni
   - Aggiunto loading e error handling

6. **`vite.config.ts`** - Configurato per env variables

## 📋 Prossimi Passi

### 1. Eseguire il Schema SQL in Supabase

Accedi a [supabase.com](https://supabase.com) e:

1. Vai al tuo progetto
2. Apri **SQL Editor** (sezione sinistra)
3. Crea una nuova query
4. Copia il contenuto di `schema.sql`
5. Esegui la query

Questo creerà le tabelle necessarie nel tuo database.

### 2. Configurare Politiche di Sicurezza (RLS)

Nel dashboard Supabase, per ciascuna tabella (suppliers, orders, order_items, reception_logs):

1. Vai su **Authentication > Policies**
2. Abilita RLS (Row Level Security)
3. Aggiungi politiche di accesso (esempio base per development):

```sql
-- Per permettere a tutti di leggere
CREATE POLICY "Enable read for all users" ON suppliers
FOR SELECT USING (true);

-- Per permettere a tutti di scrivere
CREATE POLICY "Enable write for all users" ON suppliers
FOR INSERT WITH CHECK (true);

-- Per permettere a tutti di aggiornare
CREATE POLICY "Enable update for all users" ON suppliers
FOR UPDATE USING (true);

-- Per permettere a tutti di eliminare
CREATE POLICY "Enable delete for all users" ON suppliers
FOR DELETE USING (true);
```

Ripeti per le altre tabelle.

### 3. Installare e Avviare

```bash
npm install
npm run dev
```

### 4. Testare la Connessione

- L'app dovrebbe caricare i dati da Supabase
- Se il database è vuoto, aggiungi un fornitore per testare
- Crea un nuovo ordine e verifica che appaia nel database

## 🔒 Sicurezza

- ✅ `.env.local` è in `.gitignore` (non sarà committato)
- ⚠️ La chiave anonima è pubblica (OK per development)
- 🔐 Per production: implementa autenticazione e RLS più restrittive

## 📊 Struttura Database

```
suppliers
├── id (UUID, PK)
├── code (TEXT, UNIQUE)
├── name (TEXT)
├── contact (TEXT)
├── phone (TEXT)
├── email (TEXT)
└── created_at (TIMESTAMP)

orders
├── id (UUID, PK)
├── code (TEXT, UNIQUE)
├── supplier_id (FK → suppliers.id)
├── order_date (TEXT)
├── status (TEXT)
├── created_at (TIMESTAMP)
└── updated_at (TIMESTAMP)

order_items
├── id (UUID, PK)
├── order_id (FK → orders.id)
├── description (TEXT)
├── ordered_quantity (NUMERIC)
├── received_quantity (NUMERIC)
├── unit_price (NUMERIC)
├── unit_of_measure (TEXT)
└── created_at (TIMESTAMP)

reception_logs
├── id (UUID, PK)
├── order_id (FK → orders.id)
├── reception_date (TEXT)
├── received_quantity (NUMERIC)
├── item_id (FK → order_items.id)
├── notes (TEXT)
└── created_at (TIMESTAMP)
```

## 🛠️ Troubleshooting

**"Missing Supabase environment variables"**
- Verifica che `.env.local` esista nella root del progetto
- Riavvia il dev server dopo aver modificato `.env.local`

**"Connection timeout"**
- Verifica che VITE_SUPABASE_URL sia corretto
- Controlla la connessione internet
- Verifica che il progetto Supabase sia attivo

**"No data showing"**
- Verifica che lo schema SQL sia stato eseguito
- Controlla che RLS policies siano configurate correttamente
- Verifica nella console del browser per errori

## 📝 Note

- La chiave secret (`sb_secret_...`) NON deve mai essere usata nel frontend
- In production, implementa un backend server per operazioni sensibili
- Considera di aggiungere autenticazione utente tramite Supabase Auth

Buona fortuna! 🚀
