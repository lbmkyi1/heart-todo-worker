# Just Blue Todo - Cloudflare Worker

用 Cloudflare Worker 部署的 Todo List，直接綁定 D1 數據庫。

## 部署步驟

### 1. 安裝 Wrangler
```bash
npm install -g wrangler
```

### 2. 登入 Cloudflare
```bash
wrangler login
```

### 3. 部署
```bash
cd heart-todo-worker
wrangler deploy
```

### 4. 確保 D1 表已創建
在 Cloudflare Dashboard → D1 → clinic-booking-db 執行：
```sql
CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    text TEXT NOT NULL,
    done INTEGER DEFAULT 0,
    icon TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_todos_user ON todos(user_id);
```

## 網站地址
部署後會有：`https://just-blue-todo.your-subdomain.workers.dev`
