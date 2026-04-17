// Heart Todo - Cloudflare Worker
// Serves static files + API endpoints

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function dbFetchAll(db, query, params = []) {
  const result = await db.prepare(query).bind(...params).all();
  return result.results || [];
}

async function dbExecute(db, query, params = []) {
  const result = await db.prepare(query).bind(...params).run();
  return { lastRowId: result.meta?.last_row_id };
}

// ===== API Handlers =====
async function getTodos(db, url) {
  const userId = url.searchParams.get('user_id') || 'default';
  const todos = await dbFetchAll(db, 
    'SELECT id, user_id, text, done, icon, created_at FROM todos WHERE user_id = ? ORDER BY created_at DESC', 
    [userId]
  );
  return jsonResponse(todos);
}

async function createTodo(db, request) {
  const { user_id = 'default', text, icon = 'fa-heart' } = await request.json();
  if (!text) return jsonResponse({ error: 'Text required' }, 400);
  const result = await dbExecute(db, 
    'INSERT INTO todos (user_id, text, done, icon) VALUES (?, ?, 0, ?)', 
    [user_id, text, icon]
  );
  return jsonResponse({ success: true, id: result.lastRowId });
}

async function updateTodo(db, request, id) {
  const { done } = await request.json();
  await db.prepare('UPDATE todos SET done = ? WHERE id = ?').bind(done ? 1 : 0, id).run();
  return jsonResponse({ success: true });
}

async function deleteTodo(db, id) {
  await db.prepare('DELETE FROM todos WHERE id = ?').bind(id).run();
  return jsonResponse({ success: true });
}

