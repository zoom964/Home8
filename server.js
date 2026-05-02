/* ═══════════════════════════════════════════════════════════════
   IL Real Estate OS — Backend Server
   Express + SQLite + JWT + bcrypt + multer
═══════════════════════════════════════════════════════════════ */
require('dotenv').config();
const express = require('express');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

if (!process.env.JWT_SECRET) {
  console.error('\n  ✗ FATAL: JWT_SECRET is not set in environment.\n  Create a .env file — see .env.example\n');
  process.exit(1);
}
const JWT_SECRET = process.env.JWT_SECRET;

// ═══ DIRS ═══
const uploadsDir = path.join(__dirname, 'uploads');
const publicDir = path.join(__dirname, 'public');
[uploadsDir, publicDir].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });

// ═══ DATABASE ═══
const db = new Database(path.join(__dirname, 'il.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'sales',
    phone TEXT DEFAULT '',
    department TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    avatar TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    created_by TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS units (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    project TEXT DEFAULT '',
    type TEXT DEFAULT 'شقة',
    rooms INTEGER DEFAULT 0,
    bathrooms INTEGER DEFAULT 1,
    area REAL DEFAULT 0,
    floor INTEGER DEFAULT 0,
    price REAL DEFAULT 0,
    finishing TEXT DEFAULT '',
    payment_plan TEXT DEFAULT '',
    description TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    status TEXT DEFAULT 'available',
    owner TEXT DEFAULT '',
    assigned_to TEXT DEFAULT '',
    featured INTEGER DEFAULT 0,
    featured_start TEXT DEFAULT '',
    featured_end TEXT DEFAULT '',
    important INTEGER DEFAULT 0,
    ad_budget REAL DEFAULT 0,
    publish_status TEXT DEFAULT 'draft',
    developer TEXT DEFAULT '',
    location TEXT DEFAULT '',
    address TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    created_by TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS clients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    status TEXT DEFAULT 'warm',
    source TEXT DEFAULT 'other',
    assigned_to TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    follow_up TEXT DEFAULT '',
    project TEXT DEFAULT '',
    type TEXT DEFAULT 'شقة',
    qualified INTEGER DEFAULT 0,
    visited INTEGER DEFAULT 0,
    signed INTEGER DEFAULT 0,
    interactions INTEGER DEFAULT 0,
    last_contact TEXT DEFAULT '',
    quality INTEGER DEFAULT 50,
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    created_by TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    priority TEXT DEFAULT 'medium',
    task_type TEXT DEFAULT 'general',
    department TEXT DEFAULT '',
    assigned_to TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    due_date TEXT DEFAULT '',
    start_date TEXT DEFAULT '',
    started_at TEXT DEFAULT '',
    completed_at TEXT DEFAULT '',
    completion_notes TEXT DEFAULT '',
    is_daily INTEGER DEFAULT 0,
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS task_attachments (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    file_id TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    platform TEXT DEFAULT 'facebook',
    status TEXT DEFAULT 'active',
    leads INTEGER DEFAULT 0,
    qualified_leads INTEGER DEFAULT 0,
    budget REAL DEFAULT 0,
    spent REAL DEFAULT 0,
    reach INTEGER DEFAULT 0,
    impressions INTEGER DEFAULT 0,
    messages INTEGER DEFAULT 0,
    calls INTEGER DEFAULT 0,
    cpl REAL DEFAULT 0,
    roas REAL DEFAULT 0,
    assigned_sales TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    start_date TEXT DEFAULT '',
    end_date TEXT DEFAULT '',
    objective TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS campaign_requests (
    id TEXT PRIMARY KEY,
    requested_by TEXT NOT NULL,
    unit_id TEXT DEFAULT '',
    campaign_type TEXT DEFAULT '',
    objective TEXT DEFAULT '',
    target_audience TEXT DEFAULT '',
    city_area TEXT DEFAULT '',
    price_range TEXT DEFAULT '',
    content_type TEXT DEFAULT '',
    summary TEXT DEFAULT '',
    cta TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    budget REAL DEFAULT 0,
    platform TEXT DEFAULT 'facebook',
    marketing_notes TEXT DEFAULT '',
    rejected_reason TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    original_name TEXT DEFAULT '',
    size_bytes INTEGER DEFAULT 0,
    size_label TEXT DEFAULT '',
    file_type TEXT DEFAULT 'document',
    mime_type TEXT DEFAULT '',
    url TEXT DEFAULT '',
    linked_to TEXT DEFAULT '',
    linked_type TEXT DEFAULT '',
    folder TEXT DEFAULT 'عام',
    status TEXT DEFAULT 'pending',
    uploaded_by TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    from_user TEXT NOT NULL,
    to_user TEXT NOT NULL,
    text TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY,
    client_id TEXT DEFAULT '',
    client_name TEXT DEFAULT '',
    sales_id TEXT DEFAULT '',
    visit_date TEXT DEFAULT '',
    signed INTEGER DEFAULT 0,
    notes TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT DEFAULT '',
    type TEXT DEFAULT 'info',
    priority TEXT DEFAULT 'normal',
    target_roles TEXT DEFAULT '[]',
    target_user TEXT DEFAULT '',
    link TEXT DEFAULT '',
    is_read INTEGER DEFAULT 0,
    created_by TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT DEFAULT '',
    user_name TEXT DEFAULT '',
    action TEXT NOT NULL,
    entity_type TEXT DEFAULT '',
    entity_id TEXT DEFAULT '',
    target TEXT DEFAULT '',
    details TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS client_comments (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    text TEXT NOT NULL,
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS unit_comments (
    id TEXT PRIMARY KEY,
    unit_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    text TEXT NOT NULL,
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sales_activity (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    activity_date TEXT NOT NULL,
    contacts INTEGER DEFAULT 0,
    follow_ups INTEGER DEFAULT 0,
    visits INTEGER DEFAULT 0,
    bookings INTEGER DEFAULT 0,
    deals INTEGER DEFAULT 0,
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#3B82F6',
    created_by TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS client_contacts (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    client_name TEXT DEFAULT '',
    user_id TEXT NOT NULL,
    user_name TEXT DEFAULT '',
    note TEXT DEFAULT '',
    contact_date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS client_interactions (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    client_name TEXT DEFAULT '',
    user_id TEXT NOT NULL,
    user_name TEXT DEFAULT '',
    type TEXT DEFAULT 'call',
    outcome TEXT DEFAULT 'no_answer',
    note TEXT DEFAULT '',
    next_follow_up TEXT DEFAULT '',
    pipeline_stage_before TEXT DEFAULT '',
    pipeline_stage_after TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT DEFAULT '',
    updated_at TEXT DEFAULT (datetime('now')),
    updated_by TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS smart_alerts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT DEFAULT '',
    priority TEXT DEFAULT 'normal',
    category TEXT DEFAULT 'general',
    entity_type TEXT DEFAULT '',
    entity_id TEXT DEFAULT '',
    target_user TEXT DEFAULT '',
    target_role TEXT DEFAULT '',
    action_url TEXT DEFAULT '',
    dedup_key TEXT DEFAULT '',
    is_read INTEGER DEFAULT 0,
    dismissed_at TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS client_unit_matches (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    unit_id TEXT NOT NULL,
    score INTEGER DEFAULT 0,
    reasons_json TEXT DEFAULT '[]',
    negatives_json TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE (client_id, unit_id)
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    key TEXT UNIQUE NOT NULL,
    color TEXT DEFAULT '#0A3D62',
    description TEXT DEFAULT '',
    is_active INTEGER DEFAULT 1,
    sort_order INTEGER DEFAULT 0,
    created_by TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// ═══ MIGRATIONS ═══
try { db.exec('ALTER TABLE clients ADD COLUMN group_id TEXT DEFAULT ""'); } catch(e) {}
try { db.exec('ALTER TABLE users ADD COLUMN director_note TEXT DEFAULT ""'); } catch(e) {}
try { db.exec('ALTER TABLE users ADD COLUMN rating INTEGER DEFAULT 0'); } catch(e) {}
try { db.exec('ALTER TABLE campaign_requests ADD COLUMN unit_code TEXT DEFAULT ""'); } catch(e) {}
try { db.exec('ALTER TABLE campaign_requests ADD COLUMN custom_unit_data TEXT DEFAULT ""'); } catch(e) {}
// Phase 2 migrations
try { db.exec('ALTER TABLE clients ADD COLUMN pipeline_stage TEXT DEFAULT "new"'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN next_follow_up TEXT DEFAULT ""'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN phone2 TEXT DEFAULT ""'); } catch(e) {}
// Phase 3-A migrations
try { db.exec('ALTER TABLE clients ADD COLUMN budget_min REAL DEFAULT 0'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN budget_max REAL DEFAULT 0'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN preferred_area_min REAL DEFAULT 0'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN preferred_area_max REAL DEFAULT 0'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN preferred_rooms INTEGER DEFAULT 0'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN preferred_location TEXT DEFAULT ""'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN preferred_payment_plan TEXT DEFAULT ""'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN preferred_project TEXT DEFAULT ""'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN preferred_unit_type TEXT DEFAULT ""'); } catch(e) {}
try { db.exec('ALTER TABLE clients ADD COLUMN interested_unit_id TEXT DEFAULT ""'); } catch(e) {}

// ═══ DEFAULT PROJECTS ═══
const defaultProjects = [
  { id:'proj-nour',    name:'نور سيتي',           key:'nour',    color:'#3B82F6', order:1 },
  { id:'proj-madenty', name:'مدينتي',              key:'madenty', color:'#10B981', order:2 },
  { id:'proj-capital', name:'العاصمة الإدارية',   key:'capital', color:'#8B5CF6', order:3 },
  { id:'proj-company', name:'وحدات الشركة',        key:'company', color:'#F59E0B', order:4 },
];
const projStmt2 = db.prepare('INSERT OR IGNORE INTO projects (id,name,key,color,sort_order,created_by) VALUES (?,?,?,?,?,?)');
for (const p of defaultProjects) projStmt2.run(p.id, p.name, p.key, p.color, p.order, 'system');

// ═══ SEED ═══
const seedDatabase = () => {
  const count = db.prepare('SELECT COUNT(*) as c FROM users WHERE is_deleted=0').get().c;
  if (count > 0) return;

  const users = [
    { id:'dir-1', name:'أحمد الدايم', email:'admin@il.com', pw:'admin123', role:'director', phone:'01000000001', dept:'الإدارة' },
    { id:'mkt-1', name:'سارة محمود', email:'sara@il.com', pw:'123456', role:'marketing', phone:'01000000002', dept:'التسويق' },
    { id:'sal-1', name:'محمد عادل', email:'sales@il.com', pw:'123456', role:'sales', phone:'01000000003', dept:'المبيعات' },
    { id:'sal-2', name:'نور أحمد', email:'nour@il.com', pw:'123456', role:'sales', phone:'01000000010', dept:'المبيعات' },
    { id:'pho-1', name:'كريم علي', email:'photo@il.com', pw:'123456', role:'photographer', phone:'01000000004', dept:'التصوير' },
    { id:'des-1', name:'نهى حسن', email:'design@il.com', pw:'123456', role:'designer', phone:'01000000005', dept:'التصميم' },
    { id:'edi-1', name:'عمر فاروق', email:'editor@il.com', pw:'123456', role:'editor', phone:'01000000006', dept:'المونتاج' },
    { id:'rec-1', name:'دينا سامي', email:'rec@il.com', pw:'123456', role:'reception', phone:'01000000007', dept:'الاستقبال' },
    { id:'dat-1', name:'مروة إبراهيم', email:'data@il.com', pw:'123456', role:'data_entry', phone:'01000000009', dept:'إدخال البيانات' },
  ];
  const uStmt = db.prepare(`INSERT OR IGNORE INTO users (id,name,email,password,role,status,phone,department) VALUES (?,?,?,?,?,?,?,?)`);
  for (const u of users) uStmt.run(u.id, u.name, u.email, bcrypt.hashSync(u.pw, 10), u.role, 'approved', u.phone, u.dept);

  const today = new Date().toISOString().split('T')[0];
  const units = [
    { id:'u1',code:'NC-A-101',project:'nour',type:'شقة',rooms:3,area:145,floor:1,price:2500000,status:'available',owner:'شركة النور',asgn:'sal-1',featured:1,important:1 },
    { id:'u2',code:'NC-A-201',project:'nour',type:'شقة',rooms:2,area:110,floor:2,price:1900000,status:'reserved',owner:'شركة النور',asgn:'sal-1',featured:0,important:0 },
    { id:'u3',code:'EL-B-301',project:'capital',type:'دوبلكس',rooms:4,area:220,floor:3,price:5200000,status:'available',owner:'مجموعة إيليت',asgn:'',featured:1,important:1 },
    { id:'u4',code:'EL-B-101',project:'capital',type:'شقة',rooms:3,area:160,floor:1,price:3100000,status:'sold',owner:'مجموعة إيليت',asgn:'sal-1',featured:0,important:0 },
    { id:'u5',code:'MD-D-101',project:'madenty',type:'فيلا',rooms:6,area:450,floor:1,price:15000000,status:'available',owner:'مدينتي',asgn:'sal-2',featured:0,important:1 },
    { id:'u6',code:'CP-A-201',project:'company',type:'مكتب',rooms:4,area:200,floor:2,price:4500000,status:'available',owner:'IL العقارية',asgn:'',featured:1,important:1 },
  ];
  const utStmt = db.prepare(`INSERT OR IGNORE INTO units (id,code,project,type,rooms,area,floor,price,status,owner,assigned_to,featured,important,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'dir-1')`);
  for (const u of units) utStmt.run(u.id,u.code,u.project,u.type,u.rooms,u.area,u.floor,u.price,u.status,u.owner,u.asgn,u.featured,u.important);

  const clients = [
    { id:'c1',name:'منى السيد',phone:'01111111111',email:'mona@mail.com',status:'hot',source:'facebook',asgn:'sal-1',notes:'مهتمة بـ3 غرف',fu:today,proj:'nour',type:'شقة',q:1,v:0,s:0,int:3,lc:'2026-04-03',ql:85 },
    { id:'c2',name:'إبراهيم حسن',phone:'01222222222',email:'',status:'warm',source:'instagram',asgn:'sal-1',notes:'يبحث عن استثمار',fu:'2026-04-06',proj:'madenty',type:'شقة',q:1,v:1,s:0,int:5,lc:'2026-04-04',ql:72 },
    { id:'c3',name:'هالة عبدالله',phone:'01333333333',email:'',status:'cold',source:'google',asgn:'sal-2',notes:'استفسار أولي',fu:'2026-04-10',proj:'capital',type:'فيلا',q:0,v:0,s:0,int:1,lc:'2026-04-03',ql:30 },
    { id:'c4',name:'طارق محمود',phone:'01444444444',email:'tarek@mail.com',status:'hot',source:'referral',asgn:'sal-1',notes:'جاهز للتعاقد',fu:today,proj:'nour',type:'شقة',q:1,v:1,s:1,int:8,lc:today,ql:95 },
    { id:'c5',name:'ريهام صالح',phone:'01555555555',email:'',status:'warm',source:'tiktok',asgn:'sal-2',notes:'تريد محل',fu:'2026-04-07',proj:'capital',type:'محل',q:0,v:0,s:0,int:2,lc:'2026-04-04',ql:55 },
  ];
  const cStmt = db.prepare(`INSERT OR IGNORE INTO clients (id,name,phone,email,status,source,assigned_to,notes,follow_up,project,type,qualified,visited,signed,interactions,last_contact,quality,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'dir-1',datetime('now','-${Math.floor(Math.random()*5)} days'))`);
  for (const c of clients) cStmt.run(c.id,c.name,c.phone,c.email,c.status,c.source,c.asgn,c.notes,c.fu,c.proj,c.type,c.q,c.v,c.s,c.int,c.lc,c.ql);

  const tasks = [
    { id:'t1',title:'متابعة منى السيد',desc:'مكالمة تأكيد الزيارة',status:'pending',priority:'urgent',to:'sal-1',by:'dir-1',due:today },
    { id:'t2',title:'تصوير وحدات نور سيتي',desc:'تصوير A-101 و A-201',status:'pending',priority:'high',to:'pho-1',by:'dir-1',due:'2026-04-05' },
    { id:'t3',title:'تصميم بوست',desc:'بوست حملة أبريل',status:'in_progress',priority:'medium',to:'des-1',by:'mkt-1',due:'2026-04-06' },
    { id:'t4',title:'رفع فيديو السيلز',desc:'فيديو العرض اليومي',status:'done',priority:'high',to:'sal-1',by:'mkt-1',due:today },
  ];
  const tStmt = db.prepare(`INSERT OR IGNORE INTO tasks (id,title,description,status,priority,assigned_to,created_by,due_date) VALUES (?,?,?,?,?,?,?,?)`);
  for (const t of tasks) tStmt.run(t.id,t.title,t.desc,t.status,t.priority,t.to,t.by,t.due);

  const campaigns = [
    { id:'camp1',name:'نور سيتي - أبريل',platform:'facebook',status:'active',leads:145,qualified:38,budget:15000,spent:9800,asgn:'sal-1',by:'mkt-1' },
    { id:'camp2',name:'إيليت - جوجل',platform:'google',status:'active',leads:89,qualified:21,budget:20000,spent:12500,asgn:'sal-2',by:'mkt-1' },
    { id:'camp3',name:'كريستال - إنستجرام',platform:'instagram',status:'paused',leads:62,qualified:15,budget:8000,spent:4200,asgn:'sal-1',by:'mkt-1' },
  ];
  const campStmt = db.prepare(`INSERT OR IGNORE INTO campaigns (id,name,platform,status,leads,qualified_leads,budget,spent,assigned_sales,created_by) VALUES (?,?,?,?,?,?,?,?,?,?)`);
  for (const c of campaigns) campStmt.run(c.id,c.name,c.platform,c.status,c.leads,c.qualified,c.budget,c.spent,c.asgn,c.by);

  db.prepare(`INSERT OR IGNORE INTO groups (id,name,color,created_by) VALUES ('g1','عملاء نور سيتي','#3B82F6','dir-1'),('g2','عملاء مدينتي','#10B981','dir-1'),('g3','عملاء العاصمة','#8B5CF6','dir-1')`).run();
  db.prepare(`INSERT OR IGNORE INTO messages (id,from_user,to_user,text,created_at) VALUES ('msg1','dir-1','sal-1','محمد، ركز اليوم على إبراهيم حسن',datetime('now','-1 day'))`).run();
  db.prepare(`INSERT OR IGNORE INTO visits (id,client_id,client_name,sales_id,visit_date,signed,notes,created_by) VALUES ('v1','c2','إبراهيم حسن','sal-1','2026-04-03',0,'معاينة','sal-1'),('v2','c4','طارق محمود','sal-1','${today}',1,'توقيع العقد','sal-1')`).run();
  db.prepare(`INSERT OR IGNORE INTO settings (key,value) VALUES ('companyName','"IL Real Estate"'),('dark','"false"'),('targets','{"leads":200,"deals":10,"revenue":10000000}')`).run();

  const projStmt = db.prepare('INSERT OR IGNORE INTO projects (id,name,key,color,sort_order,created_by) VALUES (?,?,?,?,?,?)');
  projStmt.run('proj-1','نور سيتي','nour','#3B82F6',1,'dir-1');
  projStmt.run('proj-2','مدينتي','madenty','#10B981',2,'dir-1');
  projStmt.run('proj-3','العاصمة الإدارية','capital','#8B5CF6',3,'dir-1');
  projStmt.run('proj-4','وحدات الشركة','company','#F59E0B',4,'dir-1');
};
seedDatabase();

// ═══ DB INDEXES ═══
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_clients_asgn    ON clients(is_deleted,assigned_to);
  CREATE INDEX IF NOT EXISTS idx_clients_status   ON clients(is_deleted,status);
  CREATE INDEX IF NOT EXISTS idx_clients_created  ON clients(is_deleted,created_at);
  CREATE INDEX IF NOT EXISTS idx_units_status     ON units(is_deleted,status);
  CREATE INDEX IF NOT EXISTS idx_units_project    ON units(is_deleted,project);
  CREATE INDEX IF NOT EXISTS idx_tasks_asgn       ON tasks(is_deleted,assigned_to,status);
  CREATE INDEX IF NOT EXISTS idx_tasks_status     ON tasks(is_deleted,status);
  CREATE INDEX IF NOT EXISTS idx_notifs_user      ON notifications(target_user,is_read);
  CREATE INDEX IF NOT EXISTS idx_logs_entity      ON audit_logs(entity_type,created_at);
  CREATE INDEX IF NOT EXISTS idx_sa_user_date     ON sales_activity(user_id,activity_date);
  CREATE INDEX IF NOT EXISTS idx_files_linked     ON files(linked_to,is_deleted);
  CREATE INDEX IF NOT EXISTS idx_visits_client    ON visits(client_id);
  CREATE INDEX IF NOT EXISTS idx_visits_sales     ON visits(sales_id);
  CREATE INDEX IF NOT EXISTS idx_msgs_users       ON messages(from_user,to_user,created_at);
  CREATE INDEX IF NOT EXISTS idx_camp_req_by      ON campaign_requests(requested_by,is_deleted);
  CREATE INDEX IF NOT EXISTS idx_clients_pipeline ON clients(is_deleted,pipeline_stage);
  CREATE INDEX IF NOT EXISTS idx_clients_phone    ON clients(phone,is_deleted);
  CREATE INDEX IF NOT EXISTS idx_interactions_cl  ON client_interactions(client_id,created_at);
  CREATE INDEX IF NOT EXISTS idx_sa_target_user   ON smart_alerts(target_user,is_read);
  CREATE INDEX IF NOT EXISTS idx_sa_target_role   ON smart_alerts(target_role,is_read);
  CREATE INDEX IF NOT EXISTS idx_sa_priority      ON smart_alerts(priority,is_read);
  CREATE INDEX IF NOT EXISTS idx_sa_dedup         ON smart_alerts(dedup_key);
  CREATE INDEX IF NOT EXISTS idx_cum_client_score ON client_unit_matches(client_id,score);
  CREATE INDEX IF NOT EXISTS idx_cum_unit         ON client_unit_matches(unit_id);
  CREATE INDEX IF NOT EXISTS idx_cum_client_unit  ON client_unit_matches(client_id,unit_id);
`);

// ═══ HELPERS ═══
const gid = p => `${p}-${Date.now()}-${Math.random().toString(36).slice(2,5)}`;
const now = () => new Date().toISOString();
const addLog = (uid, uname, action, etype, eid, target) => {
  try { db.prepare(`INSERT INTO audit_logs (id,user_id,user_name,action,entity_type,entity_id,target) VALUES (?,?,?,?,?,?,?)`).run(gid('log'),uid||'',uname||'',action,etype||'',eid||'',target||''); } catch(e) {}
};
const addNotif = (title, message, type, roles, link, priority='normal', target_user='') => {
  try { db.prepare(`INSERT INTO notifications (id,title,message,type,priority,target_roles,link,target_user) VALUES (?,?,?,?,?,?,?,?)`).run(gid('n'),title,message,type,priority,JSON.stringify(roles||[]),link||'',target_user||''); } catch(e) {}
};

// ═══ UNIT MATCHING ENGINE ═══
const calculateUnitMatch = (client, unit) => {
  let score = 0;
  const reasons = [], negatives = [];

  // Use explicit preference columns first, fall back to legacy interest fields
  const clientProject = client.preferred_project || client.project || '';
  const clientType    = client.preferred_unit_type || client.type  || '';

  // Detect whether the client has meaningful preference data
  const hasDetailedPrefs = (client.budget_max > 0) || (client.preferred_area_min > 0) ||
    (client.preferred_area_max > 0) || (client.preferred_rooms > 0);

  // Project match (+20)
  if (clientProject && unit.project === clientProject) {
    score += 20; reasons.push('مشروع مطابق');
  } else if (clientProject) {
    negatives.push('مشروع مختلف');
  }

  // Unit type match (+15)
  if (clientType && unit.type === clientType) {
    score += 15; reasons.push('نوع الوحدة مناسب');
  }

  // Budget match (+25)
  const bMax = client.budget_max || 0, bMin = client.budget_min || 0;
  if (bMax > 0 && unit.price > 0) {
    if (unit.price <= bMax) {
      if (bMin > 0 && unit.price >= bMin) { score += 25; reasons.push('السعر ضمن الميزانية'); }
      else                                 { score += 18; reasons.push('السعر مناسب للميزانية'); }
    } else {
      const over = (unit.price - bMax) / bMax;
      if (over > 0.3)      { score -= 15; negatives.push(`السعر يتجاوز الميزانية بـ ${Math.round(over*100)}%`); }
      else if (over > 0.1) { score -= 8;  negatives.push('السعر يتجاوز الميزانية قليلاً'); }
      else                 { score -= 3;  negatives.push('السعر أعلى بهامش بسيط'); }
    }
  } else if (unit.price > 0) {
    score += 8; // no budget set — partial credit for priced units
  }

  // Area match (+10)
  const aMin = client.preferred_area_min || 0, aMax = client.preferred_area_max || 0;
  if ((aMin > 0 || aMax > 0) && unit.area > 0) {
    const ok = (!aMin || unit.area >= aMin) && (!aMax || unit.area <= aMax);
    if (ok) { score += 10; reasons.push('المساحة مناسبة'); }
    else negatives.push(unit.area < aMin ? 'المساحة أصغر من المطلوب' : 'المساحة أكبر من المطلوب');
  }

  // Rooms match (+10)
  const prefRooms = client.preferred_rooms || 0;
  if (prefRooms > 0 && unit.rooms > 0) {
    if (unit.rooms === prefRooms)                    { score += 10; reasons.push('عدد الغرف مناسب'); }
    else if (Math.abs(unit.rooms - prefRooms) === 1) { score += 5;  reasons.push('عدد الغرف قريب من المطلوب'); }
  }

  // Availability (+10); sold units are unconditionally zeroed (clamp handles it)
  if (unit.status === 'available') { score += 10; reasons.push('الوحدة متاحة'); }
  else if (unit.status === 'reserved') { score += 2; negatives.push('الوحدة محجوزة مؤقتاً'); }
  else if (unit.status === 'sold')     { score -= 200; negatives.push('الوحدة مباعة'); }

  // Featured / important (+5)
  if (unit.featured || unit.important) {
    score += 5;
    reasons.push(unit.featured ? 'وحدة مميزة' : 'وحدة مهمة');
  }

  // Same assigned sales (+5)
  if (unit.assigned_to && client.assigned_to && unit.assigned_to === client.assigned_to) {
    score += 5; reasons.push('مسند لنفس المبيعات');
  }

  // Limited preference data: use client quality as a signal (+3 for quality >= 70)
  // This ensures high-quality leads are not unfairly ranked low when preferences are sparse
  if (!hasDetailedPrefs && (client.quality || 0) >= 70) {
    score += 3; reasons.push('عميل ذو جودة عالية');
  }

  // Missing data penalties
  if (!unit.price || unit.price === 0) { score -= 3; negatives.push('السعر غير محدد'); }
  if (!unit.area  || unit.area  === 0) { negatives.push('المساحة غير محددة'); }

  return { score: Math.max(0, Math.min(100, score)), reasons, negatives };
};

const runMatchingForClient = (clientId, includeUnavailable=false) => {
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(clientId);
  if (!client) return [];

  const units = includeUnavailable
    ? db.prepare('SELECT * FROM units WHERE is_deleted=0').all()
    : db.prepare("SELECT * FROM units WHERE is_deleted=0 AND status!='sold'").all();

  const filesMap = {};
  for (const f of db.prepare("SELECT linked_to, COUNT(*) n FROM files WHERE is_deleted=0 AND linked_type='unit' GROUP BY linked_to").all())
    filesMap[f.linked_to] = f.n;

  const matches = [];
  for (const unit of units) {
    const m = calculateUnitMatch(client, unit);
    if (!filesMap[unit.id]) m.negatives.push('لا توجد صور للوحدة');
    if (m.score > 0) matches.push({ unit_id: unit.id, ...m });
  }
  matches.sort((a, b) => b.score - a.score);
  const top20 = matches.slice(0, 20);

  const upsertStmt = db.prepare(`
    INSERT INTO client_unit_matches (id,client_id,unit_id,score,reasons_json,negatives_json)
    VALUES (?,?,?,?,?,?)
    ON CONFLICT(client_id,unit_id) DO UPDATE SET
      score=excluded.score, reasons_json=excluded.reasons_json,
      negatives_json=excluded.negatives_json, updated_at=datetime('now')
  `);
  const doUpsert = db.transaction(() => {
    for (const m of top20)
      upsertStmt.run(gid('cum'), clientId, m.unit_id, m.score, JSON.stringify(m.reasons), JSON.stringify(m.negatives));
  });
  try { doUpsert(); } catch(e) {}
  return top20;
};

// ═══ SMART ALERTS ENGINE ═══
const generateSmartAlerts = (user) => {
  const today     = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now()-86400000).toISOString().split('T')[0];
  const ago24hISO = new Date(Date.now()-86400000).toISOString();
  const ago48hISO = new Date(Date.now()-172800000).toISOString();
  const role = user.role, uid = user.id;
  let created=0, updated=0;

  const upsert = ({dedup_key,title,message,priority,category,entity_type,entity_id,target_user,target_role,action_url})=>{
    if (dedup_key) {
      const ex = db.prepare(`SELECT id FROM smart_alerts WHERE dedup_key=? AND is_read=0 AND dismissed_at=''`).get(dedup_key);
      if (ex) { db.prepare(`UPDATE smart_alerts SET updated_at=? WHERE id=?`).run(now(),ex.id); updated++; return; }
    }
    try {
      db.prepare(`INSERT INTO smart_alerts (id,title,message,priority,category,entity_type,entity_id,target_user,target_role,action_url,dedup_key) VALUES (?,?,?,?,?,?,?,?,?,?,?)`
      ).run(gid('sa'),title,message||'',priority||'normal',category||'general',entity_type||'',entity_id||'',target_user||'',target_role||'',action_url||'',dedup_key||'');
      created++;
    } catch(e) {}
  };

  // ── CLIENT ALERTS ─────────────────────────────────────────
  if (['director','sales','marketing','reception'].includes(role)) {
    const clients = role==='sales'
      ? db.prepare(`SELECT * FROM clients WHERE is_deleted=0 AND assigned_to=?`).all(uid)
      : db.prepare(`SELECT * FROM clients WHERE is_deleted=0`).all();

    for (const c of clients) {
      const tgt = c.assigned_to||'';
      const tgtRole = tgt ? '' : (role==='director'?'director':'reception');

      if (c.status==='hot') {
        const noContact = !c.last_contact || c.last_contact<yesterday;
        if (noContact) upsert({
          dedup_key:`client:${c.id}:hot_no_contact:${today}`,
          title:`عميل ساخن بلا تواصل: ${c.name}`,
          message:`لم يتم التواصل مع ${c.name} منذ أكثر من 24 ساعة`,
          priority:c.quality>=80?'critical':'high', category:'client',
          entity_type:'client', entity_id:c.id,
          target_user:tgt, target_role:tgtRole, action_url:`clients`,
        });
      }
      if (c.next_follow_up && c.next_follow_up<today) upsert({
        dedup_key:`client:${c.id}:overdue_followup:${today}`,
        title:`متابعة متأخرة: ${c.name}`,
        message:`موعد متابعة ${c.name} كان ${c.next_follow_up} ولم يتم بعد`,
        priority:'high', category:'followup',
        entity_type:'client', entity_id:c.id,
        target_user:tgt, target_role:tgtRole, action_url:`clients`,
      });
      if (c.next_follow_up===today) upsert({
        dedup_key:`client:${c.id}:followup_today:${today}`,
        title:`متابعة اليوم: ${c.name}`,
        message:`تذكير: متابعة ${c.name} مجدولة اليوم`,
        priority:c.status==='hot'?'high':'normal', category:'followup',
        entity_type:'client', entity_id:c.id,
        target_user:tgt, target_role:tgtRole, action_url:`clients`,
      });
      if (c.qualified && !c.visited && c.pipeline_stage==='qualified') upsert({
        dedup_key:`client:${c.id}:qualified_no_visit`,
        title:`عميل مؤهل بلا زيارة: ${c.name}`,
        message:`${c.name} مؤهل ولم تُجدول زيارته`,
        priority:'normal', category:'client',
        entity_type:'client', entity_id:c.id,
        target_user:tgt, target_role:tgtRole, action_url:`clients`,
      });
      if (c.pipeline_stage==='negotiation') {
        const lastInt = db.prepare(`SELECT created_at FROM client_interactions WHERE client_id=? ORDER BY created_at DESC LIMIT 1`).get(c.id);
        if (!lastInt || lastInt.created_at<ago48hISO) upsert({
          dedup_key:`client:${c.id}:negotiation_stale:${today}`,
          title:`تفاوض متوقف: ${c.name}`,
          message:`${c.name} في مرحلة التفاوض دون تفاعل منذ 48 ساعة`,
          priority:'high', category:'client',
          entity_type:'client', entity_id:c.id,
          target_user:tgt, target_role:tgtRole, action_url:`clients`,
        });
      }
      if (!tgt) upsert({
        dedup_key:`client:${c.id}:unassigned`,
        title:`عميل غير مسند: ${c.name}`,
        message:`${c.name} لم يُسند لأي مندوب مبيعات بعد`,
        priority:'high', category:'client',
        entity_type:'client', entity_id:c.id,
        target_user:'', target_role:'director', action_url:`clients`,
      });
    }
  }

  // ── TASK ALERTS ───────────────────────────────────────────
  const tasks = role==='director'
    ? db.prepare(`SELECT * FROM tasks WHERE is_deleted=0 AND status NOT IN ('done','cancelled')`).all()
    : db.prepare(`SELECT * FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status NOT IN ('done','cancelled')`).all(uid);

  for (const t of tasks) {
    if (t.due_date && t.due_date<today) upsert({
      dedup_key:`task:${t.id}:overdue:${today}`,
      title:`مهمة متأخرة: ${t.title}`,
      message:`"${t.title}" كان موعدها ${t.due_date} ولم تُنجز`,
      priority:t.priority==='urgent'?'critical':'high', category:'task',
      entity_type:'task', entity_id:t.id,
      target_user:t.assigned_to||'', target_role:'', action_url:`tasks`,
    });
    if (t.due_date===today) upsert({
      dedup_key:`task:${t.id}:due_today:${today}`,
      title:`مهمة اليوم: ${t.title}`,
      message:`"${t.title}" موعدها اليوم`,
      priority:t.priority==='urgent'?'high':'normal', category:'task',
      entity_type:'task', entity_id:t.id,
      target_user:t.assigned_to||'', target_role:'', action_url:`tasks`,
    });
    if (['photographer','designer','editor'].includes(role) && t.status==='pending') upsert({
      dedup_key:`task:${t.id}:pending_upload:${today}`,
      title:`مهمة محتوى معلقة: ${t.title}`,
      message:`"${t.title}" في انتظار رفع الملف`,
      priority:'normal', category:'task',
      entity_type:'task', entity_id:t.id,
      target_user:t.assigned_to||'', target_role:'', action_url:`tasks`,
    });
  }

  // ── VISIT ALERTS ──────────────────────────────────────────
  if (['director','sales','reception'].includes(role)) {
    const visitsSql = (role==='director'||role==='reception')
      ? `SELECT v.*,c.name as client_name FROM visits v LEFT JOIN clients c ON v.client_id=c.id WHERE date(v.visit_date)=?`
      : `SELECT v.*,c.name as client_name FROM visits v LEFT JOIN clients c ON v.client_id=c.id WHERE date(v.visit_date)=? AND v.sales_id='${uid}'`;
    const visitsToday = db.prepare(visitsSql).all(today);
    for (const v of visitsToday) upsert({
      dedup_key:`visit:${v.id}:today:${today}`,
      title:`زيارة اليوم: ${v.client_name||v.client_id}`,
      message:`زيارة مجدولة اليوم للعميل ${v.client_name||''}`,
      priority:'normal', category:'visit',
      entity_type:'visit', entity_id:v.id,
      target_user:v.sales_id||'', target_role:'', action_url:`visits`,
    });
    const missedSql = (role==='director'||role==='reception')
      ? `SELECT v.*,c.name as client_name FROM visits v LEFT JOIN clients c ON v.client_id=c.id WHERE date(v.visit_date)=? AND v.signed=0`
      : `SELECT v.*,c.name as client_name FROM visits v LEFT JOIN clients c ON v.client_id=c.id WHERE date(v.visit_date)=? AND v.signed=0 AND v.sales_id='${uid}'`;
    const missed = db.prepare(missedSql).all(yesterday);
    for (const v of missed) upsert({
      dedup_key:`visit:${v.id}:missed:${yesterday}`,
      title:`زيارة بلا نتيجة: ${v.client_name||''}`,
      message:`زيارة أمس للعميل ${v.client_name||''} لم تُسجل نتيجتها`,
      priority:'high', category:'visit',
      entity_type:'visit', entity_id:v.id,
      target_user:v.sales_id||'', target_role:'', action_url:`visits`,
    });
  }

  // ── UNIT ALERTS ───────────────────────────────────────────
  if (['director','marketing','data_entry'].includes(role)) {
    const filesMap={};
    for (const f of db.prepare(`SELECT linked_to, COUNT(*) n FROM files WHERE is_deleted=0 AND linked_type='unit' GROUP BY linked_to`).all()) filesMap[f.linked_to]=f.n;
    const availUnits = db.prepare(`SELECT * FROM units WHERE is_deleted=0 AND status='available'`).all();
    for (const u of availUnits) {
      if (!filesMap[u.id]) upsert({
        dedup_key:`unit:${u.id}:no_media`,
        title:`وحدة بلا ملفات: ${u.code}`,
        message:`الوحدة ${u.code} متاحة وبلا صور أو ملفات`,
        priority:u.important?'high':'normal', category:'unit',
        entity_type:'unit', entity_id:u.id,
        target_user:'', target_role:role==='data_entry'?'data_entry':'marketing', action_url:`units`,
      });
      if (u.important && !u.assigned_to) upsert({
        dedup_key:`unit:${u.id}:no_sales`,
        title:`وحدة مهمة بلا مبيعات: ${u.code}`,
        message:`الوحدة المهمة ${u.code} ليس لها مندوب مبيعات`,
        priority:'high', category:'unit',
        entity_type:'unit', entity_id:u.id,
        target_user:'', target_role:'director', action_url:`units`,
      });
    }
    for (const u of db.prepare(`SELECT * FROM units WHERE is_deleted=0 AND publish_status='draft' AND (price=0 OR price IS NULL)`).all()) upsert({
      dedup_key:`unit:${u.id}:draft_incomplete`,
      title:`وحدة مسودة ناقصة: ${u.code}`,
      message:`الوحدة ${u.code} في مسودة وبياناتها غير مكتملة`,
      priority:'normal', category:'unit',
      entity_type:'unit', entity_id:u.id,
      target_user:'', target_role:'data_entry', action_url:`units`,
    });
  }

  // ── FILE ALERTS ───────────────────────────────────────────
  if (['director','marketing'].includes(role)) {
    for (const f of db.prepare(`SELECT f.*,u.name as uploader_name FROM files f LEFT JOIN users u ON f.uploaded_by=u.id WHERE f.is_deleted=0 AND f.status='pending'`).all()) upsert({
      dedup_key:`file:${f.id}:pending_approval`,
      title:`ملف بانتظار المراجعة: ${f.name}`,
      message:`"${f.name}" رُفع بواسطة ${f.uploader_name||''} وينتظر الموافقة`,
      priority:'normal', category:'file',
      entity_type:'file', entity_id:f.id,
      target_user:'', target_role:'director', action_url:`storage`,
    });
  }
  if (['photographer','designer','editor','sales','marketing'].includes(role)) {
    for (const f of db.prepare(`SELECT * FROM files WHERE is_deleted=0 AND status='rejected' AND uploaded_by=?`).all(uid)) upsert({
      dedup_key:`file:${f.id}:rejected`,
      title:`ملف مرفوض: ${f.name}`,
      message:`الملف "${f.name}" الذي رفعته تم رفضه`,
      priority:'normal', category:'file',
      entity_type:'file', entity_id:f.id,
      target_user:uid, target_role:'', action_url:`storage`,
    });
  }

  // ── CAMPAIGN ALERTS ───────────────────────────────────────
  if (['director','marketing'].includes(role)) {
    for (const c of db.prepare(`SELECT * FROM campaigns WHERE is_deleted=0 AND status='active'`).all()) {
      const pct = c.budget>0 ? c.spent/c.budget : 0;
      if (pct>0.7 && c.leads<20) upsert({
        dedup_key:`campaign:${c.id}:weak_performance:${today}`,
        title:`حملة ضعيفة الأداء: ${c.name}`,
        message:`"${c.name}" استهلكت ${Math.round(pct*100)}% من الميزانية مع ${c.leads} ليد فقط`,
        priority:'high', category:'campaign',
        entity_type:'campaign', entity_id:c.id,
        target_user:'', target_role:'marketing', action_url:`campaigns`,
      });
      if (!c.assigned_sales) upsert({
        dedup_key:`campaign:${c.id}:no_sales`,
        title:`حملة بلا مبيعات: ${c.name}`,
        message:`"${c.name}" نشطة ولا يوجد مندوب مبيعات مسند`,
        priority:'normal', category:'campaign',
        entity_type:'campaign', entity_id:c.id,
        target_user:'', target_role:'marketing', action_url:`campaigns`,
      });
    }
    for (const r of db.prepare(`SELECT ar.*,u.name as req_name FROM campaign_requests ar LEFT JOIN users u ON ar.requested_by=u.id WHERE ar.is_deleted=0 AND ar.status='pending' AND ar.created_at<?`).all(ago24hISO)) upsert({
      dedup_key:`adrequest:${r.id}:pending_old:${today}`,
      title:`طلب إعلان قديم: ${r.req_name||''}`,
      message:`طلب إعلان من ${r.req_name||''} منتظر المراجعة منذ أكثر من 24 ساعة`,
      priority:'high', category:'campaign',
      entity_type:'campaign_request', entity_id:r.id,
      target_user:'', target_role:'marketing', action_url:`ad-requests`,
    });
  }

  // ── APPROVAL ALERTS ───────────────────────────────────────
  if (role==='director') {
    for (const u of db.prepare(`SELECT * FROM users WHERE is_deleted=0 AND status='pending'`).all()) upsert({
      dedup_key:`user:${u.id}:pending_approval`,
      title:`طلب حساب جديد: ${u.name}`,
      message:`${u.name} (${u.role}) طلب حساباً وينتظر الموافقة`,
      priority:'normal', category:'approval',
      entity_type:'user', entity_id:u.id,
      target_user:'', target_role:'director', action_url:`approvals`,
    });
    for (const r of db.prepare(`SELECT ar.*,u.name as req_name FROM campaign_requests ar LEFT JOIN users u ON ar.requested_by=u.id WHERE ar.is_deleted=0 AND ar.status='pending' AND ar.budget>=5000`).all()) upsert({
      dedup_key:`adrequest:${r.id}:high_budget_pending`,
      title:`طلب إعلان بميزانية كبيرة: ${r.req_name||''}`,
      message:`ميزانية ${(r.budget||0).toLocaleString()} جنيه ينتظر موافقتك`,
      priority:'high', category:'approval',
      entity_type:'campaign_request', entity_id:r.id,
      target_user:'', target_role:'director', action_url:`approvals`,
    });
  }

  // ── MATCHING ALERTS ──────────────────────────────────────
  if (['director','sales'].includes(role)) {
    const matchClients = role==='sales'
      ? db.prepare(`SELECT * FROM clients WHERE is_deleted=0 AND assigned_to=? AND status IN ('hot','warm')`).all(uid)
      : db.prepare(`SELECT * FROM clients WHERE is_deleted=0 AND status IN ('hot','warm')`).all();

    for (const c of matchClients) {
      const matchCount = (db.prepare(`SELECT COUNT(*) n FROM client_unit_matches m JOIN units u ON m.unit_id=u.id AND u.is_deleted=0 WHERE m.client_id=? AND m.score>=60`).get(c.id)||{n:0}).n;
      if (matchCount === 0) upsert({
        dedup_key:`client:${c.id}:no_matches:${today}`,
        title:`عميل ساخن بلا وحدات مناسبة: ${c.name}`,
        message:`${c.name} (${c.status}) لا توجد وحدات مطابقة بنسبة ≥60% — يحتاج تحديث التفضيلات`,
        priority:c.status==='hot'?'high':'normal', category:'matching',
        entity_type:'client', entity_id:c.id,
        target_user:c.assigned_to||'', target_role:c.assigned_to?'':'director', action_url:`clients`,
      });
      if (c.pipeline_stage==='negotiation') {
        const hasOffer = db.prepare(`SELECT id FROM client_interactions WHERE client_id=? AND type='unit_offer' LIMIT 1`).get(c.id);
        if (!hasOffer) upsert({
          dedup_key:`client:${c.id}:negotiation_no_offer`,
          title:`تفاوض بلا عرض وحدة: ${c.name}`,
          message:`${c.name} في مرحلة التفاوض ولم تُعرض عليه أي وحدة بعد`,
          priority:'high', category:'matching',
          entity_type:'client', entity_id:c.id,
          target_user:c.assigned_to||'', target_role:c.assigned_to?'':'director', action_url:`clients`,
        });
      }
    }

    if (role==='director') {
      const importantUnits = db.prepare(`SELECT * FROM units WHERE is_deleted=0 AND status='available' AND (important=1 OR featured=1)`).all();
      for (const u of importantUnits) {
        const mCount = (db.prepare(`SELECT COUNT(*) n FROM client_unit_matches m JOIN clients c ON m.client_id=c.id AND c.is_deleted=0 WHERE m.unit_id=? AND m.score>=70`).get(u.id)||{n:0}).n;
        if (mCount === 0) upsert({
          dedup_key:`unit:${u.id}:no_matched_clients:${today}`,
          title:`وحدة مهمة بلا عملاء مناسبين: ${u.code}`,
          message:`الوحدة ${u.code} (${u.status}) لا يوجد لها عملاء بنسبة مطابقة ≥70%`,
          priority:'normal', category:'matching',
          entity_type:'unit', entity_id:u.id,
          target_user:'', target_role:'director', action_url:`units`,
        });
      }
      const highScoreNoOffer = db.prepare(`
        SELECT m.client_id, m.unit_id, m.score, c.name as client_name, u.code as unit_code
        FROM client_unit_matches m
        JOIN clients c ON m.client_id=c.id AND c.is_deleted=0 AND c.pipeline_stage NOT IN ('closed_won','closed_lost')
        JOIN units u ON m.unit_id=u.id AND u.is_deleted=0 AND u.status='available'
        WHERE m.score>=85
        AND NOT EXISTS (
          SELECT 1 FROM client_interactions i WHERE i.client_id=m.client_id AND i.type='unit_offer'
          AND i.note LIKE '%' || u.code || '%'
        )
        LIMIT 10
      `).all();
      for (const r of highScoreNoOffer) upsert({
        dedup_key:`match:${r.client_id}:${r.unit_id}:high_score_no_offer:${today}`,
        title:`تطابق عالٍ لم يُعرض: ${r.client_name}`,
        message:`الوحدة ${r.unit_code} تطابق ${r.score}% مع ${r.client_name} ولم تُعرض عليه`,
        priority:'normal', category:'matching',
        entity_type:'client', entity_id:r.client_id,
        target_user:'', target_role:'director', action_url:`clients`,
      });
    }
  }

  return { created, updated };
};

// ═══ MIDDLEWARE ═══
app.use(compression());

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3001')
  .split(',').map(o => o.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('CORS: origin not allowed'));
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.static(publicDir, { maxAge: '1h', etag: true }));
// Images served publicly (needed for <img> tags in the UI — avatars, unit photos)
const IMAGE_EXTS = new Set(['.jpg','.jpeg','.png','.gif','.webp','.svg']);
app.use('/uploads', (req, res, next) => {
  const ext = path.extname(req.path).toLowerCase();
  if (IMAGE_EXTS.has(ext)) return next();           // images: public OK
  // Non-image files (PDF, DOCX, etc.) must go through /api/files/:id/download
  res.status(403).json({ error: 'استخدم رابط التحميل المحمي' });
}, express.static(uploadsDir, { maxAge: '7d' }));

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'غير مصرح — يرجى تسجيل الدخول' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'جلسة منتهية — يرجى إعادة تسجيل الدخول' }); }
};

// ─── RBAC helpers ────────────────────────────────────────────
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح — صلاحيات غير كافية' });
  next();
};

const requireOwnerOrRole = (getOwnerId, ...roles) => async (req, res, next) => {
  if (roles.includes(req.user.role)) return next();
  const ownerId = typeof getOwnerId === 'function' ? await getOwnerId(req) : getOwnerId;
  if (ownerId && ownerId === req.user.id) return next();
  res.status(403).json({ error: 'غير مصرح — ليس لديك صلاحية على هذا السجل' });
};

const canAccessClient = (req, res, next) => {
  const isManager = ['director', 'marketing'].includes(req.user.role);
  if (isManager) return next();
  const client = db.prepare('SELECT assigned_to FROM clients WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'العميل غير موجود' });
  if (client.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });
  next();
};

const canAccessFile = (req, res, next) => {
  const file = db.prepare('SELECT uploaded_by FROM files WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!file) return res.status(404).json({ error: 'الملف غير موجود' });
  if (['director', 'marketing'].includes(req.user.role) || file.uploaded_by === req.user.id) return next();
  res.status(403).json({ error: 'غير مصرح' });
};

// ─── Body validation helper ──────────────────────────────────
const validate = (rules) => (req, res, next) => {
  for (const [field, check] of Object.entries(rules)) {
    const val = req.body[field];
    if (check === 'required' && (!val || (typeof val === 'string' && !val.trim()))) {
      return res.status(400).json({ error: `الحقل "${field}" مطلوب` });
    }
    if (typeof check === 'number' && typeof val === 'string' && val.length < check) {
      return res.status(400).json({ error: `الحقل "${field}" يجب أن يكون ${check} أحرف على الأقل` });
    }
    if (check === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      return res.status(400).json({ error: 'البريد الإلكتروني غير صالح' });
    }
    if (check === 'phone' && val && !/^[\d\s\+\-\(\)]{7,20}$/.test(val)) {
      return res.status(400).json({ error: 'رقم الهاتف غير صالح' });
    }
  }
  next();
};

// ─── Rate limiters ───────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'عدد محاولات كثيرة — حاول بعد 15 دقيقة' }
});
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'حد الرفع تجاوز — حاول بعد دقيقة' }
});

// ─── Allowed MIME types ──────────────────────────────────────
const ALLOWED_MIME = new Set([
  'image/jpeg','image/png','image/gif','image/webp','image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4','video/quicktime','video/x-msvideo','video/webm',
  'audio/mpeg','audio/wav','audio/ogg',
  'text/plain','text/csv',
  'application/zip','application/x-zip-compressed',
]);
const UPLOAD_MAX_BYTES = (parseInt(process.env.UPLOAD_MAX_MB) || 20) * 1024 * 1024;

const multerStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  }
});
const upload = multer({
  storage: multerStorage,
  limits: { fileSize: UPLOAD_MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    cb(Object.assign(new Error('نوع الملف غير مسموح'), { status: 415 }));
  }
});

// ═══ AUTH ═══
app.post('/api/auth/login', authLimiter, validate({ email: 'required', password: 'required' }), (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email=? AND is_deleted=0').get(email.toLowerCase().trim());
  if (!user) return res.status(401).json({ error: 'البيانات غير صحيحة' });
  if (!bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'البيانات غير صحيحة' });
  if (user.status === 'pending') return res.status(403).json({ error: 'الحساب قيد المراجعة' });
  if (user.status === 'rejected') return res.status(403).json({ error: 'تم رفض الحساب' });
  const token = jwt.sign({ id: user.id, role: user.role, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  const { password: _, ...safeUser } = user;
  addLog(user.id, user.name, 'تسجيل دخول', 'auth', user.id, user.name);
  res.json({ token, user: safeUser });
});

app.post('/api/auth/register', authLimiter, validate({ name: 'required', email: 'email', password: 6 }), (req, res) => {
  const { name, phone, email, password, role, department } = req.body;
  const exists = db.prepare('SELECT id FROM users WHERE email=?').get(email.toLowerCase().trim());
  if (exists) return res.status(409).json({ error: 'البريد الإلكتروني مسجل مسبقاً' });
  const id = gid('u');
  const hashed = bcrypt.hashSync(password, 10);
  db.prepare(`INSERT INTO users (id,name,email,password,role,phone,department,status) VALUES (?,?,?,?,?,?,?,'pending')`).run(id, name, email.toLowerCase().trim(), hashed, role || 'sales', phone || '', department || '');
  addNotif('طلب حساب جديد', `${name} — ${role}`, 'account', ['director'], 'approvals', 'normal');
  res.json({ ok: true, message: 'تم إرسال طلب الحساب — في انتظار الموافقة' });
});

app.get('/api/auth/me', auth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id=? AND is_deleted=0').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

// ═══ USERS ═══
app.get('/api/users', auth, (req, res) => {
  const users = db.prepare('SELECT id,name,email,role,phone,department,status,avatar,created_at FROM users WHERE is_deleted=0 ORDER BY name').all();
  res.json(users);
});

app.put('/api/users/:id', auth, (req, res) => {
  const { name, phone, email, department, notes } = req.body;
  db.prepare(`UPDATE users SET name=?,phone=?,email=?,department=?,notes=?,updated_at=datetime('now') WHERE id=? AND is_deleted=0`).run(name,phone||'',email||'',department||'',notes||'',req.params.id);
  addLog(req.user.id, req.user.name, 'تعديل مستخدم', 'user', req.params.id, name);
  res.json({ ok: true });
});

app.put('/api/users/:id/password', auth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
  if (req.user.id !== req.params.id && req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  if (req.user.id === req.params.id && !bcrypt.compareSync(currentPassword, user.password)) return res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' });
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: '6 أحرف على الأقل' });
  db.prepare(`UPDATE users SET password=?,updated_at=datetime('now') WHERE id=?`).run(bcrypt.hashSync(newPassword, 10), req.params.id);
  addLog(req.user.id, req.user.name, 'تغيير كلمة مرور', 'user', req.params.id, user.name);
  res.json({ ok: true });
});

app.put('/api/users/:id/status', auth, (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  const { status } = req.body;
  db.prepare(`UPDATE users SET status=?,updated_at=datetime('now') WHERE id=?`).run(status, req.params.id);
  const user = db.prepare('SELECT name FROM users WHERE id=?').get(req.params.id);
  addLog(req.user.id, req.user.name, status==='approved'?'موافقة على حساب':'رفض حساب', 'user', req.params.id, user?.name||'');
  res.json({ ok: true });
});

app.put('/api/users/:id/avatar', auth, uploadLimiter, upload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'لم يتم رفع صورة' });
  if (req.user.id !== req.params.id && req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  const url = `/uploads/${req.file.filename}`;
  db.prepare(`UPDATE users SET avatar=?,updated_at=datetime('now') WHERE id=?`).run(url, req.params.id);
  res.json({ ok: true, url });
});

app.delete('/api/users/:id', auth, (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'لا يمكن حذف حسابك' });
  db.prepare(`UPDATE users SET is_deleted=1,updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  addLog(req.user.id, req.user.name, 'حذف مستخدم', 'user', req.params.id, '');
  res.json({ ok: true });
});

// ═══ UNITS ═══
app.get('/api/units', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM units WHERE is_deleted=0 ORDER BY created_at DESC').all());
});

app.post('/api/units', auth, (req, res) => {
  if (!['director','marketing','data_entry','sales'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const f = req.body;
  if (!f.code) return res.status(400).json({ error: 'كود الوحدة مطلوب' });
  const exists = db.prepare('SELECT id FROM units WHERE code=? AND is_deleted=0').get(f.code);
  if (exists) return res.status(409).json({ error: 'كود الوحدة مستخدم مسبقاً' });
  const id = gid('u');
  db.prepare(`INSERT INTO units (id,code,project,type,rooms,bathrooms,area,floor,price,finishing,payment_plan,description,notes,status,owner,assigned_to,featured,important,ad_budget,developer,location,address,publish_status,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,f.code,f.project||'',f.type||'شقة',f.rooms||0,f.bathrooms||1,f.area||0,f.floor||0,f.price||0,f.finishing||'',f.payment_plan||'',f.description||'',f.notes||'',f.status||'available',f.owner||'',f.assigned_to||'',f.featured?1:0,f.important?1:0,f.ad_budget||0,f.developer||'',f.location||'',f.address||'',f.publish_status||'draft',req.user.id);
  addLog(req.user.id,req.user.name,'إضافة وحدة','unit',id,f.code);
  res.json(db.prepare('SELECT * FROM units WHERE id=?').get(id));
});

app.put('/api/units/:id', auth, (req, res) => {
  if (!['director','marketing','data_entry'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const f = req.body;
  db.prepare(`UPDATE units SET code=?,project=?,type=?,rooms=?,bathrooms=?,area=?,floor=?,price=?,finishing=?,payment_plan=?,description=?,notes=?,status=?,owner=?,assigned_to=?,featured=?,important=?,ad_budget=?,developer=?,location=?,address=?,publish_status=?,updated_at=datetime('now') WHERE id=? AND is_deleted=0`).run(f.code,f.project||'',f.type||'شقة',f.rooms||0,f.bathrooms||1,f.area||0,f.floor||0,f.price||0,f.finishing||'',f.payment_plan||'',f.description||'',f.notes||'',f.status||'available',f.owner||'',f.assigned_to||'',f.featured?1:0,f.important?1:0,f.ad_budget||0,f.developer||'',f.location||'',f.address||'',f.publish_status||'draft',req.params.id);
  addLog(req.user.id,req.user.name,'تعديل وحدة','unit',req.params.id,f.code);
  res.json(db.prepare('SELECT * FROM units WHERE id=?').get(req.params.id));
});

app.delete('/api/units/:id', auth, (req, res) => {
  if (!['director'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare(`UPDATE units SET is_deleted=1,updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  addLog(req.user.id,req.user.name,'حذف وحدة','unit',req.params.id,'');
  res.json({ ok: true });
});

app.get('/api/units/:id/comments', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM unit_comments WHERE unit_id=? AND is_deleted=0 ORDER BY created_at DESC').all(req.params.id));
});

app.post('/api/units/:id/comments', auth, (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'النص مطلوب' });
  const id = gid('uc');
  db.prepare(`INSERT INTO unit_comments (id,unit_id,user_id,user_name,text) VALUES (?,?,?,?,?)`).run(id,req.params.id,req.user.id,req.user.name,text.trim());
  addLog(req.user.id,req.user.name,'تعليق على وحدة','unit',req.params.id,text.slice(0,50));
  res.json(db.prepare('SELECT * FROM unit_comments WHERE id=?').get(id));
});

// ═══ CLIENTS ═══
app.get('/api/clients', auth, (req, res) => {
  const isAdmin = ['director','marketing'].includes(req.user.role);
  const limit = Math.min(parseInt(req.query.limit)||500, 1000);
  const offset = parseInt(req.query.offset)||0;
  const clients = isAdmin
    ? db.prepare('SELECT * FROM clients WHERE is_deleted=0 ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset)
    : db.prepare('SELECT * FROM clients WHERE is_deleted=0 AND assigned_to=? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(req.user.id, limit, offset);
  res.json(clients);
});

app.post('/api/clients', auth, validate({ name: 'required', phone: 'phone' }), (req, res) => {
  const f = req.body;
  if (!f.name || !f.phone) return res.status(400).json({ error: 'الاسم والهاتف مطلوبان' });
  // Duplicate guard — director can override with force_duplicate + force_reason
  const dupPhone = db.prepare('SELECT id FROM clients WHERE (phone=? OR phone2=?) AND is_deleted=0').get(f.phone, f.phone);
  if (dupPhone) {
    if (req.user.role !== 'director' || !f.force_duplicate) {
      return res.status(409).json({ error: 'رقم الهاتف مسجل مسبقاً', duplicate_id: dupPhone.id });
    }
    if (!f.force_reason?.trim()) {
      return res.status(409).json({ error: 'يجب كتابة سبب الإنشاء رغم التكرار', duplicate_id: dupPhone.id });
    }
    addLog(req.user.id, req.user.name, `تجاوز تكرار: ${f.force_reason}`, 'client', dupPhone.id, f.name);
  }
  const id = gid('c');
  db.prepare(`INSERT INTO clients (id,name,phone,phone2,email,status,source,assigned_to,notes,follow_up,next_follow_up,project,type,qualified,visited,signed,quality,last_contact,pipeline_stage,created_by,interested_unit_id,budget_min,budget_max,preferred_area_min,preferred_area_max,preferred_rooms,preferred_location,preferred_payment_plan,preferred_project,preferred_unit_type) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id,f.name,f.phone,f.phone2||'',f.email||'',f.status||'warm',f.source||'other',f.assigned_to||req.user.id,f.notes||'',f.follow_up||'',f.next_follow_up||'',f.project||'',f.type||'شقة',f.qualified?1:0,f.visited?1:0,f.signed?1:0,f.quality||50,new Date().toISOString().split('T')[0],'new',req.user.id,f.interested_unit_id||'',f.budget_min||0,f.budget_max||0,f.preferred_area_min||0,f.preferred_area_max||0,f.preferred_rooms||0,f.preferred_location||'',f.preferred_payment_plan||'',f.preferred_project||'',f.preferred_unit_type||'');
  addLog(req.user.id,req.user.name,'تسجيل عميل','client',id,f.name);
  addNotif('عميل جديد',`${f.name} — ${f.phone}`,'client',['director','marketing'],'clients','normal');
  try { runMatchingForClient(id); } catch(e) {}
  res.json(db.prepare('SELECT * FROM clients WHERE id=?').get(id));
});

app.put('/api/clients/:id', auth, (req, res) => {
  const f = req.body;
  const existing = db.prepare('SELECT * FROM clients WHERE id=?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'العميل غير موجود' });
  if (!['director','marketing'].includes(req.user.role) && existing.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare(`UPDATE clients SET name=?,phone=?,phone2=?,email=?,status=?,source=?,assigned_to=?,notes=?,follow_up=?,next_follow_up=?,project=?,type=?,qualified=?,visited=?,signed=?,quality=?,last_contact=?,interested_unit_id=?,budget_min=?,budget_max=?,preferred_area_min=?,preferred_area_max=?,preferred_rooms=?,preferred_location=?,preferred_payment_plan=?,preferred_project=?,preferred_unit_type=?,updated_at=datetime('now') WHERE id=?`).run(f.name,f.phone,f.phone2||existing.phone2||'',f.email||'',f.status||'warm',f.source||'other',f.assigned_to||existing.assigned_to,f.notes||'',f.follow_up||'',f.next_follow_up||existing.next_follow_up||'',f.project||'',f.type||'شقة',f.qualified?1:0,f.visited?1:0,f.signed?1:0,f.quality||50,f.last_contact||existing.last_contact,f.interested_unit_id!==undefined?f.interested_unit_id:(existing.interested_unit_id||''),f.budget_min||0,f.budget_max||0,f.preferred_area_min||0,f.preferred_area_max||0,f.preferred_rooms||0,f.preferred_location||'',f.preferred_payment_plan||'',f.preferred_project||'',f.preferred_unit_type||'',req.params.id);
  addLog(req.user.id,req.user.name,'تعديل عميل','client',req.params.id,f.name);
  try { runMatchingForClient(req.params.id); } catch(e) {}
  res.json(db.prepare('SELECT * FROM clients WHERE id=?').get(req.params.id));
});

app.delete('/api/clients/:id', auth, (req, res) => {
  if (!['director'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare(`UPDATE clients SET is_deleted=1,updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  addLog(req.user.id,req.user.name,'حذف عميل','client',req.params.id,'');
  res.json({ ok: true });
});

// ═══ CLIENT CONTACTS (تاريخ التواصل) ═══
app.get('/api/clients/:id/contacts', auth, (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'العميل غير موجود' });
  const isAdmin = ['director','marketing'].includes(req.user.role);
  if (!isAdmin && client.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });
  const contacts = db.prepare('SELECT * FROM client_contacts WHERE client_id=? ORDER BY created_at DESC').all(req.params.id);
  res.json(contacts);
});

app.post('/api/clients/:id/contacts', auth, (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'العميل غير موجود' });
  const isAdmin = ['director','marketing'].includes(req.user.role);
  if (!isAdmin && client.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });
  const { note } = req.body;
  const id = gid('ctc');
  const today = new Date().toISOString().split('T')[0];
  db.prepare(`INSERT INTO client_contacts (id,client_id,client_name,user_id,user_name,note,contact_date) VALUES (?,?,?,?,?,?,?)`)
    .run(id, req.params.id, client.name, req.user.id, req.user.name, note||'', today);
  // update last_contact and increment interactions
  db.prepare(`UPDATE clients SET last_contact=?,interactions=interactions+1,updated_at=datetime('now') WHERE id=?`)
    .run(today, req.params.id);
  addLog(req.user.id,req.user.name,'تواصل مع عميل','client',req.params.id,client.name);
  res.json(db.prepare('SELECT * FROM client_contacts WHERE id=?').get(id));
});

app.delete('/api/clients/:id/contacts/:cid', auth, (req, res) => {
  const contact = db.prepare('SELECT * FROM client_contacts WHERE id=?').get(req.params.cid);
  if (!contact) return res.status(404).json({ error: 'السجل غير موجود' });
  if (contact.user_id !== req.user.id && req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  db.prepare('DELETE FROM client_contacts WHERE id=?').run(req.params.cid);
  // decrement interactions
  db.prepare(`UPDATE clients SET interactions=MAX(0,interactions-1),updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ═══ CONTACTS DAILY REPORT ═══
app.get('/api/contacts/daily', auth, (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];
  const isAdmin = ['director','marketing'].includes(req.user.role);
  let contacts;
  if (isAdmin) {
    contacts = db.prepare(`
      SELECT cc.*, c.phone, c.status as client_status, c.project
      FROM client_contacts cc
      LEFT JOIN clients c ON c.id=cc.client_id
      WHERE cc.contact_date=?
      ORDER BY cc.created_at DESC
    `).all(date);
  } else {
    contacts = db.prepare(`
      SELECT cc.*, c.phone, c.status as client_status, c.project
      FROM client_contacts cc
      LEFT JOIN clients c ON c.id=cc.client_id
      WHERE cc.contact_date=? AND cc.user_id=?
      ORDER BY cc.created_at DESC
    `).all(date, req.user.id);
  }
  // group by user for summary
  const byUser = {};
  contacts.forEach(c => {
    if (!byUser[c.user_id]) byUser[c.user_id] = { user_id: c.user_id, user_name: c.user_name, count: 0 };
    byUser[c.user_id].count++;
  });
  res.json({ date, contacts, summary: Object.values(byUser) });
});

// ═══ PIPELINE STAGES ═══
const PIPELINE_STAGES = [
  'new','contacted','qualified','visit_scheduled','visited','negotiation','reserved','contracted','rejected','unsuitable'
];

// PUT /api/clients/:id/pipeline-stage
app.put('/api/clients/:id/pipeline-stage', auth, (req, res) => {
  const { stage, reason } = req.body;
  if (!PIPELINE_STAGES.includes(stage)) return res.status(400).json({ error: 'مرحلة غير صالحة' });
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'العميل غير موجود' });
  const isManager = ['director','marketing'].includes(req.user.role);
  if (!isManager && client.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });
  const before = client.pipeline_stage || 'new';
  if (before === stage) return res.json({ ok: true, pipeline_stage: stage });
  db.prepare(`UPDATE clients SET pipeline_stage=?,updated_at=datetime('now') WHERE id=?`).run(stage, req.params.id);
  // Log interaction for the stage change
  db.prepare(`INSERT INTO client_interactions (id,client_id,client_name,user_id,user_name,type,outcome,note,pipeline_stage_before,pipeline_stage_after) VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run(gid('ci'), req.params.id, client.name, req.user.id, req.user.name, 'stage_change', 'changed', reason||`تغيير المرحلة من ${before} إلى ${stage}`, before, stage);
  addLog(req.user.id, req.user.name, `تغيير مرحلة: ${before}→${stage}`, 'client', req.params.id, client.name);
  res.json({ ok: true, pipeline_stage: stage });
});

// GET /api/clients/:id/interactions
app.get('/api/clients/:id/interactions', auth, (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'العميل غير موجود' });
  const isManager = ['director','marketing'].includes(req.user.role);
  if (!isManager && client.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });
  const rows = db.prepare('SELECT * FROM client_interactions WHERE client_id=? ORDER BY created_at DESC').all(req.params.id);
  res.json(rows);
});

// POST /api/clients/:id/interactions
app.post('/api/clients/:id/interactions', auth, (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'العميل غير موجود' });
  const isManager = ['director','marketing'].includes(req.user.role);
  if (!isManager && client.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });
  const { type='call', outcome='no_answer', note='', next_follow_up='' } = req.body;
  const today = new Date().toISOString().split('T')[0];
  const id = gid('ci');
  const stageBefore = client.pipeline_stage || 'new';
  // Auto-advance to "contacted" if still "new"
  let stageAfter = stageBefore;
  if (stageBefore === 'new' && ['call','meeting','whatsapp'].includes(type)) {
    stageAfter = 'contacted';
    db.prepare(`UPDATE clients SET pipeline_stage='contacted',updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  }
  db.prepare(`INSERT INTO client_interactions (id,client_id,client_name,user_id,user_name,type,outcome,note,next_follow_up,pipeline_stage_before,pipeline_stage_after) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, req.params.id, client.name, req.user.id, req.user.name, type, outcome, note, next_follow_up, stageBefore, stageAfter);
  // Update last_contact, interactions count and next_follow_up on client
  db.prepare(`UPDATE clients SET last_contact=?,interactions=interactions+1,next_follow_up=CASE WHEN ?<>'' THEN ? ELSE next_follow_up END,updated_at=datetime('now') WHERE id=?`)
    .run(today, next_follow_up, next_follow_up, req.params.id);
  addLog(req.user.id, req.user.name, `تسجيل تواصل: ${type}/${outcome}`, 'client', req.params.id, client.name);
  res.json(db.prepare('SELECT * FROM client_interactions WHERE id=?').get(id));
});

// GET /api/clients/check-duplicate?phone=&phone2=&email=
app.get('/api/clients/check-duplicate', auth, (req, res) => {
  const { phone, phone2, email } = req.query;
  const results = [];
  const seen = new Set();
  const pushIfNew = (row) => { if (row && !seen.has(row.id)) { seen.add(row.id); results.push(row); } };
  const q = `SELECT c.*, u.name as assigned_name FROM clients c LEFT JOIN users u ON c.assigned_to=u.id WHERE c.is_deleted=0`;
  if (phone?.trim()) {
    db.prepare(`${q} AND c.phone=?`).all(phone.trim()).forEach(pushIfNew);
    db.prepare(`${q} AND c.phone2=?`).all(phone.trim()).forEach(pushIfNew);
  }
  if (phone2?.trim()) {
    db.prepare(`${q} AND c.phone=?`).all(phone2.trim()).forEach(pushIfNew);
    db.prepare(`${q} AND c.phone2=?`).all(phone2.trim()).forEach(pushIfNew);
  }
  if (email?.trim()) {
    db.prepare(`${q} AND lower(c.email)=lower(?)`).all(email.trim()).forEach(pushIfNew);
  }
  if (results.length > 0) {
    addLog(req.user.id, req.user.name, `فحص تكرار: ${phone||email}`, 'client', results[0]?.id||'', results[0]?.name||'');
  }
  res.json({ duplicates: results, count: results.length });
});

// GET /api/clients/pipeline — board view grouped by stage
app.get('/api/clients/pipeline', auth, (req, res) => {
  const isManager = ['director','marketing'].includes(req.user.role);
  const q = isManager
    ? `SELECT c.*, u.name as assigned_name FROM clients c LEFT JOIN users u ON c.assigned_to=u.id WHERE c.is_deleted=0 ORDER BY c.updated_at DESC`
    : `SELECT c.*, u.name as assigned_name FROM clients c LEFT JOIN users u ON c.assigned_to=u.id WHERE c.is_deleted=0 AND c.assigned_to=? ORDER BY c.updated_at DESC`;
  const clients = isManager ? db.prepare(q).all() : db.prepare(q).all(req.user.id);
  const board = {};
  for (const stage of PIPELINE_STAGES) board[stage] = [];
  for (const c of clients) {
    const stage = PIPELINE_STAGES.includes(c.pipeline_stage) ? c.pipeline_stage : 'new';
    board[stage].push(c);
  }
  res.json({ stages: PIPELINE_STAGES, board });
});

app.get('/api/clients/:id/comments', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM client_comments WHERE client_id=? AND is_deleted=0 ORDER BY created_at DESC').all(req.params.id));
});

app.post('/api/clients/:id/comments', auth, (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'النص مطلوب' });
  const id = gid('cc');
  db.prepare(`INSERT INTO client_comments (id,client_id,user_id,user_name,text) VALUES (?,?,?,?,?)`).run(id,req.params.id,req.user.id,req.user.name,text.trim());
  addLog(req.user.id,req.user.name,'تعليق على عميل','client',req.params.id,text.slice(0,50));
  res.json(db.prepare('SELECT * FROM client_comments WHERE id=?').get(id));
});

