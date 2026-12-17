// 1) Remplace ces deux valeurs par celles de ton projet Supabase.
// Ne mets JAMAIS la clé "service_role" ici. Utilise uniquement la clé anon/publishable.
const SUPABASE_URL = "https://nkgrumwzmpuvbebfycct.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Fkw2WaH7rFw4Aip7K7jmTg_Gr78SF-b";

const loginView = document.getElementById("loginView");
const adminView = document.getElementById("adminView");
const loginMessage = document.getElementById("loginMessage");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logout");
let db = null;
let currentUser = null;

function message(el, text, kind="") {
  el.textContent = text;
  el.className = "notice" + (kind ? " " + kind : "");
  el.classList.remove("hidden");
}
function hide(el){ el.classList.add("hidden"); }

function configured() {
  return SUPABASE_URL.startsWith("https://") &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_URL.includes("COLLE_ICI") &&
    !SUPABASE_ANON_KEY.includes("COLLE_ICI");
}

function safeText(value) {
  return String(value ?? "");
}

async function start() {
  if (!configured()) {
    message(loginMessage, "Configuration nécessaire : ouvre admin.js et ajoute l'URL de ton projet Supabase ainsi que sa clé anon/publishable.");
    loginBtn.disabled = true;
    return;
  }
  if (!window.supabase?.createClient) {
    message(loginMessage, "Impossible de charger la bibliothèque Supabase. Vérifie ta connexion internet puis recharge la page.", "error");
    return;
  }
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  loginBtn.addEventListener("click", login);
  logoutBtn.addEventListener("click", logout);
  document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === btn));
    document.querySelectorAll(".section").forEach(x => x.classList.toggle("active", x.id === btn.dataset.tab));
  }));
  document.getElementById("resourceForm").addEventListener("submit", saveResource);
  document.getElementById("resetForm").addEventListener("click", resetResourceForm);
  document.getElementById("settingsForm").addEventListener("submit", saveSettings);

  const { data: { session } } = await db.auth.getSession();
  if (session) await checkAdmin();
  db.auth.onAuthStateChange((_event, sessionNow) => {
    if (sessionNow) setTimeout(checkAdmin, 0);
    else showLogin();
  });
}

async function login() {
  loginBtn.disabled = true;
  const { error } = await db.auth.signInWithOAuth({
    provider: "discord",
    options: { redirectTo: window.location.origin + window.location.pathname }
  });
  if (error) message(loginMessage, "Connexion impossible : " + error.message, "error");
  loginBtn.disabled = false;
}

async function logout() {
  await db.auth.signOut();
  showLogin();
}

function showLogin() {
  currentUser = null;
  adminView.classList.add("hidden");
  loginView.classList.remove("hidden");
  logoutBtn.classList.add("hidden");
}

async function checkAdmin() {
  const { data: { user }, error: userError } = await db.auth.getUser();
  if (userError || !user) return showLogin();
  currentUser = user;
  const { data, error } = await db.from("ns_admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error || !data) {
    await db.auth.signOut();
    showLogin();
    message(loginMessage, "Ce compte Discord n'est pas autorisé comme administrateur. Ajoute son UUID dans la table ns_admin_users depuis le SQL Editor Supabase.", "error");
    return;
  }
  loginView.classList.add("hidden");
  adminView.classList.remove("hidden");
  logoutBtn.classList.remove("hidden");
  document.getElementById("welcome").textContent = "Connecté : " + (user.user_metadata?.full_name || user.user_metadata?.name || user.email || "Administrateur");
  await Promise.all([loadResources(), loadSettings()]);
}

async function loadResources() {
  const list = document.getElementById("resourceList");
  list.replaceChildren();
  const { data, error } = await db.from("ns_resources").select("*").order("created_at", { ascending: false });
  if (error) { list.textContent = "Erreur de chargement : " + error.message; return; }
  if (!data?.length) { const p=document.createElement("p"); p.className="empty"; p.textContent="Aucune ressource pour le moment."; list.append(p); return; }
  data.forEach(item => {
    const row = document.createElement("div"); row.className="resource";
    const info=document.createElement("div");
    const title=document.createElement("strong"); title.textContent=item.title;
    const sub=document.createElement("small"); sub.textContent=(item.access_type === "vip" ? "VIP" : "Gratuit") + " · " + (item.category || "Sans catégorie");
    info.append(title,sub);
    const actions=document.createElement("div"); actions.className="actions";
    const edit=document.createElement("button"); edit.className="secondary"; edit.textContent="Modifier"; edit.addEventListener("click",()=>editResource(item));
    const del=document.createElement("button"); del.className="danger"; del.textContent="Supprimer"; del.addEventListener("click",()=>deleteResource(item.id,item.title));
    actions.append(edit,del); row.append(info,actions); list.append(row);
  });
}

async function saveResource(event) {
  event.preventDefault();
  const id=document.getElementById("resourceId").value;
  const record={
    title:document.getElementById("title").value.trim(),
    category:document.getElementById("category").value.trim(),
    description:document.getElementById("description").value.trim(),
    access_type:document.getElementById("type").value,
    image_url:document.getElementById("image_url").value.trim() || null,
    download_url:document.getElementById("download_url").value.trim() || null
  };
  const query = id ? db.from("ns_resources").update(record).eq("id",id) : db.from("ns_resources").insert(record);
  const { error } = await query;
  const box=document.getElementById("resourceMessage");
  if(error){message(box,"Enregistrement impossible : "+error.message,"error");return;}
  message(box,"Ressource enregistrée.","success"); resetResourceForm(); await loadResources();
}

function editResource(item) {
  document.getElementById("resourceId").value=item.id;
  document.getElementById("title").value=item.title || "";
  document.getElementById("category").value=item.category || "";
  document.getElementById("description").value=item.description || "";
  document.getElementById("type").value=item.access_type || "free";
  document.getElementById("image_url").value=item.image_url || "";
  document.getElementById("download_url").value=item.download_url || "";
  document.getElementById("resourceForm").scrollIntoView({behavior:"smooth"});
}
function resetResourceForm() {
  document.getElementById("resourceForm").reset();
  document.getElementById("resourceId").value="";
}
async function deleteResource(id,title) {
  if(!confirm('Supprimer "'+title+'" ?')) return;
  const {error}=await db.from("ns_resources").delete().eq("id",id);
  if(error){message(document.getElementById("resourceMessage"),"Suppression impossible : "+error.message,"error");return;}
  await loadResources();
}

async function loadSettings() {
  const {data,error}=await db.from("ns_settings").select("key,value");
  if(error){message(document.getElementById("settingsMessage"),"Lecture des paramètres impossible : "+error.message,"error");return;}
  const values=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));
  ["store_name","hero_title","hero_text","accent_color","discord_url"].forEach(key=>{
    if(values[key] !== undefined) document.getElementById(key).value=values[key];
  });
}
async function saveSettings(event) {
  event.preventDefault();
  const keys=["store_name","hero_title","hero_text","accent_color","discord_url"];
  const rows=keys.map(key=>({key,value:document.getElementById(key).value.trim()}));
  const {error}=await db.from("ns_settings").upsert(rows,{onConflict:"key"});
  if(error){message(document.getElementById("settingsMessage"),"Sauvegarde impossible : "+error.message,"error");return;}
  message(document.getElementById("settingsMessage"),"Paramètres sauvegardés dans Supabase. La page publique devra ensuite être reliée à ces paramètres.","success");
}

start().catch(err => message(loginMessage, "Erreur : " + err.message, "error"));