// ===== Static HTML Content =====
const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Just Blue to-do</title>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        :root { --p: #ec4899; --s: #8b5cf6; --bg: linear-gradient(135deg,#fce7f3 0%,#e0f2fe 50%,#fce7f3 100%); }
        body { font-family: 'Poppins',sans-serif; background: var(--bg); min-height: 100vh; }
        .kitty-bg { position: fixed; inset: 0; background: url('https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=1920&q=80') center/cover; opacity: .06; pointer-events: none; }
        .layout { display: flex; position: relative; z-index: 1; }
        .sidebar { width: 70px; background: linear-gradient(180deg,var(--p),#db2777); border-radius: 0 25px 25px 0; padding: 25px 0; display: flex; flex-direction: column; align-items: center; position: fixed; height: 100vh; }
        .logo { width: 45px; height: 45px; background: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 30px; }
        .logo i { color: var(--p); font-size: 20px; }
        .nav-item { width: 45px; height: 45px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.8); margin: 6px 0; text-decoration: none; transition: .3s; }
        .nav-item:hover, .nav-item.active { background: rgba(255,255,255,.2); color: #fff; }
        .main { margin-left: 70px; padding: 30px; width: calc(100% - 70px); max-width: 600px; margin: 0 auto; }
        header { text-align: center; margin-bottom: 30px; }
        header h1 { color: #db2777; font-size: 26px; margin-bottom: 5px; background: linear-gradient(135deg,#fff 0%,rgba(255,255,255,.9) 100%); padding: 15px 30px; border-radius: 50px; box-shadow: 0 8px 32px rgba(236,72,153,.2); display: inline-block; }
        #date { color: #64748b; font-size: 13px; margin-top: 15px; }
        .heart-window-container { display: flex; justify-content: center; margin-bottom: 25px; }
        .heart-window { width: 350px; height: 320px; background: linear-gradient(135deg,#ec4899 0%,#f472b6 50%,#db2777 100%); border-radius: 30px; position: relative; transform: rotate(-2deg); box-shadow: 0 20px 50px rgba(236,72,153,.3); display: flex; align-items: center; justify-content: center; }
        .heart-content { width: 90%; height: 85%; background: rgba(255,255,255,.95); border-radius: 20px; padding: 20px; display: flex; flex-direction: column; }
        .heart-header { display: flex; align-items: center; gap: 10px; margin-bottom: 15px; color: #db2777; font-weight: 600; }
        textarea { width: 100%; flex: 1; border: 2px solid #fce7f3; border-radius: 12px; padding: 15px; font-family: inherit; resize: none; margin-bottom: 15px; }
        textarea:focus { outline: none; border-color: #ec4899; }
        button { background: linear-gradient(135deg,#ec4899 0%,#db2777 100%); color: white; border: none; padding: 12px 24px; border-radius: 25px; font-size: 16px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; }
        button:hover { transform: translateY(-2px); box-shadow: 0 5px 20px rgba(236,72,153,.4); }
        .progress-bar { background: white; height: 50px; border-radius: 25px; display: flex; align-items: center; padding: 0 20px; margin-bottom: 25px; box-shadow: 0 4px 15px rgba(0,0,0,.05); position: relative; overflow: hidden; }
        .progress-fill { position: absolute; left: 0; top: 0; height: 100%; background: linear-gradient(90deg,#ec4899,#8b5cf6); border-radius: 25px; transition: width .3s; opacity: .2; }
        .progress-bar span { position: relative; z-index: 1; font-weight: 600; color: #4a5568; width: 100%; text-align: center; }
        .filters { display: flex; gap: 10px; justify-content: center; margin-bottom: 20px; }
        .filter-btn { background: white; border: 2px solid #e2e8f0; padding: 10px 25px; border-radius: 25px; cursor: pointer; font-weight: 500; color: #64748b; }
        .filter-btn.active { background: linear-gradient(135deg,#ec4899,#8b5cf6); color: white; border-color: transparent; }
        #list { list-style: none; }
        #list li { background: white; border-radius: 15px; padding: 15px 20px; margin-bottom: 12px; display: flex; align-items: center; gap: 15px; box-shadow: 0 2px 10px rgba(0,0,0,.05); animation: slideIn .3s ease; }
        @keyframes slideIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        #list li.done { opacity: .6; }
        #list li.done .task-text { text-decoration: line-through; }
        .task-icon { width: 40px; height: 40px; background: linear-gradient(135deg,#fce7f3,#e0f2fe); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; }
        .task-icon.done { background: linear-gradient(135deg,#86efac,#4ade80); }
        .task-content { flex: 1; }
        .task-text { font-weight: 500; color: #2d3748; margin-bottom: 3px; }
        .task-time { font-size: 12px; color: #a0aec0; }
        .task-btns { display: flex; gap: 8px; }
        .task-btn { width: 35px; height: 35px; border-radius: 50%; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 14px; }
        .task-btn.check { background: linear-gradient(135deg,#86efac,#4ade80); color: white; }
        .task-btn.uncheck { background: linear-gradient(135deg,#fcd34d,#fbbf24); color: white; }
        .task-btn.del { background: linear-gradient(135deg,#fca5a5,#ef4444); color: white; }
        .bottom-bar { background: white; border-radius: 15px; padding: 20px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 15px rgba(0,0,0,.05); margin-top: 20px; }
        .bottom-bar span { color: #64748b; }
        .bottom-bar button { background: linear-gradient(135deg,#fca5a5,#ef4444); padding: 8px 16px; font-size: 14px; }
        @media (max-width: 600px) { .main { margin-left: 60px; padding: 20px; } .sidebar { width: 60px; } .heart-window { width: 280px; height: 260px; } }
    </style>
</head>
<body>
    <div class="kitty-bg"></div>
    <div class="layout">
        <aside class="sidebar">
            <div class="logo"><i class="fas fa-heart"></i></div>
            <nav>
                <a href="#" class="nav-item active" data-view="all"><i class="fas fa-home"></i></a>
                <a href="#" class="nav-item" data-view="active"><i class="fas fa-list-ul"></i></a>
                <a href="#" class="nav-item" data-view="completed"><i class="fas fa-check-circle"></i></a>
            </nav>
        </aside>
        <main class="main">
            <header>
                <h1>Just Blue to-do</h1>
                <p id="date"></p>
            </header>
            <div class="heart-window-container">
                <div class="heart-window">
                    <div class="heart-content">
                        <div class="heart-header">
                            <i class="fas fa-heart"></i>
                            <span>Add New</span>
                        </div>
                        <textarea id="input" placeholder="Write something sweet..."></textarea>
                        <button id="add"><i class="fas fa-plus"></i> Add Task</button>
                    </div>
                </div>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" id="progressFill"></div>
                <span id="progressText">0% Complete</span>
            </div>
            <div class="filters">
                <button class="filter-btn active" data-filter="all">All</button>
                <button class="filter-btn" data-filter="active">Active</button>
                <button class="filter-btn" data-filter="completed">Completed</button>
            </div>
            <ul id="list"></ul>
            <div class="bottom-bar">
                <span><span id="left">0</span> tasks left</span>
                <button id="clear">Clear Completed</button>
            </div>
        </main>
    </div>
    <audio id="music" loop><source src="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112338.mp3" type="audio/mpeg"></audio>
    <script>
        const API_URL = '/api';
        const USER_ID = localStorage.getItem('todo_user_id') || 'user_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('todo_user_id', USER_ID);
        let todos = [], filter = 'all';
        const icons = ['fa-heart','fa-star','fa-sun','fa-moon','fa-cloud','fa-leaf','fa-music','fa-bolt','fa-gem','fa-star-half-alt'];
        document.getElementById('date').textContent = new Date().toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
        function getIcon(){return icons[Math.floor(Math.random()*icons.length)]}
        async function fetchTodos(){try{const r=await fetch(\`\${API_URL}/todos?user_id=\${USER_ID}\`);if(r.ok){todos=await r.json();render()}}catch(e){console.error(e)}}
        async function saveTodo(t,e){try{const r=await fetch(\`\${API_URL}/todos\`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({user_id:USER_ID,text:t,icon:e})});if(r.ok){await fetchTodos()}}catch(e){console.error(e)}}
        async function updateTodo(i,d){try{await fetch(\`\${API_URL}/todos/\${i}\`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({done:d})});await fetchTodos()}catch(e){console.error(e)}}
        async function deleteTodo(i){try{await fetch(\`\${API_URL}/todos/\${i}\`,{method:'DELETE'});await fetchTodos()}catch(e){console.error(e)}}
        function render(){let t=todos;'active'===filter?t=todos.filter(t=>!t.done):'completed'===filter&&(t=todos.filter(t=>t.done));document.getElementById('list').innerHTML=t.map(t=>\`<li class="\${t.done?'done':''}"><div class="task-icon \${t.done?'done':''}"><i class="fas \${t.icon||'fa-heart'}"></i></div><div class="task-content"><div class="task-text">\${t.text}</div><div class="task-time">\${new Date(t.created_at).toLocaleTimeString()}</div></div><div class="task-btns"><button class="task-btn \${t.done?'uncheck':'check'}" onclick="toggleTodo(\${t.id},\${!t.done})"><i class="fas fa-\${t.done?'undo':'check'}"></i></button><button class="task-btn del" onclick="deleteTodo(\${t.id})"><i class="fas fa-trash"></i></button></div></li>\`).join('');document.getElementById('left').textContent=todos.filter(t=>!t.done).length;const p=todos.length?Math.round(todos.filter(t=>t.done).length/todos.length*100):0;document.getElementById('progressFill').style.width=p+'%';document.getElementById('progressText').textContent=\`\${p}% Complete\`}
        window.toggleTodo=async(i,d)=>{await updateTodo(i,d)};
        document.getElementById('add').addEventListener('click',async()=>{const t=document.getElementById('input').value.trim();if(t){await saveTodo(t,getIcon());document.getElementById('input').value=''}});
        document.getElementById('input').addEventListener('keydown',e=>{if(e.key==='Enter')document.getElementById('add').click()});
        document.getElementById('clear').addEventListener('click',async()=>{for(const t of todos.filter(t=>t.done))await deleteTodo(t.id);await fetchTodos()});
        document.querySelectorAll('.filter-btn').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.filter-btn').forEach(b=>b.classList.remove('active'));b.classList.add('active');filter=b.dataset.filter;render()}));
        document.querySelectorAll('.nav-item').forEach(n=>n.addEventListener('click',e=>{e.preventDefault();document.querySelectorAll('.nav-item').forEach(i=>i.classList.remove('active'));n.classList.add('active');filter=n.dataset.view;document.querySelectorAll('.filter-btn').forEach(b=>{b.classList.remove('active');b.dataset.filter===filter&&b.classList.add('active')});render()}));
        document.addEventListener('click',()=>{const m=document.getElementById('music');if(m.paused){m.volume=.1;m.play().catch(()=>{})}},{once:true});
        fetchTodos();
        setInterval(fetchTodos,10000);
    </script>
</body>
</html>`;

// Main Worker Handler
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    
    // Handle CORS
    if (method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }
    
    // API Routes
    if (path === '/api/todos' && method === 'GET') {
      return await getTodos(env.DB, url);
    }
    if (path === '/api/todos' && method === 'POST') {
      return await createTodo(env.DB, request);
    }
    const todoMatch = path.match(/^\/api\/todos\/(\d+)$/);
    if (todoMatch) {
      const id = parseInt(todoMatch[1]);
      if (method === 'PUT') return await updateTodo(env.DB, request, id);
      if (method === 'DELETE') return await deleteTodo(env.DB, id);
    }
    
    // Serve static HTML for root and all other paths
    return new Response(htmlContent, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
};