app.delete('/api/clients/:id/comments/:cid', auth, (req, res) => {
  const comment = db.prepare('SELECT * FROM client_comments WHERE id=?').get(req.params.cid);
  if (!comment) return res.status(404).json({ error: 'التعليق غير موجود' });
  if (comment.user_id !== req.user.id && req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  db.prepare('UPDATE client_comments SET is_deleted=1 WHERE id=?').run(req.params.cid);
  res.json({ ok: true });
});

// ═══ TASKS ═══
app.get('/api/tasks', auth, (req, res) => {
  const canAll = ['director','marketing'].includes(req.user.role);
  const tasks = canAll
    ? db.prepare('SELECT * FROM tasks WHERE is_deleted=0 ORDER BY created_at DESC').all()
    : db.prepare('SELECT * FROM tasks WHERE is_deleted=0 AND assigned_to=? ORDER BY created_at DESC').all(req.user.id);
  res.json(tasks);
});

app.post('/api/tasks', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const f = req.body;
  if (!f.title) return res.status(400).json({ error: 'عنوان المهمة مطلوب' });
  const id = gid('t');
  db.prepare(`INSERT INTO tasks (id,title,description,status,priority,task_type,department,assigned_to,created_by,due_date,start_date,is_daily) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,f.title,f.description||'',f.status||'pending',f.priority||'medium',f.task_type||'general',f.department||'',f.assigned_to||'',req.user.id,f.due_date||'',f.start_date||'',f.is_daily?1:0);
  addLog(req.user.id,req.user.name,'إنشاء مهمة','task',id,f.title);
  if (f.assigned_to) addNotif('مهمة جديدة مسندة إليك',f.title,'task',[],'tasks','normal',f.assigned_to);
  res.json(db.prepare('SELECT * FROM tasks WHERE id=?').get(id));
});

app.put('/api/tasks/:id', auth, (req, res) => {
  const f = req.body;
  const existing = db.prepare('SELECT * FROM tasks WHERE id=?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'المهمة غير موجودة' });
  const canEdit = ['director','marketing'].includes(req.user.role) || existing.assigned_to === req.user.id;
  if (!canEdit) return res.status(403).json({ error: 'غير مصرح' });

  let startedAt = f.started_at || existing.started_at;
  let completedAt = f.completed_at || existing.completed_at;
  if (f.status === 'in_progress' && !startedAt) startedAt = now();
  if (f.status === 'done' && !completedAt) completedAt = now();

  db.prepare(`UPDATE tasks SET title=?,description=?,status=?,priority=?,task_type=?,department=?,assigned_to=?,due_date=?,start_date=?,started_at=?,completed_at=?,completion_notes=?,is_daily=?,updated_at=datetime('now') WHERE id=?`).run(f.title||existing.title,f.description||'',f.status||existing.status,f.priority||existing.priority,f.task_type||existing.task_type,f.department||'',f.assigned_to||existing.assigned_to,f.due_date||existing.due_date,f.start_date||existing.start_date,startedAt,completedAt,f.completion_notes||'',f.is_daily?1:0,req.params.id);
  addLog(req.user.id,req.user.name,'تعديل مهمة','task',req.params.id,f.title||existing.title);
  res.json(db.prepare('SELECT * FROM tasks WHERE id=?').get(req.params.id));
});

app.delete('/api/tasks/:id', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare(`UPDATE tasks SET is_deleted=1,updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  addLog(req.user.id,req.user.name,'حذف مهمة','task',req.params.id,'');
  res.json({ ok: true });
});

// ═══ CAMPAIGNS ═══
app.get('/api/campaigns', auth, (req, res) => {
  const canAll = ['director','marketing','data_entry'].includes(req.user.role);
  const campaigns = canAll
    ? db.prepare('SELECT * FROM campaigns WHERE is_deleted=0 ORDER BY created_at DESC').all()
    : db.prepare("SELECT * FROM campaigns WHERE is_deleted=0 AND (assigned_sales=? OR assigned_sales='' OR assigned_sales IS NULL) ORDER BY created_at DESC").all(req.user.id);
  res.json(campaigns);
});

app.post('/api/campaigns', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const f = req.body;
  if (!f.name) return res.status(400).json({ error: 'اسم الحملة مطلوب' });
  const id = gid('camp');
  db.prepare(`INSERT INTO campaigns (id,name,platform,status,leads,qualified_leads,budget,spent,reach,impressions,messages,calls,assigned_sales,created_by,start_date,end_date,objective,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,f.name,f.platform||'facebook',f.status||'active',f.leads||0,f.qualified_leads||0,f.budget||0,f.spent||0,f.reach||0,f.impressions||0,f.messages||0,f.calls||0,f.assigned_sales||'',req.user.id,f.start_date||'',f.end_date||'',f.objective||'',f.notes||'');
  addLog(req.user.id,req.user.name,'إنشاء حملة','campaign',id,f.name);
  res.json(db.prepare('SELECT * FROM campaigns WHERE id=?').get(id));
});

app.put('/api/campaigns/:id', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const f = req.body;
  db.prepare(`UPDATE campaigns SET name=?,platform=?,status=?,leads=?,qualified_leads=?,budget=?,spent=?,reach=?,impressions=?,messages=?,calls=?,assigned_sales=?,start_date=?,end_date=?,objective=?,notes=?,updated_at=datetime('now') WHERE id=? AND is_deleted=0`).run(f.name,f.platform||'facebook',f.status||'active',f.leads||0,f.qualified_leads||0,f.budget||0,f.spent||0,f.reach||0,f.impressions||0,f.messages||0,f.calls||0,f.assigned_sales||'',f.start_date||'',f.end_date||'',f.objective||'',f.notes||'',req.params.id);
  addLog(req.user.id,req.user.name,'تعديل حملة','campaign',req.params.id,f.name);
  res.json(db.prepare('SELECT * FROM campaigns WHERE id=?').get(req.params.id));
});

app.delete('/api/campaigns/:id', auth, (req, res) => {
  if (!['director'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare(`UPDATE campaigns SET is_deleted=1,updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ═══ CAMPAIGN REQUESTS ═══
app.get('/api/ad-requests', auth, (req, res) => {
  const isAdmin = ['director','marketing'].includes(req.user.role);
  const reqs = isAdmin
    ? db.prepare('SELECT * FROM campaign_requests WHERE is_deleted=0 ORDER BY created_at DESC').all()
    : db.prepare('SELECT * FROM campaign_requests WHERE is_deleted=0 AND requested_by=? ORDER BY created_at DESC').all(req.user.id);
  res.json(reqs);
});

app.post('/api/ad-requests', auth, (req, res) => {
  const f = req.body;
  const id = gid('ar');
  db.prepare(`INSERT INTO campaign_requests (id,requested_by,unit_id,campaign_type,objective,target_audience,city_area,price_range,content_type,summary,cta,notes,budget,platform) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,req.user.id,f.unit_id||'',f.campaign_type||'',f.objective||'',f.target_audience||'',f.city_area||'',f.price_range||'',f.content_type||'',f.summary||'',f.cta||'',f.notes||'',f.budget||0,f.platform||'facebook');
  addLog(req.user.id,req.user.name,'طلب حملة جديدة','ad_request',id,`وحدة: ${f.unit_id}`);
  addNotif('طلب حملة جديد',`من ${req.user.name}`, 'campaign',['marketing','director'],'ad_requests','normal');
  res.json(db.prepare('SELECT * FROM campaign_requests WHERE id=?').get(id));
});

app.put('/api/ad-requests/:id', auth, (req, res) => {
  const { status, marketing_notes, rejected_reason } = req.body;
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare(`UPDATE campaign_requests SET status=?,marketing_notes=?,rejected_reason=?,updated_at=datetime('now') WHERE id=?`).run(status,marketing_notes||'',rejected_reason||'',req.params.id);
  const r = db.prepare('SELECT * FROM campaign_requests WHERE id=?').get(req.params.id);
  addLog(req.user.id,req.user.name,status==='active'?'موافقة على طلب حملة':'رفض طلب حملة','ad_request',req.params.id,'');
  res.json(r);
});

app.delete('/api/ad-requests/:id', auth, (req, res) => {
  db.prepare(`UPDATE campaign_requests SET is_deleted=1,updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ═══ FILE UPLOAD ═══
app.post('/api/files/upload', auth, uploadLimiter, upload.array('files', 20), (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
  const { linked_to, linked_type, folder } = req.body;
  const saved = [];
  for (const file of req.files) {
    const id = gid('f');
    const url = `/uploads/${file.filename}`;
    const ftype = file.mimetype.startsWith('image/') ? 'image' : file.mimetype.startsWith('video/') ? 'video' : file.mimetype === 'application/pdf' ? 'pdf' : 'document';
    const sizeLbl = file.size < 1048576 ? `${(file.size/1024).toFixed(0)} KB` : `${(file.size/1048576).toFixed(1)} MB`;
    db.prepare(`INSERT INTO files (id,name,original_name,size_bytes,size_label,file_type,mime_type,url,linked_to,linked_type,folder,status,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,file.filename,file.originalname,file.size,sizeLbl,ftype,file.mimetype,url,linked_to||'',linked_type||'',folder||'عام','approved',req.user.id);
    saved.push(db.prepare('SELECT f.*,u.name as uploader_name FROM files f LEFT JOIN users u ON f.uploaded_by=u.id WHERE f.id=?').get(id));
  }
  addLog(req.user.id,req.user.name,'رفع ملفات','file','',`${saved.length} ملف`);
  res.json(saved);
});

app.get('/api/files', auth, (req, res) => {
  const { linked_to, linked_type } = req.query;
  const isAdmin = ['director','marketing'].includes(req.user.role);
  let q = 'SELECT f.*,u.name as uploader_name FROM files f LEFT JOIN users u ON f.uploaded_by=u.id WHERE f.is_deleted=0';
  const params = [];
  if (!isAdmin) { q += ' AND f.uploaded_by=?'; params.push(req.user.id); }
  if (linked_to) { q += ' AND f.linked_to=?'; params.push(linked_to); }
  if (linked_type) { q += ' AND f.linked_type=?'; params.push(linked_type); }
  q += ' ORDER BY f.created_at DESC';
  res.json(db.prepare(q).all(...params));
});

app.put('/api/files/:id/status', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare('UPDATE files SET status=? WHERE id=?').run(req.body.status, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/files/:id', auth, (req, res) => {
  const file = db.prepare('SELECT * FROM files WHERE id=?').get(req.params.id);
  if (!file) return res.status(404).json({ error: 'الملف غير موجود' });
  if (file.uploaded_by !== req.user.id && req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  db.prepare('UPDATE files SET is_deleted=1 WHERE id=?').run(req.params.id);
  const filePath = path.join(uploadsDir, path.basename(file.url));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  res.json({ ok: true });
});

// Protected file download — auth required; access scoped by role
app.get('/api/files/:id/download', auth, (req, res) => {
  const file = db.prepare('SELECT * FROM files WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!file) return res.status(404).json({ error: 'الملف غير موجود' });
  const isManager = ['director', 'marketing'].includes(req.user.role);
  if (!isManager && file.uploaded_by !== req.user.id) {
    // Check if linked to a client the user owns
    if (file.linked_type === 'client') {
      const client = db.prepare('SELECT assigned_to FROM clients WHERE id=?').get(file.linked_to);
      if (!client || client.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });
    } else {
      return res.status(403).json({ error: 'غير مصرح' });
    }
  }
  const filePath = path.join(uploadsDir, path.basename(file.url));
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'الملف غير موجود على الخادم' });
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(file.original_name || file.name)}`);
  res.sendFile(filePath);
});

// ═══ MESSAGES ═══
app.get('/api/messages', auth, (req, res) => {
  const msgs = db.prepare('SELECT m.*,u.name as from_name FROM messages m LEFT JOIN users u ON m.from_user=u.id WHERE m.from_user=? OR m.to_user=? ORDER BY m.created_at ASC').all(req.user.id,req.user.id);
  db.prepare('UPDATE messages SET is_read=1 WHERE to_user=? AND is_read=0').run(req.user.id);
  res.json(msgs);
});

app.post('/api/messages', auth, (req, res) => {
  const { to_user, text } = req.body;
  if (!to_user || !text?.trim()) return res.status(400).json({ error: 'المستلم والنص مطلوبان' });
  const id = gid('msg');
  db.prepare(`INSERT INTO messages (id,from_user,to_user,text) VALUES (?,?,?,?)`).run(id,req.user.id,to_user,text.trim());
  res.json(db.prepare('SELECT m.*,u.name as from_name FROM messages m LEFT JOIN users u ON m.from_user=u.id WHERE m.id=?').get(id));
});

// ═══ VISITS ═══
app.get('/api/visits', auth, (req, res) => {
  const isAdmin = ['director'].includes(req.user.role);
  const visits = isAdmin
    ? db.prepare('SELECT * FROM visits ORDER BY created_at DESC').all()
    : db.prepare('SELECT * FROM visits WHERE sales_id=? OR created_by=? ORDER BY created_at DESC').all(req.user.id,req.user.id);
  res.json(visits);
});

app.post('/api/visits', auth, (req, res) => {
  const f = req.body;
  if (!f.client_id) return res.status(400).json({ error: 'العميل مطلوب' });
  const id = gid('v');
  const client = db.prepare('SELECT name FROM clients WHERE id=?').get(f.client_id);
  db.prepare(`INSERT INTO visits (id,client_id,client_name,sales_id,visit_date,signed,notes,created_by) VALUES (?,?,?,?,?,?,?,?)`).run(id,f.client_id,client?.name||f.client_name||'',f.sales_id||req.user.id,f.visit_date||new Date().toISOString().split('T')[0],f.signed?1:0,f.notes||'',req.user.id);
  if (f.signed) db.prepare(`UPDATE clients SET signed=1,visited=1,updated_at=datetime('now') WHERE id=?`).run(f.client_id);
  else db.prepare(`UPDATE clients SET visited=1,updated_at=datetime('now') WHERE id=?`).run(f.client_id);
  addLog(req.user.id,req.user.name,'تسجيل زيارة','visit',id,client?.name||'');
  res.json(db.prepare('SELECT * FROM visits WHERE id=?').get(id));
});

// ═══ SALES ACTIVITY ═══
app.get('/api/sales-activity', auth, (req, res) => {
  const isAdmin = ['director','marketing'].includes(req.user.role);
  const acts = isAdmin
    ? db.prepare('SELECT sa.*,u.name as user_name FROM sales_activity sa LEFT JOIN users u ON sa.user_id=u.id ORDER BY sa.activity_date DESC LIMIT 90').all()
    : db.prepare('SELECT * FROM sales_activity WHERE user_id=? ORDER BY activity_date DESC LIMIT 90').all(req.user.id);
  res.json(acts);
});

app.post('/api/sales-activity', auth, (req, res) => {
  const f = req.body;
  const date = f.activity_date || new Date().toISOString().split('T')[0];
  const existing = db.prepare('SELECT id FROM sales_activity WHERE user_id=? AND activity_date=?').get(req.user.id, date);
  if (existing) {
    db.prepare(`UPDATE sales_activity SET contacts=?,follow_ups=?,visits=?,bookings=?,deals=?,notes=?,updated_at=datetime('now') WHERE id=?`).run(f.contacts||0,f.follow_ups||0,f.visits||0,f.bookings||0,f.deals||0,f.notes||'',existing.id);
    addLog(req.user.id,req.user.name,'تحديث نشاط يومي','activity',existing.id,date);
    res.json(db.prepare('SELECT * FROM sales_activity WHERE id=?').get(existing.id));
  } else {
    const id = gid('sa');
    db.prepare(`INSERT INTO sales_activity (id,user_id,activity_date,contacts,follow_ups,visits,bookings,deals,notes) VALUES (?,?,?,?,?,?,?,?,?)`).run(id,req.user.id,date,f.contacts||0,f.follow_ups||0,f.visits||0,f.bookings||0,f.deals||0,f.notes||'');
    addLog(req.user.id,req.user.name,'تسجيل نشاط يومي','activity',id,date);
    res.json(db.prepare('SELECT * FROM sales_activity WHERE id=?').get(id));
  }
});

// ═══ NOTIFICATIONS ═══
app.get('/api/notifications', auth, (req, res) => {
  let notifs;
  const role = req.user.role;
  const uid = req.user.id;
  if (role === 'director') {
    notifs = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 60').all();
  } else {
    notifs = db.prepare(`SELECT * FROM notifications WHERE target_user=? OR target_roles LIKE ? ORDER BY created_at DESC LIMIT 40`).all(uid, `%"${role}"%`);
  }
  res.json(notifs);
});

app.post('/api/notifications', auth, (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  const { title, message, type, roles, target_user, link, priority } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: 'العنوان مطلوب' });
  addNotif(title, message||'', type||'info', roles||[], link||'', priority||'normal', target_user||'');
  res.json({ ok: true });
});

app.get('/api/notifications/:id', auth, (req, res) => {
  const n = db.prepare('SELECT * FROM notifications WHERE id=?').get(req.params.id);
  if (!n) return res.status(404).json({ error: 'الإشعار غير موجود' });
  db.prepare('UPDATE notifications SET is_read=1 WHERE id=?').run(req.params.id);
  res.json(n);
});

app.put('/api/notifications/read-all', auth, (req, res) => {
  if (req.user.role === 'director') db.prepare('UPDATE notifications SET is_read=1').run();
  else if (req.user.role === 'marketing') db.prepare("UPDATE notifications SET is_read=1 WHERE target_user=? OR target_roles LIKE '%marketing%'").run(req.user.id);
  else db.prepare('UPDATE notifications SET is_read=1 WHERE target_user=?').run(req.user.id);
  res.json({ ok: true });
});

app.put('/api/notifications/:id/read', auth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read=1 WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ═══ AUDIT LOGS ═══
app.get('/api/logs', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const { type, user_id, from, to, limit } = req.query;
  let q = 'SELECT * FROM audit_logs WHERE 1=1';
  const params = [];
  if (type) { q += ' AND entity_type=?'; params.push(type); }
  if (user_id) { q += ' AND user_id=?'; params.push(user_id); }
  if (from) { q += ' AND created_at>=?'; params.push(from); }
  if (to) { q += ' AND created_at<=?'; params.push(to + ' 23:59:59'); }
  q += ' ORDER BY created_at DESC LIMIT ?';
  params.push(parseInt(limit) || 200);
  res.json(db.prepare(q).all(...params));
});

// ═══ GROUPS ═══
app.get('/api/groups', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM groups ORDER BY name').all());
});

app.post('/api/groups', auth, (req, res) => {
  const { name, color } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'الاسم مطلوب' });
  const id = gid('g');
  db.prepare(`INSERT INTO groups (id,name,color,created_by) VALUES (?,?,?,?)`).run(id, name.trim(), color||'#3B82F6', req.user.id);
  res.json(db.prepare('SELECT * FROM groups WHERE id=?').get(id));
});

// ═══ SETTINGS ═══
const SENSITIVE_KEYS = ['openai_api_key', 'api_key', 'secret_key', 'webhook_secret'];
const maskSecret = (val) => {
  const s = val.toString();
  return s.length > 4 ? '•'.repeat(s.length - 4) + s.slice(-4) : '••••';
};

app.get('/api/settings', auth, (req, res) => {
  const rows = db.prepare('SELECT key,value FROM settings').all();
  const out = {};
  for (const r of rows) {
    try { out[r.key] = JSON.parse(r.value); } catch { out[r.key] = r.value; }
  }
  // Always mask sensitive keys — raw secrets never leave the server via this endpoint
  for (const k of SENSITIVE_KEYS) {
    if (out[k]) out[k] = maskSecret(out[k]);
  }
  res.json({ companyName:'IL Real Estate', dark:false, targets:{leads:200,deals:10,revenue:10000000}, ...out });
});

// Director-only: reveal a single setting's raw value (for UI that needs to verify key is set)
app.get('/api/settings/reveal/:key', auth, requireRole('director'), (req, res) => {
  if (!SENSITIVE_KEYS.includes(req.params.key)) return res.status(400).json({ error: 'المفتاح غير قابل للكشف' });
  const row = db.prepare('SELECT value FROM settings WHERE key=?').get(req.params.key);
  if (!row) return res.json({ value: null });
  try { return res.json({ value: JSON.parse(row.value) }); } catch { return res.json({ value: row.value }); }
});

app.put('/api/settings', auth, requireRole('director'), (req, res) => {
  for (const [key, val] of Object.entries(req.body)) {
    db.prepare(`INSERT OR REPLACE INTO settings (key,value,updated_at,updated_by) VALUES (?,?,datetime('now'),?)`).run(key, JSON.stringify(val), req.user.id);
  }
  res.json({ ok: true });
});

// ═══ AI TEST KEY ═══
app.post('/api/ai/test-key', auth, async (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  const { key } = req.body;
  if (!key?.trim()) return res.status(400).json({ ok: false, msg: 'المفتاح مطلوب' });
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key.trim()}` },
      body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'قل: مرحبا فقط' }], max_tokens: 20 })
    });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      return res.json({ ok: false, msg: e.error?.message || `خطأ ${r.status}` });
    }
    const d = await r.json();
    res.json({ ok: true, msg: d.choices[0]?.message?.content || 'الاتصال ناجح' });
  } catch(e) {
    res.json({ ok: false, msg: e.message });
  }
});

// ═══ AI CHAT (OpenAI GPT + Function Calling) ═══
app.post('/api/ai/chat', auth, async (req, res) => {
  const { message, history = [] } = req.body;
  if (!message?.trim()) return res.status(400).json({ error: 'الرسالة مطلوبة' });

  // Load API key from settings
  const keyRow = db.prepare("SELECT value FROM settings WHERE key='openai_api_key'").get();
  const apiKey = keyRow ? JSON.parse(keyRow.value) : null;

  const today = new Date().toISOString().split('T')[0];
  const isAdmin = ['director', 'marketing'].includes(req.user.role);
  const uid = req.user.id;

  // Build live platform context
  const stats = {
    clients:     db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0').get().c,
    hotClients:  db.prepare("SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND status='hot'").get().c,
    units:       db.prepare('SELECT COUNT(*) as c FROM units WHERE is_deleted=0').get().c,
    availUnits:  db.prepare("SELECT COUNT(*) as c FROM units WHERE is_deleted=0 AND status='available'").get().c,
    tasks:       db.prepare("SELECT COUNT(*) as c FROM tasks WHERE is_deleted=0 AND status NOT IN ('done','cancelled')").get().c,
    camps:       db.prepare("SELECT COUNT(*) as c FROM campaigns WHERE is_deleted=0 AND status='active'").get().c,
    team:        db.prepare("SELECT COUNT(*) as c FROM users WHERE is_deleted=0 AND status='approved'").get().c,
    todayNew:    db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND date(created_at)=?').get(today).c,
  };

  const recentClients = (isAdmin
    ? db.prepare('SELECT id,name,phone,status,source,project,assigned_to,quality,follow_up,notes FROM clients WHERE is_deleted=0 ORDER BY created_at DESC LIMIT 25').all()
    : db.prepare('SELECT id,name,phone,status,source,project,assigned_to,quality,follow_up,notes FROM clients WHERE is_deleted=0 AND assigned_to=? ORDER BY created_at DESC LIMIT 25').all(uid)
  );

  const units = db.prepare("SELECT id,code,project,type,rooms,area,floor,price,status,assigned_to,description FROM units WHERE is_deleted=0 ORDER BY created_at DESC LIMIT 30").all();
  const pendingTasks = (isAdmin
    ? db.prepare("SELECT id,title,priority,status,assigned_to,due_date,description FROM tasks WHERE is_deleted=0 AND status NOT IN ('done','cancelled') ORDER BY created_at DESC LIMIT 20").all()
    : db.prepare("SELECT id,title,priority,status,due_date FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status NOT IN ('done','cancelled') ORDER BY created_at DESC LIMIT 20").all(uid)
  );
  const activeCamps = db.prepare("SELECT id,name,platform,leads,qualified_leads,spent,budget,objective FROM campaigns WHERE is_deleted=0 AND status='active' ORDER BY created_at DESC LIMIT 10").all();
  const team = db.prepare("SELECT id,name,role,department,phone FROM users WHERE is_deleted=0 AND status='approved' ORDER BY role,name").all();

  const companyRow = db.prepare("SELECT value FROM settings WHERE key='companyName'").get();
  const companyName = companyRow ? JSON.parse(companyRow.value) : 'IL Real Estate';

  const systemPrompt = `أنت مساعد ذكاء اصطناعي متخصص لشركة "${companyName}" العقارية. تعمل داخل منصة IL Real Estate OS.
المستخدم: ${req.user.name} | الدور: ${req.user.role} | التاريخ: ${today}

══ إحصائيات المنصة ══
العملاء: ${stats.clients} (ساخنون: ${stats.hotClients}) | اليوم الجديد: ${stats.todayNew}
الوحدات: ${stats.units} إجمالي (${stats.availUnits} متاحة)
المهام النشطة: ${stats.tasks} | الحملات النشطة: ${stats.camps} | الفريق: ${stats.team}

══ العملاء (${recentClients.length}) ══
${recentClients.map(c=>`[${c.id}] ${c.name} | ${c.phone} | ${c.status} | ${c.project||'—'} | جودة:${c.quality}% | متابعة:${c.follow_up||'—'}${c.notes?` | ملاحظات:${c.notes.slice(0,40)}`:''}${c.assigned_to?` | مندوب:${c.assigned_to}`:''}`).join('\n')}

══ الوحدات (${units.length}) ══
${units.map(u=>`[${u.id}] ${u.code} | ${u.type} ${u.rooms||''}غ | ${u.area||0}م² | ${Number(u.price||0).toLocaleString()} ج.م | ${u.status} | ${u.project||'—'}${u.assigned_to?` | مسند:${u.assigned_to}`:''}`).join('\n')}

══ المهام النشطة (${pendingTasks.length}) ══
${pendingTasks.map(t=>`[${t.id}] ${t.title} | ${t.priority} | ${t.status} | موعد:${t.due_date||'—'}${t.assigned_to?` | مسند:${t.assigned_to}`:''}`).join('\n')}

══ الحملات النشطة ══
${activeCamps.map(c=>`[${c.id}] ${c.name} | ${c.platform} | ليدات:${c.leads} | مؤهلة:${c.qualified_leads} | إنفاق:${Number(c.spent||0).toLocaleString()} ج.م`).join('\n')}

══ الفريق ══
${team.map(u=>`[${u.id}] ${u.name} | ${u.role} | ${u.department||'—'} | ${u.phone||'—'}`).join('\n')}

══ تعليمات ══
- تحدث بالعربية دائماً وكن دقيقاً ومفيداً
- لديك صلاحية إنشاء وتعديل البيانات باستخدام الأدوات المتاحة
- استخدم الـ IDs الظاهرة أعلاه عند التعديل
- عند توليد إعلانات أو رسائل واتساب كن احترافياً ومقنعاً
- يمكنك تحليل الأداء، اقتراح استراتيجيات، وتنفيذ طلبات مباشرة`;

  // OpenAI Function Calling Tools
  const tools = [
    { type:"function", function:{ name:"create_client", description:"إضافة عميل جديد للمنصة",
      parameters:{ type:"object", properties:{
        name:{type:"string"}, phone:{type:"string"}, status:{type:"string",enum:["hot","warm","cold"]},
        source:{type:"string"}, project:{type:"string"}, notes:{type:"string"},
        follow_up:{type:"string",description:"YYYY-MM-DD"}, assigned_to:{type:"string",description:"user ID"},
        quality:{type:"number",minimum:0,maximum:100}
      }, required:["name","phone"] }
    }},
    { type:"function", function:{ name:"update_client", description:"تحديث بيانات عميل موجود",
      parameters:{ type:"object", properties:{
        id:{type:"string"}, status:{type:"string",enum:["hot","warm","cold"]},
        notes:{type:"string"}, follow_up:{type:"string"}, quality:{type:"number"},
        qualified:{type:"boolean"}, visited:{type:"boolean"}, signed:{type:"boolean"},
        assigned_to:{type:"string"}
      }, required:["id"] }
    }},
    { type:"function", function:{ name:"create_task", description:"إنشاء مهمة جديدة",
      parameters:{ type:"object", properties:{
        title:{type:"string"}, description:{type:"string"},
        priority:{type:"string",enum:["urgent","high","medium","low"]},
        assigned_to:{type:"string",description:"user ID"},
        due_date:{type:"string",description:"YYYY-MM-DD"}
      }, required:["title"] }
    }},
    { type:"function", function:{ name:"update_unit", description:"تعديل حالة أو بيانات وحدة عقارية",
      parameters:{ type:"object", properties:{
        id:{type:"string"}, status:{type:"string",enum:["available","reserved","sold"]},
        notes:{type:"string"}, assigned_to:{type:"string"}, price:{type:"number"}
      }, required:["id"] }
    }},
    { type:"function", function:{ name:"send_notification", description:"إرسال إشعار لأحد أعضاء الفريق",
      parameters:{ type:"object", properties:{
        title:{type:"string"}, message:{type:"string"}, target_user:{type:"string",description:"user ID"},
      }, required:["title","message"] }
    }},
    { type:"function", function:{ name:"get_client_detail", description:"جلب تفاصيل كاملة لعميل محدد",
      parameters:{ type:"object", properties:{ id:{type:"string"} }, required:["id"] }
    }},
    { type:"function", function:{ name:"get_unit_detail", description:"جلب تفاصيل كاملة لوحدة محددة",
      parameters:{ type:"object", properties:{ id:{type:"string"} }, required:["id"] }
    }},
  ];

  // Execute tool calls against the database
  const runTool = (name, args) => {
    try {
      if (name === 'create_client') {
        if (!['director','marketing','sales'].includes(req.user.role)) return { ok:false, msg:'ليس لديك صلاحية' };
        const id = gid('c');
        db.prepare(`INSERT INTO clients (id,name,phone,status,source,assigned_to,notes,follow_up,project,quality,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(id,args.name,args.phone,args.status||'warm',args.source||'other',args.assigned_to||uid,args.notes||'',args.follow_up||'',args.project||'',args.quality||50,uid);
        addLog(uid,req.user.name,'إضافة عميل (AI)','client',id,args.name);
        return { ok:true, id, msg:`✓ تم إضافة العميل "${args.name}"` };
      }
      if (name === 'update_client') {
        const ex = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(args.id);
        if (!ex) return { ok:false, msg:'العميل غير موجود' };
        if (!isAdmin && ex.assigned_to !== uid) return { ok:false, msg:'ليس لديك صلاحية' };
        db.prepare(`UPDATE clients SET status=?,notes=?,follow_up=?,quality=?,qualified=?,visited=?,signed=?,assigned_to=?,updated_at=datetime('now') WHERE id=?`).run(args.status||ex.status,args.notes!==undefined?args.notes:ex.notes,args.follow_up||ex.follow_up,args.quality!==undefined?args.quality:ex.quality,args.qualified!==undefined?args.qualified?1:0:ex.qualified,args.visited!==undefined?args.visited?1:0:ex.visited,args.signed!==undefined?args.signed?1:0:ex.signed,args.assigned_to||ex.assigned_to,args.id);
        addLog(uid,req.user.name,'تعديل عميل (AI)','client',args.id,ex.name);
        return { ok:true, msg:`✓ تم تحديث بيانات "${ex.name}"` };
      }
      if (name === 'create_task') {
        if (!['director','marketing'].includes(req.user.role)) return { ok:false, msg:'فقط المدير والتسويق يمكنهم إنشاء مهام' };
        const id = gid('t');
        db.prepare(`INSERT INTO tasks (id,title,description,status,priority,assigned_to,created_by,due_date) VALUES (?,?,?,?,?,?,?,?)`).run(id,args.title,args.description||'','pending',args.priority||'medium',args.assigned_to||'',uid,args.due_date||'');
        addLog(uid,req.user.name,'إنشاء مهمة (AI)','task',id,args.title);
        if (args.assigned_to) addNotif('مهمة جديدة: '+args.title,'أُسندت إليك مهمة جديدة من المساعد الذكي','task',[],'tasks','normal',args.assigned_to);
        return { ok:true, id, msg:`✓ تم إنشاء المهمة "${args.title}"` };
      }
      if (name === 'update_unit') {
        if (!['director','marketing','data_entry'].includes(req.user.role)) return { ok:false, msg:'ليس لديك صلاحية' };
        const ex = db.prepare('SELECT * FROM units WHERE id=? AND is_deleted=0').get(args.id);
        if (!ex) return { ok:false, msg:'الوحدة غير موجودة' };
        db.prepare(`UPDATE units SET status=?,notes=?,assigned_to=?,price=?,updated_at=datetime('now') WHERE id=?`).run(args.status||ex.status,args.notes!==undefined?args.notes:ex.notes,args.assigned_to||ex.assigned_to,args.price||ex.price,args.id);
        addLog(uid,req.user.name,'تعديل وحدة (AI)','unit',args.id,ex.code);
        return { ok:true, msg:`✓ تم تحديث وحدة "${ex.code}"` };
      }
      if (name === 'send_notification') {
        addNotif(args.title, args.message||'', 'info', [], '', 'normal', args.target_user||'');
        return { ok:true, msg:`✓ تم إرسال الإشعار` };
      }
      if (name === 'get_client_detail') {
        const c = db.prepare('SELECT * FROM clients WHERE id=?').get(args.id);
        return c ? { ok:true, client:c } : { ok:false, msg:'غير موجود' };
      }
      if (name === 'get_unit_detail') {
        const u = db.prepare('SELECT * FROM units WHERE id=?').get(args.id);
        return u ? { ok:true, unit:u } : { ok:false, msg:'غير موجودة' };
      }
    } catch(e) { return { ok:false, msg:e.message }; }
  };

  // Log interaction
  db.prepare(`INSERT INTO audit_logs (id,user_id,user_name,action,entity_type,target) VALUES (?,?,?,'AI chat','ai',?)`).run(gid('log'),uid,req.user.name,message.slice(0,100));

  // ── Fallback (no API key) ──
  if (!apiKey) {
    const avail = db.prepare("SELECT * FROM units WHERE is_deleted=0 AND status='available'").all();
    const hot = db.prepare("SELECT * FROM clients WHERE is_deleted=0 AND status='hot'").all();
    const q = message.toLowerCase();
    let reply = '';
    if (q.includes('وحدات')||q.includes('متاح')) reply = `الوحدات المتاحة (${avail.length}):\n${avail.slice(0,5).map(u=>`• ${u.code} — ${u.type} | ${Number(u.price).toLocaleString('ar-EG')} ج.م`).join('\n')}`;
    else if (q.includes('عميل')||q.includes('ساخن')) reply = `العملاء الساخنون (${hot.length}):\n${hot.slice(0,5).map(c=>`• ${c.name} — ${c.phone}`).join('\n')}`;
    else reply = `ملخص سريع:\n• عملاء: ${stats.clients} (${stats.hotClients} ساخن)\n• وحدات متاحة: ${stats.availUnits}\n• مهام نشطة: ${stats.tasks}\n• حملات: ${stats.camps}\n\n⚙️ لتفعيل الذكاء الاصطناعي الكامل، أضف مفتاح OpenAI في الإعدادات > الذكاء الاصطناعي`;
    return res.json({ reply, timestamp: now(), model: 'fallback' });
  }

  // ── OpenAI GPT Call ──
  try {
    const messages = [
      { role:'system', content: systemPrompt },
      ...history.slice(-8).map(m=>({ role:m.role==='ai'?'assistant':'user', content:m.text })),
      { role:'user', content: message }
    ];

    const callGPT = async (msgs) => {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${apiKey}` },
        body: JSON.stringify({ model:'gpt-4o-mini', messages:msgs, tools, tool_choice:'auto', max_tokens:1200, temperature:0.7 })
      });
      if (!r.ok) { const e=await r.json().catch(()=>({})); throw new Error(e.error?.message||`OpenAI ${r.status}`); }
      return r.json();
    };

    let data = await callGPT(messages);
    let choice = data.choices[0];

    // Handle tool calls (function calling)
    if (choice.finish_reason === 'tool_calls') {
      messages.push({ role:'assistant', content:choice.message.content||null, tool_calls:choice.message.tool_calls });
      for (const tc of choice.message.tool_calls) {
        const args = JSON.parse(tc.function.arguments);
        const result = runTool(tc.function.name, args);
        messages.push({ tool_call_id:tc.id, role:'tool', content:JSON.stringify(result) });
      }
      data = await callGPT(messages);
      choice = data.choices[0];
    }

    res.json({ reply: choice.message.content || '...', timestamp: now(), model:'gpt-4o-mini' });
  } catch(e) {
    res.json({ reply:`⚠️ خطأ: ${e.message}`, timestamp:now(), error:true });
  }
});

// ═══ DIRECTOR NOTES ON TEAM ═══
app.put('/api/users/:id/note', auth, (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  const { note } = req.body;
  db.prepare("UPDATE users SET director_note=?,updated_at=datetime('now') WHERE id=?").run(note || '', req.params.id);
  res.json({ ok: true });
});

// ═══ SEARCH ═══
app.get('/api/search', auth, (req, res) => {
  const { q } = req.query;
  if (!q || !q.trim()) return res.json({ clients: [], units: [], tasks: [], users: [] });
  const s = `%${q.trim()}%`;
  const isAdmin = ['director', 'marketing'].includes(req.user.role);
  const clients = isAdmin
    ? db.prepare('SELECT id,name,phone,status,assigned_to FROM clients WHERE is_deleted=0 AND (name LIKE ? OR phone LIKE ?) LIMIT 6').all(s, s)
    : db.prepare('SELECT id,name,phone,status FROM clients WHERE is_deleted=0 AND assigned_to=? AND (name LIKE ? OR phone LIKE ?) LIMIT 6').all(req.user.id, s, s);
  const units = db.prepare('SELECT id,code,project,type,status,price FROM units WHERE is_deleted=0 AND (code LIKE ? OR project LIKE ? OR owner LIKE ?) LIMIT 5').all(s, s, s);
  const tasks = db.prepare('SELECT id,title,status,priority FROM tasks WHERE is_deleted=0 AND title LIKE ? LIMIT 4').all(s);
  const users = isAdmin ? db.prepare('SELECT id,name,role FROM users WHERE is_deleted=0 AND name LIKE ? LIMIT 4').all(s) : [];
  res.json({ clients, units, tasks, users });
});

// ═══ DASHBOARD SUMMARY ═══
app.get('/api/dashboard/summary', auth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const isAdmin = ['director', 'marketing'].includes(req.user.role);
  const uid = req.user.id;

  const totalClients = isAdmin
    ? db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0').get().c
    : db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND assigned_to=?').get(uid).c;
  const hotClients = isAdmin
    ? db.prepare("SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND status='hot'").get().c
    : db.prepare("SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND assigned_to=? AND status='hot'").get(uid).c;
  const todayClients = isAdmin
    ? db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND date(created_at)=?').get(today).c
    : db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND assigned_to=? AND date(created_at)=?').get(uid, today).c;
  const totalUnits = db.prepare('SELECT COUNT(*) as c FROM units WHERE is_deleted=0').get().c;
  const availUnits = db.prepare("SELECT COUNT(*) as c FROM units WHERE is_deleted=0 AND status='available'").get().c;
  const pendingTasks = isAdmin
    ? db.prepare("SELECT COUNT(*) as c FROM tasks WHERE is_deleted=0 AND status NOT IN ('done','cancelled')").get().c
    : db.prepare("SELECT COUNT(*) as c FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status NOT IN ('done','cancelled')").get(uid).c;
  const doneTasks = isAdmin
    ? db.prepare("SELECT COUNT(*) as c FROM tasks WHERE is_deleted=0 AND status='done'").get().c
    : db.prepare("SELECT COUNT(*) as c FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status='done'").get(uid).c;
  const activeCamps = isAdmin
    ? db.prepare("SELECT COUNT(*) as c FROM campaigns WHERE is_deleted=0 AND status='active'").get().c
    : db.prepare("SELECT COUNT(*) as c FROM campaigns WHERE is_deleted=0 AND status='active' AND (assigned_sales=? OR assigned_sales='' OR assigned_sales IS NULL)").get(uid).c;
  const campLeads = isAdmin
    ? db.prepare("SELECT COALESCE(SUM(leads),0) as s FROM campaigns WHERE is_deleted=0 AND status='active'").get().s
    : db.prepare("SELECT COALESCE(SUM(leads),0) as s FROM campaigns WHERE is_deleted=0 AND status='active' AND (assigned_sales=? OR assigned_sales='' OR assigned_sales IS NULL)").get(uid).s;
  const activeUsers = db.prepare("SELECT COUNT(*) as c FROM users WHERE is_deleted=0 AND status='approved'").get().c;
  const pendingAds = db.prepare("SELECT COUNT(*) as c FROM campaign_requests WHERE is_deleted=0 AND requested_by=? AND status='pending'").get(uid).c;
  const totalAds   = db.prepare("SELECT COUNT(*) as c FROM campaign_requests WHERE is_deleted=0 AND requested_by=?").get(uid).c;

  // 7-day sparklines
  const chart = { clients: [], units: [], tasks: [], leads: [] };
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const cc = isAdmin
      ? db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND date(created_at)=?').get(ds).c
      : db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND assigned_to=? AND date(created_at)=?').get(uid, ds).c;
    const uc = db.prepare("SELECT COUNT(*) as c FROM units WHERE is_deleted=0 AND date(created_at)=?").get(ds).c;
    const tc = isAdmin
      ? db.prepare("SELECT COUNT(*) as c FROM tasks WHERE is_deleted=0 AND date(created_at)=?").get(ds).c
      : db.prepare("SELECT COUNT(*) as c FROM tasks WHERE is_deleted=0 AND assigned_to=? AND date(created_at)=?").get(uid, ds).c;
    const lc = db.prepare("SELECT COALESCE(SUM(leads),0) as s FROM campaigns WHERE is_deleted=0 AND date(created_at)<=?").get(ds).s;
    chart.clients.push({ value: cc });
    chart.units.push({ value: uc });
    chart.tasks.push({ value: tc });
    chart.leads.push({ value: lc });
  }

  // Recent clients
  const recentClients = isAdmin
    ? db.prepare('SELECT id,name,phone,status,follow_up FROM clients WHERE is_deleted=0 ORDER BY created_at DESC LIMIT 8').all()
    : db.prepare('SELECT id,name,phone,status,follow_up FROM clients WHERE is_deleted=0 AND assigned_to=? ORDER BY created_at DESC LIMIT 8').all(uid);

  // Urgent tasks
  const urgentTasks = isAdmin
    ? db.prepare("SELECT id,title,priority,status,due_date,assigned_to FROM tasks WHERE is_deleted=0 AND status NOT IN ('done','cancelled') AND priority IN ('urgent','high') ORDER BY due_date ASC LIMIT 6").all()
    : db.prepare("SELECT id,title,priority,status,due_date,assigned_to FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status NOT IN ('done','cancelled') ORDER BY due_date ASC LIMIT 6").all(uid);

  res.json({
    totals: { clients: totalClients, hotClients, todayClients, units: totalUnits, availUnits, pendingTasks, doneTasks, activeCamps, campLeads, activeUsers, pendingAds, totalAds },
    chart,
    recentClients,
    urgentTasks,
  });
});

// ═══ CLIENT DETAIL ═══
app.get('/api/clients/:id/detail', auth, (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'العميل غير موجود' });
  const canView = ['director', 'marketing'].includes(req.user.role) || client.assigned_to === req.user.id;
  if (!canView) return res.status(403).json({ error: 'غير مصرح' });
  const comments = db.prepare('SELECT * FROM client_comments WHERE client_id=? AND is_deleted=0 ORDER BY created_at ASC').all(req.params.id);
  const assignedUser = client.assigned_to ? db.prepare('SELECT id,name,role,phone FROM users WHERE id=?').get(client.assigned_to) : null;
  const visits = db.prepare('SELECT * FROM visits WHERE client_id=? ORDER BY created_at DESC').all(req.params.id);
  const interestedUnit = client.interested_unit_id
    ? db.prepare('SELECT id,code,project,type,rooms,area,floor,price,status,featured FROM units WHERE id=? AND is_deleted=0').get(client.interested_unit_id)
    : null;
  const interactions = db.prepare('SELECT COUNT(*) as c FROM client_contacts WHERE client_id=?').get(req.params.id)?.c || client.interactions || 0;
  res.json({ client: {...client, interactions}, comments, assignedUser, visits, interestedUnit });
});

// ═══ CLIENT EXPORT ═══
app.get('/api/clients/export', auth, (req, res) => {
  if (!['director', 'marketing', 'sales'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const isAdmin = ['director', 'marketing'].includes(req.user.role);
  const data = isAdmin
    ? db.prepare('SELECT name,phone,email,status,source,notes,follow_up,project,type,qualified,visited,signed,quality,created_at FROM clients WHERE is_deleted=0 ORDER BY created_at DESC').all()
    : db.prepare('SELECT name,phone,email,status,source,notes,follow_up,project,type,qualified,visited,signed,quality,created_at FROM clients WHERE is_deleted=0 AND assigned_to=? ORDER BY created_at DESC').all(req.user.id);
  const cols = ['name','phone','email','status','source','notes','follow_up','project','type','qualified','visited','signed','quality','created_at'];
  const hdrs = ['الاسم','الهاتف','البريد','الحالة','المصدر','ملاحظات','المتابعة','المشروع','النوع','مؤهل','زيارة','عقد','الجودة','التاريخ'];
  const esc = v => `"${String(v??'').replace(/"/g,'""')}"`;
  const csv = [hdrs.map(esc).join(','), ...data.map(r => cols.map(c => esc(r[c])).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="clients.csv"');
  res.send('\uFEFF' + csv);
});

// ═══ DIRECTOR TEAM STATS ═══
app.get('/api/director/team-stats', auth, (req, res) => {
  if (!['director', 'marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const today = new Date().toISOString().split('T')[0];
  const team = db.prepare("SELECT id,name,role,department,phone,avatar,status FROM users WHERE is_deleted=0 AND status='approved' ORDER BY role,name").all();
  const stats = team.map(u => {
    const clientCount = db.prepare('SELECT COUNT(*) as c FROM clients WHERE assigned_to=? AND is_deleted=0').get(u.id).c;
    const hotCount = db.prepare("SELECT COUNT(*) as c FROM clients WHERE assigned_to=? AND is_deleted=0 AND status='hot'").get(u.id).c;
    const todayNew = db.prepare('SELECT COUNT(*) as c FROM clients WHERE assigned_to=? AND is_deleted=0 AND date(created_at)=?').get(u.id, today).c;
    const visits = db.prepare('SELECT COUNT(*) as c FROM visits WHERE sales_id=?').get(u.id).c;
    const contracts = db.prepare('SELECT COUNT(*) as c FROM visits WHERE sales_id=? AND signed=1').get(u.id).c;
    const pendingTasks = db.prepare("SELECT COUNT(*) as c FROM tasks WHERE assigned_to=? AND status NOT IN ('done','cancelled') AND is_deleted=0").get(u.id).c;
    const adReqs = db.prepare('SELECT COUNT(*) as c FROM campaign_requests WHERE requested_by=?').get(u.id).c;
    const todayActivity = db.prepare('SELECT * FROM sales_activity WHERE user_id=? AND activity_date=?').get(u.id, today);
    const lastMsg = db.prepare("SELECT * FROM messages WHERE (from_user=? OR to_user=?) ORDER BY created_at DESC LIMIT 1").get(u.id, u.id);
    return { ...u, clients: clientCount, hot: hotCount, todayNew, visited: visits, signed: contracts, tasks: pendingTasks, adReqs, todayActivity: todayActivity || null, lastMsg: lastMsg || null };
  });
  res.json(stats);
});

// ═══ UNITS FILTER ═══
app.get('/api/units/filter', auth, (req, res) => {
  const { sort, project, type, status: st } = req.query;
  let q = 'SELECT * FROM units WHERE is_deleted=0';
  const params = [];
  if (st) { q += ' AND status=?'; params.push(st); }
  else if (!['director', 'marketing'].includes(req.user.role)) { q += " AND status!='sold'"; }
  if (project && project !== 'all') { q += ' AND project=?'; params.push(project); }
  if (type && type !== 'all') { q += ' AND type=?'; params.push(type); }
  const sm = { price_asc: 'price ASC', price_desc: 'price DESC', area_asc: 'area ASC', area_desc: 'area DESC', date_asc: 'created_at ASC', date_desc: 'created_at DESC' };
  q += ` ORDER BY ${sm[sort] || 'created_at DESC'}`;
  res.json(db.prepare(q).all(...params));
});

// ═══ CLIENT GROUPS (SEGMENTS) ═══
app.get('/api/client-groups', auth, (req, res) => {
  const groups = db.prepare('SELECT * FROM groups ORDER BY name').all();
  const withCount = groups.map(g => ({
    ...g,
    count: db.prepare('SELECT COUNT(*) as c FROM clients WHERE is_deleted=0 AND group_id=?').get(g.id)?.c || 0
  }));
  res.json(withCount);
});

app.post('/api/client-groups', auth, (req, res) => {
  if (!['director', 'marketing', 'sales'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const { name, color } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'الاسم مطلوب' });
  const id = gid('g');
  db.prepare('INSERT INTO groups (id,name,color,created_by) VALUES (?,?,?,?)').run(id, name.trim(), color || '#3B82F6', req.user.id);
  const g = db.prepare('SELECT * FROM groups WHERE id=?').get(id);
  res.json({ ...g, count: 0 });
});

app.put('/api/clients/:id/group', auth, (req, res) => {
  const { group_id } = req.body;
  db.prepare("UPDATE clients SET group_id=? WHERE id=?").run(group_id || '', req.params.id);
  res.json({ ok: true });
});

app.put('/api/groups/:id', auth, (req, res) => {
  if (!['director', 'marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const { name, color } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'الاسم مطلوب' });
  db.prepare('UPDATE groups SET name=?,color=? WHERE id=?').run(name.trim(), color || '#3B82F6', req.params.id);
  res.json(db.prepare('SELECT * FROM groups WHERE id=?').get(req.params.id));
});

app.delete('/api/groups/:id', auth, (req, res) => {
  if (!['director', 'marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare('DELETE FROM groups WHERE id=?').run(req.params.id);
  db.prepare("UPDATE clients SET group_id='' WHERE group_id=?").run(req.params.id);
  res.json({ ok: true });
});

app.post('/api/clients/bulk-group', auth, (req, res) => {
  if (!['director', 'marketing', 'sales'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const { ids, group_id } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'معرفات العملاء مطلوبة' });
  const stmt = db.prepare("UPDATE clients SET group_id=? WHERE id=?");
  const run = db.transaction(() => ids.forEach(id => stmt.run(group_id || '', id)));
  run();
  res.json({ ok: true, updated: ids.length });
});

// ═══ PROJECTS ═══
app.get('/api/projects', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM projects WHERE is_active=1 ORDER BY sort_order,name').all());
});

app.post('/api/projects', auth, (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  const { name, key, color, description } = req.body;
  if (!name?.trim() || !key?.trim()) return res.status(400).json({ error: 'الاسم والمفتاح مطلوبان' });
  const exists = db.prepare('SELECT id FROM projects WHERE key=?').get(key.trim());
  if (exists) return res.status(409).json({ error: 'المفتاح مستخدم مسبقاً' });
  const id = gid('proj');
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order),0) as m FROM projects').get().m;
  db.prepare('INSERT INTO projects (id,name,key,color,description,sort_order,created_by) VALUES (?,?,?,?,?,?,?)').run(id, name.trim(), key.trim().toLowerCase(), color || '#0A3D62', description || '', maxOrder + 1, req.user.id);
  res.json(db.prepare('SELECT * FROM projects WHERE id=?').get(id));
});

app.put('/api/projects/:id', auth, (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  const { name, color, description, is_active } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'الاسم مطلوب' });
  db.prepare('UPDATE projects SET name=?,color=?,description=?,is_active=? WHERE id=?').run(name.trim(), color || '#0A3D62', description || '', is_active !== undefined ? (is_active ? 1 : 0) : 1, req.params.id);
  res.json(db.prepare('SELECT * FROM projects WHERE id=?').get(req.params.id));
});

app.delete('/api/projects/:id', auth, (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  db.prepare('UPDATE projects SET is_active=0 WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ═══ UNIT DETAIL (single) ═══
app.get('/api/units/:id', auth, (req, res) => {
  const unit = db.prepare('SELECT * FROM units WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!unit) return res.status(404).json({ error: 'الوحدة غير موجودة' });
  const assignedUser = unit.assigned_to ? db.prepare('SELECT id,name,role,phone,avatar FROM users WHERE id=?').get(unit.assigned_to) : null;
  const files = db.prepare("SELECT * FROM files WHERE linked_to=? AND linked_type='unit' AND is_deleted=0 ORDER BY created_at DESC").all(unit.id);
  const adRequests = db.prepare("SELECT cr.*,u.name as requester_name FROM campaign_requests cr LEFT JOIN users u ON cr.requested_by=u.id WHERE cr.unit_id=? AND cr.is_deleted=0 ORDER BY cr.created_at DESC").all(unit.id);
  const hasActiveCampaign = adRequests.some(r => r.status === 'active');
  res.json({ ...unit, assignedUser, files, adRequests, hasActiveCampaign });
});

// ═══ UNIT FILES UPLOAD ═══
app.post('/api/units/:id/files', auth, uploadLimiter, upload.array('files', 20), (req, res) => {
  const unit = db.prepare('SELECT id FROM units WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!unit) return res.status(404).json({ error: 'الوحدة غير موجودة' });
  if (!req.files || !req.files.length) return res.status(400).json({ error: 'لم يتم رفع ملفات' });
  const saved = [];
  for (const f of req.files) {
    const id = gid('f');
    const ft = f.mimetype.startsWith('image/') ? 'image' : f.mimetype.startsWith('video/') ? 'video' : 'document';
    const sz = f.size > 1048576 ? `${(f.size/1048576).toFixed(1)} MB` : `${(f.size/1024).toFixed(0)} KB`;
    const url = `/uploads/${f.filename}`;
    db.prepare('INSERT INTO files (id,name,original_name,size_bytes,size_label,file_type,mime_type,url,linked_to,linked_type,folder,status,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id, f.filename, f.originalname, f.size, sz, ft, f.mimetype, url, unit.id, 'unit', 'وحدات', 'approved', req.user.id);
    saved.push(db.prepare('SELECT * FROM files WHERE id=?').get(id));
  }
  res.json(saved);
});

// ═══ USER RATING ═══
app.put('/api/users/:id/rating', auth, (req, res) => {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'غير مصرح' });
  const { rating } = req.body;
  const r = Math.max(0, Math.min(5, Number(rating) || 0));
  db.prepare("UPDATE users SET updated_at=datetime('now') WHERE id=?").run(req.params.id);
  db.prepare("UPDATE users SET rating=? WHERE id=?").run(r, req.params.id);
  res.json({ ok: true, rating: r });
});

// ═══ USER FULL PROFILE ═══
app.get('/api/users/:id/profile', auth, (req, res) => {
  if (req.user.role !== 'director' && req.user.id !== req.params.id) return res.status(403).json({ error: 'غير مصرح' });
  const user = db.prepare('SELECT id,name,email,role,department,phone,avatar,status,notes,rating,director_note,created_at FROM users WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
  const clientCount = db.prepare('SELECT COUNT(*) as c FROM clients WHERE assigned_to=? AND is_deleted=0').get(user.id).c;
  const hotCount = db.prepare("SELECT COUNT(*) as c FROM clients WHERE assigned_to=? AND is_deleted=0 AND status='hot'").get(user.id).c;
  const signedCount = db.prepare('SELECT COUNT(*) as c FROM clients WHERE assigned_to=? AND is_deleted=0 AND signed=1').get(user.id).c;
  const adCount = db.prepare('SELECT COUNT(*) as c FROM campaign_requests WHERE requested_by=? AND is_deleted=0').get(user.id).c;
  const activeAdCount = db.prepare("SELECT COUNT(*) as c FROM campaign_requests WHERE requested_by=? AND is_deleted=0 AND status='active'").get(user.id).c;
  const assignedUnits = db.prepare('SELECT id,code,project,type,status,price FROM units WHERE assigned_to=? AND is_deleted=0 ORDER BY created_at DESC').all(user.id);
  const today = new Date().toISOString().split('T')[0];
  const todayActivity = db.prepare('SELECT * FROM sales_activity WHERE user_id=? AND activity_date=?').get(user.id, today);
  const recentTasks = db.prepare("SELECT id,title,status,priority,due_date FROM tasks WHERE assigned_to=? AND is_deleted=0 ORDER BY created_at DESC LIMIT 5").all(user.id);
  res.json({ ...user, stats: { clientCount, hotCount, signedCount, adCount, activeAdCount }, assignedUnits, todayActivity, recentTasks });
});

// ═══════════════════════════════════════════════
//  DESIGN DEPARTMENT + PRODUCTION PIPELINE
// ═══════════════════════════════════════════════

db.exec(`
  CREATE TABLE IF NOT EXISTS design_tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    design_type TEXT DEFAULT 'social',
    priority TEXT DEFAULT 'medium',
    assigned_to TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    deadline TEXT DEFAULT '',
    estimated_hours REAL DEFAULT 0,
    actual_hours REAL DEFAULT 0,
    status TEXT DEFAULT 'pending',
    project_ref TEXT DEFAULT '',
    client_ref TEXT DEFAULT '',
    review_comment TEXT DEFAULT '',
    reviewed_by TEXT DEFAULT '',
    reviewed_at TEXT DEFAULT '',
    timer_started_at TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS design_files (
    id TEXT PRIMARY KEY,
    task_id TEXT,
    uploaded_by TEXT DEFAULT '',
    uploader_name TEXT DEFAULT '',
    file_name TEXT NOT NULL,
    original_name TEXT DEFAULT '',
    file_type TEXT DEFAULT '',
    version INTEGER DEFAULT 1,
    file_status TEXT DEFAULT 'draft',
    path TEXT DEFAULT '',
    size_bytes INTEGER DEFAULT 0,
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS design_comments (
    id TEXT PRIMARY KEY,
    task_id TEXT,
    user_id TEXT DEFAULT '',
    user_name TEXT DEFAULT '',
    text TEXT NOT NULL,
    parent_id TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS design_time_logs (
    id TEXT PRIMARY KEY,
    task_id TEXT,
    user_id TEXT DEFAULT '',
    started_at TEXT DEFAULT '',
    ended_at TEXT DEFAULT '',
    duration_minutes REAL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS camera_tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    shooting_date TEXT DEFAULT '',
    location TEXT DEFAULT '',
    assigned_to TEXT DEFAULT '',
    assigned_name TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    status TEXT DEFAULT 'planned',
    notes TEXT DEFAULT '',
    editing_task_id TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS editing_tasks (
    id TEXT PRIMARY KEY,
    camera_task_id TEXT DEFAULT '',
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    assigned_to TEXT DEFAULT '',
    assigned_name TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    deadline TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    estimated_hours REAL DEFAULT 0,
    actual_hours REAL DEFAULT 0,
    timer_started_at TEXT DEFAULT '',
    review_comment TEXT DEFAULT '',
    reviewed_by TEXT DEFAULT '',
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS media_files (
    id TEXT PRIMARY KEY,
    camera_task_id TEXT DEFAULT '',
    editing_task_id TEXT DEFAULT '',
    uploaded_by TEXT DEFAULT '',
    uploader_name TEXT DEFAULT '',
    file_name TEXT NOT NULL,
    original_name TEXT DEFAULT '',
    media_type TEXT DEFAULT 'video',
    path TEXT DEFAULT '',
    size_bytes INTEGER DEFAULT 0,
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS production_comments (
    id TEXT PRIMARY KEY,
    task_type TEXT DEFAULT 'camera',
    task_id TEXT,
    user_id TEXT DEFAULT '',
    user_name TEXT DEFAULT '',
    text TEXT NOT NULL,
    is_deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// ── DESIGN TASKS ──────────────────────────────
app.get('/api/design-tasks', auth, (req, res) => {
  const isAdmin = ['director','marketing'].includes(req.user.role);
  const rows = isAdmin
    ? db.prepare(`SELECT dt.*,u.name as assignee_name,u.avatar as assignee_avatar FROM design_tasks dt LEFT JOIN users u ON dt.assigned_to=u.id WHERE dt.is_deleted=0 ORDER BY dt.created_at DESC`).all()
    : db.prepare(`SELECT dt.*,u.name as assignee_name,u.avatar as assignee_avatar FROM design_tasks dt LEFT JOIN users u ON dt.assigned_to=u.id WHERE dt.is_deleted=0 AND dt.assigned_to=? ORDER BY dt.created_at DESC`).all(req.user.id);
  res.json(rows);
});

app.post('/api/design-tasks', auth, (req, res) => {
  const f = req.body;
  const id = gid('dt');
  db.prepare(`INSERT INTO design_tasks (id,title,description,design_type,priority,assigned_to,created_by,deadline,estimated_hours,project_ref,client_ref,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, f.title||'', f.description||'', f.design_type||'social', f.priority||'medium',
    f.assigned_to||'', req.user.id, f.deadline||'', Number(f.estimated_hours)||0,
    f.project_ref||'', f.client_ref||'', 'pending'
  );
  if (f.assigned_to) {
    addNotif('مهمة ديزاين جديدة', `"${f.title}" — من ${req.user.name}`, 'task', [], 'design-dept', 'high', f.assigned_to);
    addLog(req.user.id, req.user.name, 'إنشاء مهمة ديزاين', 'design_task', id, f.title);
  }
  res.json(db.prepare('SELECT * FROM design_tasks WHERE id=?').get(id));
});

app.put('/api/design-tasks/:id', auth, (req, res) => {
  const f = req.body;
  const task = db.prepare('SELECT * FROM design_tasks WHERE id=?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'المهمة غير موجودة' });

  // Only assignee or admin can update
  const isAdmin = ['director','marketing'].includes(req.user.role);
  if (!isAdmin && task.assigned_to !== req.user.id) return res.status(403).json({ error: 'غير مصرح' });

  const fields = [];
  const vals = [];
  const allowed = ['title','description','design_type','priority','assigned_to','deadline','estimated_hours','status','project_ref','client_ref','review_comment','reviewed_by','reviewed_at'];
  for (const k of allowed) {
    if (f[k] !== undefined) { fields.push(`${k}=?`); vals.push(f[k]); }
  }
  if (!fields.length) return res.json(task);
  fields.push(`updated_at=datetime('now')`);
  vals.push(req.params.id);
  db.prepare(`UPDATE design_tasks SET ${fields.join(',')} WHERE id=?`).run(...vals);

  // Notify on review actions
  if (f.status === 'approved') {
    addNotif('مهمة معتمدة ✓', `"${task.title}" تمت الموافقة عليها`, 'task', [], 'design-dept', 'normal', task.assigned_to);
  } else if (f.status === 'needs_revision') {
    addNotif('مطلوب تعديل', `"${task.title}" — ${f.review_comment||''}`, 'task', [], 'design-dept', 'high', task.assigned_to);
  }
  addLog(req.user.id, req.user.name, `تحديث مهمة ديزاين: ${f.status||task.status}`, 'design_task', req.params.id, task.title);
  res.json(db.prepare('SELECT * FROM design_tasks WHERE id=?').get(req.params.id));
});

app.delete('/api/design-tasks/:id', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare(`UPDATE design_tasks SET is_deleted=1,updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ── DESIGN TIMER ─────────────────────────────
app.post('/api/design-tasks/:id/timer/start', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM design_tasks WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'غير موجود' });
  const startTime = new Date().toISOString();
  db.prepare(`UPDATE design_tasks SET timer_started_at=?,status='in_progress',updated_at=datetime('now') WHERE id=?`).run(startTime, req.params.id);
  db.prepare(`INSERT INTO design_time_logs (id,task_id,user_id,started_at) VALUES (?,?,?,?)`).run(gid('tl'), req.params.id, req.user.id, startTime);
  res.json({ ok: true, started_at: startTime });
});

app.post('/api/design-tasks/:id/timer/stop', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM design_tasks WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'غير موجود' });
  const endTime = new Date().toISOString();
  let durationMins = 0;
  if (task.timer_started_at) {
    durationMins = (new Date(endTime) - new Date(task.timer_started_at)) / 60000;
    const newHours = (task.actual_hours || 0) + durationMins / 60;
    db.prepare(`UPDATE design_tasks SET actual_hours=?,timer_started_at='',updated_at=datetime('now') WHERE id=?`).run(newHours, req.params.id);
    const log = db.prepare(`SELECT * FROM design_time_logs WHERE task_id=? AND ended_at='' ORDER BY started_at DESC LIMIT 1`).get(req.params.id);
    if (log) db.prepare(`UPDATE design_time_logs SET ended_at=?,duration_minutes=? WHERE id=?`).run(endTime, durationMins, log.id);
  }
  res.json({ ok: true, duration_minutes: Math.round(durationMins) });
});

// ── DESIGN COMMENTS ───────────────────────────
app.get('/api/design-tasks/:id/comments', auth, (req, res) => {
  res.json(db.prepare(`SELECT * FROM design_comments WHERE task_id=? AND is_deleted=0 ORDER BY created_at ASC`).all(req.params.id));
});

app.post('/api/design-tasks/:id/comments', auth, (req, res) => {
  const { text, parent_id } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'النص مطلوب' });
  const id = gid('dc');
  db.prepare(`INSERT INTO design_comments (id,task_id,user_id,user_name,text,parent_id) VALUES (?,?,?,?,?,?)`).run(id, req.params.id, req.user.id, req.user.name, text, parent_id||'');
  res.json(db.prepare('SELECT * FROM design_comments WHERE id=?').get(id));
});

// ── DESIGN FILES ──────────────────────────────
app.get('/api/design-tasks/:id/files', auth, (req, res) => {
  res.json(db.prepare(`SELECT * FROM design_files WHERE task_id=? AND is_deleted=0 ORDER BY version DESC,created_at DESC`).all(req.params.id));
});

app.post('/api/design-tasks/:id/files', auth, uploadLimiter, upload.array('files', 10), (req, res) => {
  const task = db.prepare('SELECT * FROM design_tasks WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'غير موجود' });
  const fileStatus = req.body.file_status || 'draft';
  const results = [];
  for (const f of req.files) {
    const lastVer = db.prepare(`SELECT MAX(version) as v FROM design_files WHERE task_id=? AND original_name=? AND is_deleted=0`).get(req.params.id, f.originalname);
    const version = (lastVer?.v || 0) + 1;
    const id = gid('df');
    db.prepare(`INSERT INTO design_files (id,task_id,uploaded_by,uploader_name,file_name,original_name,file_type,version,file_status,path,size_bytes) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
      id, req.params.id, req.user.id, req.user.name, f.filename, f.originalname,
      f.mimetype, version, fileStatus, `/uploads/${f.filename}`, f.size
    );
    results.push(db.prepare('SELECT * FROM design_files WHERE id=?').get(id));
  }
  addNotif('ملف جديد', `رُفع ملف على مهمة "${task.title}"`, 'file', [], 'design-dept', 'normal', task.assigned_to);
  res.json(results);
});

// ── DESIGN STATS ──────────────────────────────
app.get('/api/design-stats', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  const total = db.prepare(`SELECT COUNT(*) as c FROM design_tasks WHERE is_deleted=0`).get().c;
  const byStatus = db.prepare(`SELECT status, COUNT(*) as c FROM design_tasks WHERE is_deleted=0 GROUP BY status`).all();
  const byDesigner = db.prepare(`SELECT u.name, u.id, COUNT(*) as total,
    SUM(CASE WHEN dt.status='approved' OR dt.status='delivered' THEN 1 ELSE 0 END) as done,
    AVG(dt.actual_hours) as avg_hours
    FROM design_tasks dt JOIN users u ON dt.assigned_to=u.id
    WHERE dt.is_deleted=0 GROUP BY dt.assigned_to`).all();
  const overdue = db.prepare(`SELECT COUNT(*) as c FROM design_tasks WHERE is_deleted=0 AND deadline<date('now') AND status NOT IN ('approved','delivered')`).get().c;
  res.json({ total, byStatus, byDesigner, overdue });
});

// ── CAMERA TASKS ──────────────────────────────
app.get('/api/camera-tasks', auth, (req, res) => {
  const canAll = ['director','marketing'].includes(req.user.role);
  const rows = canAll
    ? db.prepare(`SELECT ct.*,u.name as assignee_name FROM camera_tasks ct LEFT JOIN users u ON ct.assigned_to=u.id WHERE ct.is_deleted=0 ORDER BY ct.shooting_date DESC,ct.created_at DESC`).all()
    : db.prepare(`SELECT ct.*,u.name as assignee_name FROM camera_tasks ct LEFT JOIN users u ON ct.assigned_to=u.id WHERE ct.is_deleted=0 AND ct.assigned_to=? ORDER BY ct.shooting_date DESC,ct.created_at DESC`).all(req.user.id);
  res.json(rows);
});

app.post('/api/camera-tasks', auth, (req, res) => {
  const f = req.body;
  const id = gid('ct');
  db.prepare(`INSERT INTO camera_tasks (id,title,description,shooting_date,location,assigned_to,created_by,notes) VALUES (?,?,?,?,?,?,?,?)`).run(
    id, f.title||'', f.description||'', f.shooting_date||'', f.location||'',
    f.assigned_to||'', req.user.id, f.notes||''
  );
  if (f.assigned_to) addNotif('مهمة تصوير جديدة', `"${f.title}"`, 'task', [], 'production', 'high', f.assigned_to);
  addLog(req.user.id, req.user.name, 'إنشاء مهمة تصوير', 'camera_task', id, f.title);
  res.json(db.prepare('SELECT * FROM camera_tasks WHERE id=?').get(id));
});

app.put('/api/camera-tasks/:id', auth, (req, res) => {
  const f = req.body;
  const task = db.prepare('SELECT * FROM camera_tasks WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'غير موجود' });

  const fields = [], vals = [];
  for (const k of ['title','description','shooting_date','location','assigned_to','notes','status']) {
    if (f[k] !== undefined) { fields.push(`${k}=?`); vals.push(f[k]); }
  }
  fields.push(`updated_at=datetime('now')`);
  vals.push(req.params.id);
  db.prepare(`UPDATE camera_tasks SET ${fields.join(',')} WHERE id=?`).run(...vals);

  // Auto-create editing task when ready_for_editing
  if (f.status === 'ready_for_editing' && !task.editing_task_id) {
    const etId = gid('et');
    db.prepare(`INSERT INTO editing_tasks (id,camera_task_id,title,description,created_by,status) VALUES (?,?,?,?,?,?)`).run(
      etId, req.params.id, `مونتاج: ${task.title}`, `مرتبط بمهمة التصوير: ${task.title}`, req.user.id, 'pending'
    );
    db.prepare(`UPDATE camera_tasks SET editing_task_id=? WHERE id=?`).run(etId, req.params.id);
    addNotif('محتوى جاهز للمونتاج', `"${task.title}" — جاهز للتحرير`, 'task', ['editor','director'], 'production', 'high');
    addLog(req.user.id, req.user.name, 'إنشاء مهمة مونتاج تلقائي', 'editing_task', etId, task.title);
  }
  res.json(db.prepare('SELECT * FROM camera_tasks WHERE id=?').get(req.params.id));
});

app.delete('/api/camera-tasks/:id', auth, (req, res) => {
  if (!['director'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  db.prepare(`UPDATE camera_tasks SET is_deleted=1,updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ── CAMERA MEDIA FILES ────────────────────────
app.post('/api/camera-tasks/:id/media', auth, uploadLimiter, upload.array('files', 20), (req, res) => {
  const task = db.prepare('SELECT * FROM camera_tasks WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'غير موجود' });
  const results = [];
  for (const f of req.files) {
    const mt = f.mimetype.startsWith('video') ? 'video' : f.mimetype.startsWith('image') ? 'image' : f.mimetype.startsWith('audio') ? 'audio' : 'raw';
    const id = gid('mf');
    db.prepare(`INSERT INTO media_files (id,camera_task_id,uploaded_by,uploader_name,file_name,original_name,media_type,path,size_bytes) VALUES (?,?,?,?,?,?,?,?,?)`).run(
      id, req.params.id, req.user.id, req.user.name, f.filename, f.originalname, mt, `/uploads/${f.filename}`, f.size
    );
    results.push(db.prepare('SELECT * FROM media_files WHERE id=?').get(id));
  }
  // Auto update camera task status to 'uploaded' if it was 'shot'
  if (task.status === 'shot') db.prepare(`UPDATE camera_tasks SET status='uploaded',updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  res.json(results);
});

app.get('/api/camera-tasks/:id/media', auth, (req, res) => {
  res.json(db.prepare(`SELECT * FROM media_files WHERE camera_task_id=? AND is_deleted=0 ORDER BY created_at DESC`).all(req.params.id));
});

// ── EDITING TASKS ─────────────────────────────
app.get('/api/editing-tasks', auth, (req, res) => {
  const canAll = ['director','marketing'].includes(req.user.role);
  const rows = canAll
    ? db.prepare(`SELECT et.*,u.name as assignee_name,ct.title as camera_title FROM editing_tasks et LEFT JOIN users u ON et.assigned_to=u.id LEFT JOIN camera_tasks ct ON et.camera_task_id=ct.id WHERE et.is_deleted=0 ORDER BY et.created_at DESC`).all()
    : db.prepare(`SELECT et.*,u.name as assignee_name,ct.title as camera_title FROM editing_tasks et LEFT JOIN users u ON et.assigned_to=u.id LEFT JOIN camera_tasks ct ON et.camera_task_id=ct.id WHERE et.is_deleted=0 AND et.assigned_to=? ORDER BY et.created_at DESC`).all(req.user.id);
  res.json(rows);
});

app.put('/api/editing-tasks/:id', auth, (req, res) => {
  const f = req.body;
  const task = db.prepare('SELECT * FROM editing_tasks WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'غير موجود' });
  const fields = [], vals = [];
  for (const k of ['title','description','assigned_to','deadline','status','estimated_hours','review_comment','reviewed_by']) {
    if (f[k] !== undefined) { fields.push(`${k}=?`); vals.push(f[k]); }
  }
  fields.push(`updated_at=datetime('now')`);
  vals.push(req.params.id);
  db.prepare(`UPDATE editing_tasks SET ${fields.join(',')} WHERE id=?`).run(...vals);

  if (f.status === 'in_progress' && !task.assigned_to && !f.assigned_to) {
    // auto-assign timer
  }
  if (f.assigned_to && f.assigned_to !== task.assigned_to) {
    addNotif('مهمة مونتاج جديدة', `"${task.title}"`, 'task', [], 'production', 'high', f.assigned_to);
  }
  addLog(req.user.id, req.user.name, `تحديث مهمة مونتاج: ${f.status||task.status}`, 'editing_task', req.params.id, task.title);
  res.json(db.prepare('SELECT * FROM editing_tasks WHERE id=?').get(req.params.id));
});

// ── EDITING TIMER ─────────────────────────────
app.post('/api/editing-tasks/:id/timer/start', auth, (req, res) => {
  const startTime = new Date().toISOString();
  db.prepare(`UPDATE editing_tasks SET timer_started_at=?,status='in_progress',updated_at=datetime('now') WHERE id=?`).run(startTime, req.params.id);
  db.prepare(`INSERT INTO design_time_logs (id,task_id,user_id,started_at) VALUES (?,?,?,?)`).run(gid('etl'), req.params.id, req.user.id, startTime);
  res.json({ ok: true, started_at: startTime });
});

app.post('/api/editing-tasks/:id/timer/stop', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM editing_tasks WHERE id=? AND is_deleted=0').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'غير موجود' });
  const endTime = new Date().toISOString();
  if (task.timer_started_at) {
    const durationMins = (new Date(endTime) - new Date(task.timer_started_at)) / 60000;
    const newHours = (task.actual_hours || 0) + durationMins / 60;
    db.prepare(`UPDATE editing_tasks SET actual_hours=?,timer_started_at='',updated_at=datetime('now') WHERE id=?`).run(newHours, req.params.id);
    const log = db.prepare(`SELECT * FROM design_time_logs WHERE task_id=? AND ended_at='' ORDER BY started_at DESC LIMIT 1`).get(req.params.id);
    if (log) db.prepare(`UPDATE design_time_logs SET ended_at=?,duration_minutes=? WHERE id=?`).run(endTime, durationMins, log.id);
  }
  res.json({ ok: true });
});

// ── EDITING MEDIA ─────────────────────────────
app.get('/api/editing-tasks/:id/media', auth, (req, res) => {
  const task = db.prepare('SELECT camera_task_id FROM editing_tasks WHERE id=?').get(req.params.id);
  const cameraMedia = task?.camera_task_id
    ? db.prepare(`SELECT *,'camera' as source FROM media_files WHERE camera_task_id=? AND is_deleted=0`).all(task.camera_task_id)
    : [];
  const editingMedia = db.prepare(`SELECT *,'editing' as source FROM media_files WHERE editing_task_id=? AND is_deleted=0`).all(req.params.id);
  res.json([...cameraMedia, ...editingMedia]);
});

app.post('/api/editing-tasks/:id/media', auth, uploadLimiter, upload.array('files', 20), (req, res) => {
  const results = [];
  for (const f of req.files) {
    const mt = f.mimetype.startsWith('video') ? 'video' : f.mimetype.startsWith('image') ? 'image' : 'raw';
    const id = gid('emf');
    db.prepare(`INSERT INTO media_files (id,editing_task_id,uploaded_by,uploader_name,file_name,original_name,media_type,path,size_bytes) VALUES (?,?,?,?,?,?,?,?,?)`).run(
      id, req.params.id, req.user.id, req.user.name, f.filename, f.originalname, mt, `/uploads/${f.filename}`, f.size
    );
    results.push(db.prepare('SELECT * FROM media_files WHERE id=?').get(id));
  }
  res.json(results);
});

// ── PRODUCTION COMMENTS ───────────────────────
app.get('/api/production-comments/:taskType/:taskId', auth, (req, res) => {
  res.json(db.prepare(`SELECT * FROM production_comments WHERE task_type=? AND task_id=? AND is_deleted=0 ORDER BY created_at ASC`).all(req.params.taskType, req.params.taskId));
});

app.post('/api/production-comments/:taskType/:taskId', auth, (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'النص مطلوب' });
  const id = gid('pc');
  db.prepare(`INSERT INTO production_comments (id,task_type,task_id,user_id,user_name,text) VALUES (?,?,?,?,?,?)`).run(id, req.params.taskType, req.params.taskId, req.user.id, req.user.name, text);
  res.json(db.prepare('SELECT * FROM production_comments WHERE id=?').get(id));
});

// ── PIPELINE STATS ────────────────────────────
app.get('/api/pipeline-stats', auth, (req, res) => {
  const cameraByStatus = db.prepare(`SELECT status, COUNT(*) as c FROM camera_tasks WHERE is_deleted=0 GROUP BY status`).all();
  const editingByStatus = db.prepare(`SELECT status, COUNT(*) as c FROM editing_tasks WHERE is_deleted=0 GROUP BY status`).all();
  const totalCamera = db.prepare(`SELECT COUNT(*) as c FROM camera_tasks WHERE is_deleted=0`).get().c;
  const totalEditing = db.prepare(`SELECT COUNT(*) as c FROM editing_tasks WHERE is_deleted=0`).get().c;
  const readyForEdit = db.prepare(`SELECT COUNT(*) as c FROM camera_tasks WHERE is_deleted=0 AND status='ready_for_editing'`).get().c;
  res.json({ cameraByStatus, editingByStatus, totalCamera, totalEditing, readyForEdit });
});

// ── ADD design_type + folder columns to design_files ─
try { db.exec(`ALTER TABLE design_files ADD COLUMN design_type TEXT DEFAULT 'social'`); } catch(e) {}
try { db.exec(`ALTER TABLE design_files ADD COLUMN folder TEXT DEFAULT ''`); } catch(e) {}
try { db.exec(`ALTER TABLE media_files ADD COLUMN dept TEXT DEFAULT ''`); } catch(e) {}
try { db.exec(`ALTER TABLE media_files ADD COLUMN folder TEXT DEFAULT ''`); } catch(e) {}

// ── DIRECT UPLOAD: design dept (no task required) ─────
app.post('/api/design-files/upload', auth, uploadLimiter, upload.array('files', 30), (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
    const { design_type, file_status, folder } = req.body;
    const results = [];
    for (const f of req.files) {
      const id = gid('df');
      db.prepare(`INSERT INTO design_files (id,task_id,uploaded_by,uploader_name,file_name,original_name,file_type,version,file_status,path,size_bytes,design_type,folder)
        VALUES (?,?,?,?,?,?,?,1,?,?,?,?,?)`).run(
        id, '', req.user.id, req.user.name,
        f.filename, f.originalname, f.mimetype,
        file_status || 'draft',
        `/uploads/${f.filename}`, f.size,
        design_type || 'social',
        folder || ''
      );
      addLog(req.user.id, req.user.name, 'رفع ملف ديزاين', 'design_file', id, f.originalname);
      results.push(db.prepare('SELECT * FROM design_files WHERE id=?').get(id));
    }
    res.json(results);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ── DIRECT UPLOAD: production dept (no task required) ─
app.post('/api/media-files/upload', auth, uploadLimiter, upload.array('files', 30), (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
    const { dept, media_type, folder } = req.body;
    const results = [];
    for (const f of req.files) {
      const mt = media_type || (
        f.mimetype.startsWith('video') ? 'video' :
        f.mimetype.startsWith('image') ? 'image' :
        f.mimetype.startsWith('audio') ? 'audio' : 'raw'
      );
      const id = gid('mf');
      db.prepare(`INSERT INTO media_files (id,uploaded_by,uploader_name,file_name,original_name,media_type,path,size_bytes,dept,folder)
        VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
        id, req.user.id, req.user.name,
        f.filename, f.originalname, mt,
        `/uploads/${f.filename}`, f.size,
        dept || 'camera', folder || ''
      );
      addLog(req.user.id, req.user.name, 'رفع ميديا', 'media_file', id, f.originalname);
      results.push(db.prepare('SELECT * FROM media_files WHERE id=?').get(id));
    }
    res.json(results);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ── ALL DESIGN FILES (for file manager) ──────
app.get('/api/design-files/all', auth, (req, res) => {
  const isAdmin = ['director','marketing'].includes(req.user.role);
  const rows = isAdmin
    ? db.prepare(`
        SELECT df.*, dt.title as task_title,
               COALESCE(NULLIF(dt.design_type,''), df.design_type) as design_type,
               u.name as uploader_name
        FROM design_files df
        LEFT JOIN design_tasks dt ON df.task_id=dt.id AND df.task_id!=''
        LEFT JOIN users u ON df.uploaded_by=u.id
        WHERE df.is_deleted=0
        ORDER BY COALESCE(NULLIF(dt.design_type,''), df.design_type), df.file_status DESC, df.version DESC, df.created_at DESC
      `).all()
    : db.prepare(`
        SELECT df.*, dt.title as task_title,
               COALESCE(NULLIF(dt.design_type,''), df.design_type) as design_type,
               u.name as uploader_name
        FROM design_files df
        LEFT JOIN design_tasks dt ON df.task_id=dt.id AND df.task_id!=''
        LEFT JOIN users u ON df.uploaded_by=u.id
        WHERE df.is_deleted=0 AND (df.uploaded_by=? OR dt.assigned_to=?)
        ORDER BY COALESCE(NULLIF(dt.design_type,''), df.design_type), df.file_status DESC, df.version DESC, df.created_at DESC
      `).all(req.user.id, req.user.id);
  res.json(rows);
});

app.delete('/api/design-files/:id', auth, (req, res) => {
  db.prepare(`UPDATE design_files SET is_deleted=1 WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ── ALL MEDIA FILES (camera + editing) ───────
app.get('/api/media-files/all', auth, (req, res) => {
  const isAdmin = ['director','marketing'].includes(req.user.role);
  const rows = isAdmin
    ? db.prepare(`
        SELECT mf.*,
          ct.title as camera_task_title,
          et.title as editing_task_title,
          u.name as uploader_name
        FROM media_files mf
        LEFT JOIN camera_tasks ct ON mf.camera_task_id=ct.id AND ct.is_deleted=0
        LEFT JOIN editing_tasks et ON mf.editing_task_id=et.id AND et.is_deleted=0
        LEFT JOIN users u ON mf.uploaded_by=u.id
        WHERE mf.is_deleted=0
        ORDER BY mf.created_at DESC
      `).all()
    : db.prepare(`
        SELECT mf.*,
          ct.title as camera_task_title,
          et.title as editing_task_title,
          u.name as uploader_name
        FROM media_files mf
        LEFT JOIN camera_tasks ct ON mf.camera_task_id=ct.id AND ct.is_deleted=0
        LEFT JOIN editing_tasks et ON mf.editing_task_id=et.id AND et.is_deleted=0
        LEFT JOIN users u ON mf.uploaded_by=u.id
        WHERE mf.is_deleted=0 AND mf.uploaded_by=?
        ORDER BY mf.created_at DESC
      `).all(req.user.id);
  res.json(rows);
});

app.delete('/api/media-files/:id', auth, (req, res) => {
  db.prepare(`UPDATE media_files SET is_deleted=1 WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// ═══ DAILY CENTER ═══
app.get('/api/daily-center', auth, (req, res) => {
  const role = req.user.role;
  const uid  = req.user.id;
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  // ── shared helpers ──────────────────────────────
  const countQ  = (sql, ...p) => (db.prepare(sql).get(...p) || { n: 0 }).n;
  const listQ   = (sql, ...p) => db.prepare(sql).all(...p);

  let data = { role, date: today, summaryCards: [], sections: [], quickActions: [], alerts: [], recommendedActions: [] };

  // Generate fresh smart alerts for this user then load top critical/high
  try { generateSmartAlerts({ id: uid, role, name: req.user.name }); } catch(e) {}
  const dbAlerts = db.prepare(`
    SELECT * FROM smart_alerts
    WHERE dismissed_at='' AND is_read=0
    AND (target_user=? OR target_role=? OR (target_user='' AND target_role=''))
    AND priority IN ('critical','high')
    ORDER BY CASE priority WHEN 'critical' THEN 1 ELSE 2 END, updated_at DESC LIMIT 8
  `).all(uid, role);
  data.alerts = dbAlerts.map(a=>({
    id: a.id, type: a.priority==='critical'?'danger':'warn',
    msg: a.title, detail: a.message,
    action: a.action_url, priority: a.priority, category: a.category,
  }));

  // ════════════════════════════════════════════════
  if (role === 'director') {

    const totalClients   = countQ('SELECT COUNT(*) n FROM clients WHERE is_deleted=0');
    const newToday       = countQ('SELECT COUNT(*) n FROM clients WHERE is_deleted=0 AND date(created_at)=?', today);
    const hotClients     = countQ("SELECT COUNT(*) n FROM clients WHERE is_deleted=0 AND status='hot'");
    const hotNoContact   = countQ("SELECT COUNT(*) n FROM clients WHERE is_deleted=0 AND status='hot' AND (last_contact<? OR last_contact='' OR last_contact IS NULL)", yesterday);
    const overdueFollowup= countQ("SELECT COUNT(*) n FROM clients WHERE is_deleted=0 AND next_follow_up<? AND next_follow_up<>''", today);
    const todayFollowup  = countQ('SELECT COUNT(*) n FROM clients WHERE is_deleted=0 AND next_follow_up=?', today);
    const visitsToday    = countQ("SELECT COUNT(*) n FROM visits WHERE date(created_at)=?", today);
    const overdueTasks   = countQ("SELECT COUNT(*) n FROM tasks WHERE is_deleted=0 AND status NOT IN ('done','cancelled') AND due_date<? AND due_date<>''", today);
    const pendingUsers   = countQ("SELECT COUNT(*) n FROM users WHERE status='pending' AND is_deleted=0");
    const pendingFiles   = countQ("SELECT COUNT(*) n FROM files WHERE is_deleted=0 AND status='pending'");
    const activeCampaigns= countQ("SELECT COUNT(*) n FROM campaigns WHERE is_deleted=0 AND status='active'");
    const highScoreMatches = countQ(`SELECT COUNT(*) n FROM client_unit_matches m
      JOIN clients c ON m.client_id=c.id AND c.is_deleted=0
      JOIN units u ON m.unit_id=u.id AND u.is_deleted=0 AND u.status='available'
      WHERE m.score>=80`);

    data.summaryCards = [
      { id:'total',   label:'إجمالي العملاء',      value:totalClients,   color:'var(--p)',   icon:'clients' },
      { id:'new',     label:'عملاء جدد اليوم',      value:newToday,       color:'#22c55e',   icon:'plus' },
      { id:'hot',     label:'عملاء ساخنون',         value:hotClients,     color:'#f97316',   icon:'fire' },
      { id:'followup',label:'متابعات اليوم',        value:todayFollowup,  color:'#3b82f6',   icon:'calendar' },
      { id:'overdue', label:'متابعات متأخرة',       value:overdueFollowup,color:'#ef4444',   icon:'alert' },
      { id:'visits',  label:'زيارات اليوم',         value:visitsToday,    color:'#8b5cf6',   icon:'eye' },
      { id:'tasks',   label:'مهام متأخرة',          value:overdueTasks,   color:'#f59e0b',   icon:'check' },
      { id:'approve',  label:'بانتظار الموافقة',     value:pendingUsers+pendingFiles, color:'#64748b', icon:'bell' },
      { id:'matches',  label:'تطابقات عالية',         value:highScoreMatches,          color:'#06b6d4', icon:'star' },
    ];

    // Pipeline summary by stage
    const pipelineSummary = listQ(`
      SELECT pipeline_stage, COUNT(*) cnt FROM clients WHERE is_deleted=0 GROUP BY pipeline_stage ORDER BY cnt DESC
    `);

    // Hot clients needing urgent contact
    const hotUrgent = listQ(`
      SELECT c.*, u.name as assigned_name FROM clients c
      LEFT JOIN users u ON c.assigned_to=u.id
      WHERE c.is_deleted=0 AND c.status='hot'
      AND (c.last_contact<? OR c.last_contact='' OR c.last_contact IS NULL)
      ORDER BY c.quality DESC LIMIT 10
    `, yesterday);

    // Overdue follow-ups
    const overdueList = listQ(`
      SELECT c.*, u.name as assigned_name FROM clients c
      LEFT JOIN users u ON c.assigned_to=u.id
      WHERE c.is_deleted=0 AND c.next_follow_up<? AND c.next_follow_up<>''
      ORDER BY c.next_follow_up ASC LIMIT 15
    `, today);

    // Today follow-ups
    const todayList = listQ(`
      SELECT c.*, u.name as assigned_name FROM clients c
      LEFT JOIN users u ON c.assigned_to=u.id
      WHERE c.is_deleted=0 AND c.next_follow_up=?
      ORDER BY c.quality DESC LIMIT 15
    `, today);

    // Team performance — contacts today per user
    const teamPerf = listQ(`
      SELECT u.id, u.name, u.role,
        COUNT(DISTINCT CASE WHEN cc.contact_date=? THEN cc.client_id END) as contacts_today,
        COUNT(DISTINCT c.id) as total_clients,
        COUNT(DISTINCT CASE WHEN c.status='hot' THEN c.id END) as hot_clients
      FROM users u
      LEFT JOIN clients c ON c.assigned_to=u.id AND c.is_deleted=0
      LEFT JOIN client_contacts cc ON cc.user_id=u.id
      WHERE u.is_deleted=0 AND u.status='approved' AND u.role='sales'
      GROUP BY u.id ORDER BY contacts_today DESC
    `, today);

    // Pending approvals
    const pendingUsersList = listQ("SELECT id,name,email,role,created_at FROM users WHERE status='pending' AND is_deleted=0 ORDER BY created_at DESC LIMIT 5");
    const pendingFilesList = listQ("SELECT f.*,u.name as uploader_name FROM files f LEFT JOIN users u ON f.uploaded_by=u.id WHERE f.is_deleted=0 AND f.status='pending' ORDER BY f.created_at DESC LIMIT 5");

    // Visits today
    const visitsList = listQ(`
      SELECT v.*, c.name as client_name, u.name as sales_name FROM visits v
      LEFT JOIN clients c ON v.client_id=c.id
      LEFT JOIN users u ON v.sales_id=u.id
      WHERE date(v.created_at)=?
      ORDER BY v.created_at DESC LIMIT 10
    `, today);


    data.recommendedActions = [
      hotNoContact>0   && { label:`تواصل مع ${hotNoContact} عميل ساخن`, action:'clients', filter:'hot', priority:'high' },
      overdueFollowup>0 && { label:`راجع ${overdueFollowup} متابعة متأخرة`, action:'clients', priority:'high' },
      pendingUsers>0   && { label:`وافق على ${pendingUsers} طلب حساب`, action:'approvals', priority:'medium' },
      pendingFiles>0   && { label:`راجع ${pendingFiles} ملف بانتظار الموافقة`, action:'files', priority:'medium' },
      newToday>0       && { label:`تحقق من ${newToday} عميل جديد اليوم`, action:'clients', priority:'low' },
    ].filter(Boolean);

    data.sections = [
      { id:'summary',   title:'مؤشرات اليوم',      type:'cards',  data: data.summaryCards },
      { id:'pipeline',  title:'ملخص Pipeline',      type:'pipeline', data: pipelineSummary },
      { id:'hoturgent', title:'مخاطر — ساخن بلا تواصل', type:'client_list', data: hotUrgent },
      { id:'overdue',   title:'متابعات متأخرة',     type:'client_list', data: overdueList },
      { id:'today',     title:'متابعات اليوم',      type:'client_list', data: todayList },
      { id:'visits',    title:'زيارات اليوم',       type:'visit_list', data: visitsList },
      { id:'team',      title:'أداء الفريق',        type:'team_table', data: teamPerf },
      { id:'approvals', title:'الموافقات',           type:'approval_list', data: { users: pendingUsersList, files: pendingFilesList } },
    ];

    data.quickActions = [
      { id:'add_client',  label:'عميل جديد',     icon:'plus',     action:'modal:add_client' },
      { id:'approvals',   label:'الموافقات',      icon:'check',    action:'page:approvals' },
      { id:'reports',     label:'التقارير',       icon:'chart',    action:'page:reports' },
    ];

  // ════════════════════════════════════════════════
  } else if (role === 'sales') {

    const myFollowupToday  = listQ(`SELECT c.* FROM clients c WHERE c.is_deleted=0 AND c.assigned_to=? AND c.next_follow_up=? ORDER BY c.quality DESC`, uid, today);
    const myOverdueFollowup= listQ(`SELECT c.* FROM clients c WHERE c.is_deleted=0 AND c.assigned_to=? AND c.next_follow_up<? AND c.next_follow_up<>'' ORDER BY c.next_follow_up ASC LIMIT 20`, uid, today);
    const myHot            = listQ(`SELECT c.* FROM clients c WHERE c.is_deleted=0 AND c.assigned_to=? AND c.status='hot' ORDER BY c.last_contact ASC LIMIT 15`, uid);
    const myNoContact      = listQ(`SELECT c.* FROM clients c WHERE c.is_deleted=0 AND c.assigned_to=? AND (c.last_contact<? OR c.last_contact='' OR c.last_contact IS NULL) ORDER BY c.quality DESC LIMIT 10`, uid, yesterday);
    const myVisits         = listQ(`SELECT v.*,c.name as client_name FROM visits v LEFT JOIN clients c ON v.client_id=c.id WHERE v.sales_id=? AND date(v.created_at)=?`, uid, today);
    const myTasksToday     = listQ(`SELECT * FROM tasks WHERE is_deleted=0 AND assigned_to=? AND (due_date=? OR (is_daily=1 AND status<>'done')) ORDER BY priority DESC LIMIT 10`, uid, today);
    const myOverdueTasks   = listQ(`SELECT * FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status NOT IN ('done','cancelled') AND due_date<? AND due_date<>'' ORDER BY due_date ASC LIMIT 10`, uid, today);
    const myPipeline       = listQ(`SELECT pipeline_stage, COUNT(*) cnt FROM clients WHERE is_deleted=0 AND assigned_to=? GROUP BY pipeline_stage`, uid);
    const recentAssigned   = listQ(`SELECT * FROM clients WHERE is_deleted=0 AND assigned_to=? ORDER BY created_at DESC LIMIT 5`, uid);

    const totalMine    = countQ('SELECT COUNT(*) n FROM clients WHERE is_deleted=0 AND assigned_to=?', uid);
    const contactToday = countQ('SELECT COUNT(*) n FROM client_contacts WHERE user_id=? AND contact_date=?', uid, today);

    data.summaryCards = [
      { id:'mine',      label:'عملائي',              value:totalMine,                color:'var(--p)',  icon:'clients' },
      { id:'followup',  label:'متابعات اليوم',        value:myFollowupToday.length,   color:'#3b82f6',  icon:'calendar' },
      { id:'overdue',   label:'متابعات متأخرة',       value:myOverdueFollowup.length, color:'#ef4444',  icon:'alert' },
      { id:'hot',       label:'ساخنون',               value:myHot.length,             color:'#f97316',  icon:'fire' },
      { id:'contacts',  label:'تواصلت اليوم',         value:contactToday,             color:'#22c55e',  icon:'phone' },
      { id:'visits',    label:'زياراتي اليوم',        value:myVisits.length,          color:'#8b5cf6',  icon:'eye' },
    ];


    data.recommendedActions = [
      myFollowupToday.length>0  && { label:`اتصل بـ ${myFollowupToday.length} عميل متابعتهم اليوم`, priority:'high' },
      myOverdueFollowup.length>0 && { label:`عالج ${myOverdueFollowup.length} متابعة متأخرة`, priority:'high' },
      myNoContact.length>0      && { label:`تواصل مع ${myNoContact.length} عميل لم تكلمه منذ فترة`, priority:'medium' },
      myHot.length>0            && { label:`ركّز على ${myHot.length} عميل ساخن`, priority:'medium' },
    ].filter(Boolean);

    data.sections = [
      { id:'today',    title:'عملي اليوم',          type:'client_list', data: myFollowupToday },
      { id:'hot',      title:'عملاء ساخنون',        type:'client_list', data: myHot },
      { id:'nocontact',title:'يحتاجون تواصل',       type:'client_list', data: myNoContact },
      { id:'overdue',  title:'متابعات متأخرة',      type:'client_list', data: myOverdueFollowup },
      { id:'visits',   title:'زياراتي اليوم',       type:'visit_list',  data: myVisits },
      { id:'tasks',    title:'مهامي اليوم',          type:'task_list',   data: myTasksToday },
      { id:'overduetasks',title:'مهام متأخرة',      type:'task_list',   data: myOverdueTasks },
      { id:'pipeline', title:'Pipeline الخاص بي',   type:'pipeline',    data: myPipeline },
      { id:'recent',   title:'آخر العملاء المسندين',type:'client_list', data: recentAssigned },
    ];

    // Matched units for this sales user's clients
    const myMatchedUnits = db.prepare(`
      SELECT m.score, m.reasons_json, c.name as client_name, c.id as client_id,
             u.code as unit_code, u.id as unit_id, u.price, u.area, u.rooms, u.project as project_name
      FROM client_unit_matches m
      JOIN clients c ON m.client_id=c.id AND c.is_deleted=0 AND c.assigned_to=?
      JOIN units u ON m.unit_id=u.id AND u.is_deleted=0 AND u.status='available'
      WHERE m.score>=70
      ORDER BY m.score DESC LIMIT 15
    `).all(uid);
    if (myMatchedUnits.length > 0) {
      data.sections.push({ id:'matched_units', title:'وحدات مقترحة لعملائي', type:'matched_units', data: myMatchedUnits });
    }

    data.quickActions = [
      { id:'add_client',    label:'عميل جديد',       icon:'plus',    action:'modal:add_client' },
      { id:'log_contact',   label:'تسجيل تواصل',     icon:'phone',   action:'modal:log_contact' },
      { id:'add_visit',     label:'تسجيل زيارة',     icon:'eye',     action:'modal:add_visit' },
      { id:'set_followup',  label:'تحديد متابعة',    icon:'calendar',action:'modal:set_followup' },
    ];

  // ════════════════════════════════════════════════
  } else if (role === 'marketing') {

    const pendingReqs  = listQ(`SELECT ar.*,u.name as req_name,un.code as unit_code FROM campaign_requests ar LEFT JOIN users u ON ar.requested_by=u.id LEFT JOIN units un ON ar.unit_id=un.id WHERE ar.is_deleted=0 AND ar.status='pending' ORDER BY ar.created_at DESC LIMIT 20`);
    const activeCamps  = listQ(`SELECT * FROM campaigns WHERE is_deleted=0 AND status='active' ORDER BY created_at DESC LIMIT 10`);
    const contentTasks = listQ(`SELECT t.*,u.name as assigned_name FROM tasks t LEFT JOIN users u ON t.assigned_to=u.id WHERE t.is_deleted=0 AND t.status NOT IN ('done','cancelled') AND (t.task_type='content' OR t.department='marketing') ORDER BY t.due_date ASC LIMIT 10`);
    const unitsNoMedia = listQ(`SELECT u.* FROM units u WHERE u.is_deleted=0 AND u.status='available' AND u.featured=0 ORDER BY u.created_at DESC LIMIT 10`);
    const overdueCampTasks = listQ(`SELECT * FROM tasks WHERE is_deleted=0 AND status NOT IN ('done','cancelled') AND department='marketing' AND due_date<? AND due_date<>'' ORDER BY due_date ASC`, today);

    data.summaryCards = [
      { id:'requests', label:'طلبات إعلان معلقة', value:pendingReqs.length,    color:'#f97316', icon:'bell' },
      { id:'active',   label:'حملات نشطة',          value:activeCamps.length,    color:'#22c55e', icon:'chart' },
      { id:'content',  label:'مهام محتوى',           value:contentTasks.length,   color:'#3b82f6', icon:'edit' },
      { id:'overdue',  label:'مهام متأخرة',          value:overdueCampTasks.length,color:'#ef4444',icon:'alert' },
    ];


    data.recommendedActions = [
      pendingReqs.length>0     && { label:`راجع ${pendingReqs.length} طلب إعلان`, priority:'high' },
      overdueCampTasks.length>0 && { label:`أنجز ${overdueCampTasks.length} مهمة متأخرة`, priority:'high' },
    ].filter(Boolean);

    data.sections = [
      { id:'requests', title:'طلبات الإعلان المعلقة', type:'ad_request_list', data: pendingReqs },
      { id:'campaigns',title:'الحملات النشطة',         type:'campaign_list',   data: activeCamps },
      { id:'content',  title:'مهام المحتوى',            type:'task_list',       data: contentTasks },
      { id:'overdue',  title:'مهام متأخرة',             type:'task_list',       data: overdueCampTasks },
      { id:'nomedia',  title:'وحدات بلا ميديا',         type:'unit_list',       data: unitsNoMedia },
    ];

    data.quickActions = [
      { id:'add_campaign',   label:'حملة جديدة',       icon:'plus',  action:'modal:add_campaign' },
      { id:'approve_request',label:'موافقة على طلب',   icon:'check', action:'page:ad_requests' },
    ];

  // ════════════════════════════════════════════════
  } else if (['photographer','designer','editor'].includes(role)) {
    const dept = role === 'photographer' ? 'camera' : role === 'designer' ? 'design' : 'editing';

    const myTasks     = listQ(`SELECT * FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status NOT IN ('done','cancelled') AND (due_date=? OR due_date='') ORDER BY priority DESC LIMIT 10`, uid, today);
    const overdueTasks= listQ(`SELECT * FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status NOT IN ('done','cancelled') AND due_date<? AND due_date<>'' ORDER BY due_date ASC LIMIT 10`, uid, today);
    const inProgress  = listQ(`SELECT * FROM tasks WHERE is_deleted=0 AND assigned_to=? AND status='in_progress'`, uid);
    const pendingFiles= listQ(`SELECT * FROM design_files WHERE uploaded_by=? AND file_status='draft' ORDER BY created_at DESC LIMIT 10`, uid);

    data.summaryCards = [
      { id:'today',    label:'مهامي اليوم',    value:myTasks.length,    color:'var(--p)',  icon:'check' },
      { id:'overdue',  label:'متأخرة',          value:overdueTasks.length,color:'#ef4444',  icon:'alert' },
      { id:'progress', label:'قيد التنفيذ',    value:inProgress.length, color:'#f97316',  icon:'upload' },
      { id:'pending',  label:'ملفات مسودة',    value:pendingFiles.length,color:'#64748b',  icon:'eye' },
    ];


    data.recommendedActions = [
      overdueTasks.length>0 && { label:`أنجز ${overdueTasks.length} مهمة متأخرة`, priority:'high' },
      inProgress.length>0   && { label:`أكمل ${inProgress.length} مهمة قيد التنفيذ`, priority:'medium' },
    ].filter(Boolean);

    data.sections = [
      { id:'today',   title:'مهامي اليوم',   type:'task_list',  data: myTasks },
      { id:'overdue', title:'المتأخرة',       type:'task_list',  data: overdueTasks },
      { id:'progress',title:'قيد التنفيذ',   type:'task_list',  data: inProgress },
      { id:'files',   title:'ملفات مسودة',   type:'file_list',  data: pendingFiles },
    ];

    data.quickActions = [
      { id:'upload', label:'رفع ملف', icon:'upload', action:'modal:upload_file' },
    ];

  // ════════════════════════════════════════════════
  } else if (role === 'reception') {

    const unassigned  = listQ(`SELECT * FROM clients WHERE is_deleted=0 AND (assigned_to='' OR assigned_to IS NULL) ORDER BY created_at DESC LIMIT 10`);
    const visitsToday = listQ(`SELECT v.*,c.name as client_name FROM visits v LEFT JOIN clients c ON v.client_id=c.id WHERE date(v.created_at)=? ORDER BY v.created_at DESC`, today);
    const recentLeads = listQ(`SELECT * FROM clients WHERE is_deleted=0 ORDER BY created_at DESC LIMIT 10`);

    data.summaryCards = [
      { id:'unassigned', label:'عملاء غير مسندين', value:unassigned.length, color:'#f97316', icon:'alert' },
      { id:'visits',     label:'زيارات اليوم',     value:visitsToday.length,color:'#3b82f6', icon:'eye' },
      { id:'recent',     label:'عملاء جدد',         value:recentLeads.length,color:'var(--p)',icon:'clients' },
    ];


    data.sections = [
      { id:'unassigned',title:'عملاء غير مسندين',  type:'client_list', data: unassigned },
      { id:'visits',    title:'زيارات اليوم',       type:'visit_list',  data: visitsToday },
      { id:'recent',    title:'آخر العملاء',        type:'client_list', data: recentLeads },
    ];

    data.quickActions = [
      { id:'add_client', label:'إضافة عميل سريع', icon:'plus',  action:'modal:add_client' },
      { id:'add_visit',  label:'تسجيل زيارة',     icon:'eye',   action:'modal:add_visit' },
    ];

  // ════════════════════════════════════════════════
  } else if (role === 'data_entry') {

    const draftUnits   = listQ(`SELECT * FROM units WHERE is_deleted=0 AND publish_status='draft' ORDER BY created_at DESC LIMIT 15`);
    const noPrice      = listQ(`SELECT * FROM units WHERE is_deleted=0 AND (price=0 OR price IS NULL) ORDER BY created_at DESC LIMIT 10`);
    const recentUnits  = listQ(`SELECT * FROM units WHERE is_deleted=0 ORDER BY created_at DESC LIMIT 10`);

    data.summaryCards = [
      { id:'draft',    label:'وحدات مسودة',        value:draftUnits.length, color:'#f97316', icon:'units' },
      { id:'noprice',  label:'وحدات بلا سعر',      value:noPrice.length,    color:'#ef4444', icon:'alert' },
      { id:'recent',   label:'وحدات مضافة حديثاً', value:recentUnits.length,color:'var(--p)',icon:'check' },
    ];


    data.sections = [
      { id:'draft',   title:'وحدات مسودة',        type:'unit_list', data: draftUnits },
      { id:'noprice', title:'وحدات بلا سعر',      type:'unit_list', data: noPrice },
      { id:'recent',  title:'آخر الوحدات المضافة',type:'unit_list', data: recentUnits },
    ];

    data.quickActions = [
      { id:'add_unit', label:'وحدة جديدة', icon:'plus', action:'modal:add_unit' },
    ];

  // ════════════════════════════════════════════════
  } else if (role === 'after_sales') {

    const signedClients= listQ(`SELECT c.*,u.name as assigned_name FROM clients c LEFT JOIN users u ON c.assigned_to=u.id WHERE c.is_deleted=0 AND c.signed=1 ORDER BY c.updated_at DESC LIMIT 20`);
    const postSaleTasks= listQ(`SELECT * FROM tasks WHERE is_deleted=0 AND task_type='after_sales' AND status NOT IN ('done','cancelled') ORDER BY due_date ASC LIMIT 15`);
    const needFollowup = listQ(`SELECT c.*,u.name as assigned_name FROM clients c LEFT JOIN users u ON c.assigned_to=u.id WHERE c.is_deleted=0 AND c.signed=1 AND (c.next_follow_up<=? OR c.next_follow_up='') ORDER BY c.next_follow_up ASC LIMIT 10`, today);

    data.summaryCards = [
      { id:'signed',   label:'عملاء موقّعون',        value:signedClients.length, color:'#22c55e', icon:'check' },
      { id:'tasks',    label:'مهام ما بعد البيع',    value:postSaleTasks.length, color:'#3b82f6', icon:'list' },
      { id:'followup', label:'يحتاجون متابعة',       value:needFollowup.length,  color:'#f97316', icon:'phone' },
    ];

    data.sections = [
      { id:'signed',   title:'العملاء الموقّعون',   type:'client_list', data: signedClients },
      { id:'followup', title:'يحتاجون متابعة',      type:'client_list', data: needFollowup },
      { id:'tasks',    title:'مهام ما بعد البيع',   type:'task_list',   data: postSaleTasks },
    ];

    data.quickActions = [
      { id:'log_contact', label:'تسجيل تواصل', icon:'phone', action:'modal:log_contact' },
      { id:'add_task',    label:'مهمة جديدة',  icon:'plus',  action:'modal:add_task' },
    ];
  }

  res.json({ ok: true, data });
});

// ═══ SMART ALERTS ENDPOINTS ═══

app.get('/api/alerts', auth, (req, res) => {
  const { unread, priority, category, limit=50 } = req.query;
  const uid = req.user.id, role = req.user.role;
  const isDir = role==='director';
  let sql = `SELECT * FROM smart_alerts WHERE dismissed_at=''`;
  const params = [];
  if (!isDir) { sql += ` AND (target_user=? OR target_role=?)`; params.push(uid, role); }
  if (unread==='1') sql += ` AND is_read=0`;
  if (priority) { sql += ` AND priority=?`; params.push(priority); }
  if (category) { sql += ` AND category=?`; params.push(category); }
  sql += ` ORDER BY CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'normal' THEN 3 ELSE 4 END, updated_at DESC LIMIT ?`;
  params.push(parseInt(limit)||50);
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/alerts/generate', auth, (req, res) => {
  try {
    if (req.query.all==='1' && req.user.role==='director') {
      const allUsers = db.prepare(`SELECT id,role,name FROM users WHERE is_deleted=0 AND status='approved'`).all();
      let c=0, u=0;
      for (const usr of allUsers) { const r=generateSmartAlerts(usr); c+=r.created; u+=r.updated; }
      return res.json({ ok:true, created:c, updated:u });
    }
    const result = generateSmartAlerts(req.user);
    res.json({ ok:true, ...result });
  } catch(e) { res.status(500).json({ error:e.message }); }
});

app.put('/api/alerts/read-all', auth, (req, res) => {
  const uid=req.user.id, role=req.user.role;
  const isDir = role==='director';
  if (isDir) {
    db.prepare(`UPDATE smart_alerts SET is_read=1, updated_at=? WHERE dismissed_at=''`).run(now());
  } else {
    db.prepare(`UPDATE smart_alerts SET is_read=1, updated_at=? WHERE dismissed_at='' AND (target_user=? OR target_role=?)`).run(now(),uid,role);
  }
  res.json({ ok:true });
});

app.put('/api/alerts/:id/read', auth, (req, res) => {
  const a = db.prepare(`SELECT * FROM smart_alerts WHERE id=?`).get(req.params.id);
  if (!a) return res.status(404).json({ error:'التنبيه غير موجود' });
  if (req.user.role!=='director' && a.target_user && a.target_user!==req.user.id)
    return res.status(403).json({ error:'غير مصرح' });
  db.prepare(`UPDATE smart_alerts SET is_read=1, updated_at=? WHERE id=?`).run(now(), req.params.id);
  res.json({ ok:true });
});

app.put('/api/alerts/:id/dismiss', auth, (req, res) => {
  const a = db.prepare(`SELECT * FROM smart_alerts WHERE id=?`).get(req.params.id);
  if (!a) return res.status(404).json({ error:'التنبيه غير موجود' });
  if (req.user.role!=='director' && a.target_user && a.target_user!==req.user.id)
    return res.status(403).json({ error:'غير مصرح' });
  db.prepare(`UPDATE smart_alerts SET dismissed_at=?, is_read=1, updated_at=? WHERE id=?`).run(now(),now(),req.params.id);
  res.json({ ok:true });
});

// ═══ UNIT MATCHING ENGINE ═══

// GET /api/clients/:id/matched-units — top matched units for a client
app.get('/api/clients/:id/matched-units', auth, (req, res) => {
  const cid = req.params.id;
  const isManager = ['director','marketing'].includes(req.user.role);
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(cid);
  if (!client) return res.status(404).json({ error:'العميل غير موجود' });
  if (!isManager && client.assigned_to !== req.user.id)
    return res.status(403).json({ error:'غير مصرح' });

  const matches = db.prepare(`
    SELECT m.*, u.code, u.project, u.type as unit_type, u.price, u.area, u.rooms,
           u.floor, u.status as unit_status, u.featured, u.notes as unit_notes
    FROM client_unit_matches m
    JOIN units u ON m.unit_id=u.id AND u.is_deleted=0
    WHERE m.client_id=?
    ORDER BY m.score DESC LIMIT 20
  `).all(cid);

  const parse = s => { try { return JSON.parse(s); } catch{ return []; } };
  res.json(matches.map(m => ({
    ...m,
    reasons: parse(m.reasons_json),
    negatives: parse(m.negatives_json),
  })));
});

// POST /api/clients/:id/matched-units/refresh — recalculate matches
app.post('/api/clients/:id/matched-units/refresh', auth, (req, res) => {
  const cid = req.params.id;
  const isManager = ['director','marketing'].includes(req.user.role);
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(cid);
  if (!client) return res.status(404).json({ error:'العميل غير موجود' });
  if (!isManager && client.assigned_to !== req.user.id)
    return res.status(403).json({ error:'غير مصرح' });

  const top20 = runMatchingForClient(cid, req.body?.include_unavailable === true);
  res.json({ ok:true, count: top20.length });
});

// GET /api/units/:id/matched-clients — top matched clients for a unit (manager only)
app.get('/api/units/:id/matched-clients', auth, (req, res) => {
  if (!['director','marketing'].includes(req.user.role))
    return res.status(403).json({ error:'غير مصرح' });
  const uid = req.params.id;
  const unit = db.prepare('SELECT * FROM units WHERE id=? AND is_deleted=0').get(uid);
  if (!unit) return res.status(404).json({ error:'الوحدة غير موجودة' });

  const matches = db.prepare(`
    SELECT m.*, c.name as client_name, c.phone, c.status as client_status,
           c.quality, c.pipeline_stage, c.assigned_to, c.budget_min, c.budget_max,
           us.name as assigned_name
    FROM client_unit_matches m
    JOIN clients c ON m.client_id=c.id AND c.is_deleted=0
    LEFT JOIN users us ON c.assigned_to=us.id
    WHERE m.unit_id=?
    ORDER BY m.score DESC LIMIT 20
  `).all(uid);

  const parse2 = s => { try { return JSON.parse(s); } catch{ return []; } };
  res.json(matches.map(m => ({
    ...m,
    reasons: parse2(m.reasons_json),
    negatives: parse2(m.negatives_json),
  })));
});

// POST /api/clients/:id/link-unit — log unit_offer interaction
app.post('/api/clients/:id/link-unit', auth, (req, res) => {
  const cid = req.params.id;
  const { unit_id, note } = req.body || {};
  if (!unit_id) return res.status(400).json({ error:'unit_id مطلوب' });

  const isManager = ['director','marketing'].includes(req.user.role);
  const client = db.prepare('SELECT * FROM clients WHERE id=? AND is_deleted=0').get(cid);
  if (!client) return res.status(404).json({ error:'العميل غير موجود' });
  if (!isManager && client.assigned_to !== req.user.id)
    return res.status(403).json({ error:'غير مصرح' });

  const unit = db.prepare('SELECT * FROM units WHERE id=? AND is_deleted=0').get(unit_id);
  if (!unit) return res.status(404).json({ error:'الوحدة غير موجودة' });

  const intId = gid('int');
  db.prepare(`
    INSERT INTO client_interactions (id,client_id,user_id,type,outcome,note,created_at)
    VALUES (?,?,?,'unit_offer','offered',?,datetime('now'))
  `).run(intId, cid, req.user.id, note || `تم عرض الوحدة ${unit.code} على العميل`);

  db.prepare(`UPDATE clients SET last_contact=datetime('now'), interactions=interactions+1, updated_at=datetime('now') WHERE id=?`).run(cid);
  addLog(req.user.id, req.user.name, `عرض وحدة ${unit.code}`, 'client', cid, unit_id);

  res.json({ ok:true, interaction_id: intId });
});

// ═══ SPA FALLBACK ═══
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'المسار غير موجود' });
  res.sendFile(path.join(publicDir, 'index.html'));
});

// ═══ GLOBAL ERROR HANDLER — always returns JSON for /api routes ═══
app.use((err, req, res, next) => {
  if (req.path.startsWith('/api/')) {
    const status = err.status || err.statusCode || 500;
    const message = err.code === 'LIMIT_FILE_SIZE' ? `حجم الملف كبير جداً (الحد ${process.env.UPLOAD_MAX_MB||20}MB)` :
                    err.code === 'LIMIT_FILE_COUNT' ? 'عدد الملفات تجاوز الحد المسموح' :
                    status === 415 ? err.message :
                    err.message || 'خطأ في السيرفر';
    return res.status(status).json({ error: message });
  }
  next(err);
});

// ═══ START ═══
app.listen(PORT, () => {
  console.log(`\n  IL Real Estate OS — Server running\n  http://localhost:${PORT}\n`);
  console.log(`  Database: ${path.join(__dirname, 'il.db')}`);
  console.log(`  Uploads:  ${uploadsDir}\n`);
});
