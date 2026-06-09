let users = JSON.parse(localStorage.getItem("users")) || [];
let currentUser = null;

// 🔹 safeguard: اگر users از قبل ذخیره شده، مطمئن شو sessions همیشه آرایه است
users = users.map(u => ({ ...u, sessions: u.sessions || [] }));

let timer = { start: null, running: false };
const MAX_SESSION = 2 * 60 * 60 * 1000; // 2 hours

const app = document.getElementById("app");

// ---------------- SPLASH ----------------
app.innerHTML = `
<div class="center">
  <div class="logo">NeuraStudy</div>
</div>
`;

setTimeout(() => renderLogin(), 3000);

// ---------------- VALIDATION ----------------
function isValidUsername(name) {
  return /^[a-zA-Z0-9_]+$/.test(name);
}

function isValidEmailOrPhone(val) {
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phone = /^[0-9]{10,15}$/;
  return email.test(val) || phone.test(val);
}

// ---------------- LOGIN ----------------
function renderLogin() {
  app.innerHTML = `
    <div class="center">
      <h3>Login</h3>
      <input id="username" placeholder="Username (English only)">
      <input id="contact" placeholder="Email or Phone">
      <input id="password" type="password" placeholder="Password">
      <button class="btn" onclick="login()">Enter</button>
    </div>
  `;
}

function login() {
  const nameEl = document.getElementById("username");
  const contactEl = document.getElementById("contact");
  const passEl = document.getElementById("password");

  if (!nameEl || !contactEl || !passEl) {
    alert("صفحه هنوز آماده نشده");
    return;
  }

  const name = nameEl.value.trim();
  const contact = contactEl.value.trim();
  const pass = passEl.value.trim();

  if (!isValidUsername(name)) return alert("Username must be English");
  if (!isValidEmailOrPhone(contact)) return alert("Invalid email or phone");
  if (!pass) return alert("Password required");

  let user = users.find(u => u.name === name);

  if (!user) {
    user = {
      id: Date.now(),
      name,
      contact,
      pass,
      totalTime: 0,
      sessionTime: 0,
      goalTime: 60*60*1000, // 1h
      sessions: []
    };
    users.push(user);
  }

  // 🔹 safeguard اگر user قدیمی بدون sessions
  if (!user.sessions) user.sessions = [];

  currentUser = user;
  saveUsers();
  renderApp();
}

window.login = login;

// ---------------- TIMER ----------------
function startTimer() {
  if (!timer.running) {
    timer.start = Date.now();
    timer.running = true;
  }
}

function saveTimer() {
  if (!timer.running) return;

  let diff = Date.now() - timer.start;

  if (diff > MAX_SESSION) {
    diff = MAX_SESSION;
    alert("Max session is 2 hours");
  }

  timer.running = false;

  // ذخیره session
  const today = new Date().toLocaleDateString("en-CA");
  currentUser.sessions.push({ time: diff, date: today });
  currentUser.totalTime += diff;
  currentUser.sessionTime += diff;

  saveUsers();
  renderApp();
}

window.startTimer = startTimer;
window.saveTimer = saveTimer;

// ---------------- STORAGE ----------------
function saveUsers() {
  localStorage.setItem("users", JSON.stringify(users));
}

// ---------------- RANKING ----------------
function getRanking() {
  return [...users].sort((a,b)=>b.totalTime - a.totalTime);
}

// ---------------- PROGRESS ----------------
function getProgress(u) {
  const current = u.sessionTime + (timer.running && u.id===currentUser.id ? Date.now() - timer.start : 0);
  return Math.min(100, (current / u.goalTime) * 100);
}

// ---------------- AVERAGE ----------------
function getAverage(u) {
  if (!u.sessions) u.sessions = [];   // 🔹 safeguard
  if (!u.sessions.length) return 0;
  const total = u.sessions.reduce((sum,s)=>sum+s.time,0);
  const uniqueDays = new Set(u.sessions.map(s=>s.date)).size;
  return uniqueDays ? total/uniqueDays : 0;
}

function formatHours(ms) {
  const hours = ms / (1000*60*60);
  return hours.toFixed(2);
}

// ---------------- FORMAT TIMER ----------------
function format(ms) {
  const s = Math.floor(ms/1000);
  const h = String(Math.floor(s/3600)).padStart(2,"0");
  const m = String(Math.floor((s%3600)/60)).padStart(2,"0");
  const sec = String(s%60).padStart(2,"0");
  return `${h}:${m}:${sec}`;
}

// ---------------- APP ----------------
function renderApp() {
  const ranking = getRanking();
  const liveSession = timer.running ? Date.now() - timer.start : 0;

  app.innerHTML = `
    <div class="center">

      <h3>User: ${currentUser.name}</h3>

      <div class="timer">
        ${format(liveSession)}
      </div>

      <button class="btn" onclick="startTimer()">Start</button>
      <button class="btn" onclick="saveTimer()">Save</button>

      <!-- PROGRESS -->
      <div class="progress-container">
        <div class="progress-bar" style="width:${getProgress(currentUser)}%"></div>
      </div>

      <!-- ANALYTICS -->
      <div class="card">
        <h4>تحلیل مطالعه شما</h4>
        <div>میانگین مطالعه روزانه: ${formatHours(getAverage(currentUser))} ساعت</div>
        <small>این عدد نشان‌دهنده روند ثابت و پیش‌بینی‌پذیر مطالعه شماست.</small>
      </div>

      <!-- RANKING -->
      <div class="card">
        <h4>Ranking</h4>
        ${ranking.map((u,i)=>`
          <div>${i+1}. ${u.name} — ${format(u.totalTime + (timer.running && u.id===currentUser.id ? liveSession : 0))}</div>
        `).join("")}
      </div>

    </div>
  `;
}

// ---------------- LIVE UPDATE ----------------
setInterval(()=>{
  if(currentUser && timer.running) renderApp();
}, 500);