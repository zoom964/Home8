# Figma UI Blueprint - IL Real Estate OS

## 1) Files analyzed
- `D:\works\general\Z1\برامج\il\public\index.html` (actual frontend source)
- `D:\works\general\Z1\برامج\il\server.js` (API, routing, SPA fallback)
- `D:\works\general\Z1\برامج\il\package.json`
- `D:\works\general\Z1\برامج\il\.vscode\settings.json`
- `D:\works\general\Z1\برامج\il\uploads\*` (sample assets)
- `D:\works\general\Z1\برامج\il\il.db` (schema review)

## 2) Design tokens

### Colors (Light)
- primary: `#0A3D62`
- primaryLight: `#1A5F9E`
- success: `#22C55E`
- error: `#EF4444`
- background: `#F1F5F9`
- surface: `#FFFFFF`
- border: `#E2E8F0`
- text: `#0F172A`
- muted: `#64748B`
- faintText: `#94A3B8`

### Colors (Dark)
- background: `#0F172A`
- surface: `#1E293B`
- border: `#334155`
- text: `#F8FAFC`
- muted: `#94A3B8`
- faintText: `#475569`

### Typography
- Font family: `IBM Plex Sans Arabic`
- Base body: `13px`
- Page title: `20px / 800`
- Card title: `13.5px / 700`
- Label: `11px / 600`

### Layout
- Sidebar width: `252px`
- Topbar height: `56px`
- Page padding: `22px 24px`
- Card radius: `14px`
- Input radius: `8px`
- Button radius: `9px`

## 3) Figma file structure

### Page 00 - Foundations
- Color styles (light + dark)
- Text styles
- Effects (card shadow / dropdown shadow)
- Spacing scale (`4, 6, 8, 10, 12, 14, 16, 18, 20, 24`)

### Page 01 - Components
- Sidebar item
- Topbar
- Search field
- Stat card
- Table (header + row states)
- Tabs
- Progress bar
- Input / Select / Textarea
- Buttons (primary/secondary/danger/success/small/icon)
- Modal
- Toast
- Notification dropdown
- Avatar
- Role badge / status badge
- Spinner
- AI floating chat widget

### Page 02 - Screens (Desktop 1440)
- Login
- Director Portal
- Marketing Portal
- Sales Portal
- Simple Portal
- Dashboard
- Clients
- Units
- Tasks
- Campaigns
- Ad Requests
- Messages
- Visits
- Storage
- Team
- Profile
- Settings
- Approvals
- Audit Logs
- Sales Activity

### Page 03 - Screens (Mobile 390)
- Login
- Dashboard
- Clients
- Units
- Tasks
- Messages
- Profile
- Sidebar as overlay (as in source media query)

### Page 04 - Prototype flows
- Login -> role home
- Main nav transitions
- Notifications open/close
- Modal open/close
- AI chat open/close/send

## 4) Navigation by role

### Director
- director-portal, dashboard, clients, units, tasks, campaigns, ad-requests, messages, visits, storage, team, approvals, logs, settings, profile

### Marketing
- marketing-portal, dashboard, clients, units, tasks, campaigns, ad-requests, messages, storage, profile

### Sales
- sales-portal, dashboard, clients, units, tasks, ad-requests, visits, activity, messages, profile

### Other roles
- simple-portal, tasks, messages, storage, profile

## 5) MVP screen build order
1. Login
2. App shell (Sidebar + Topbar + page container)
3. Dashboard
4. Clients (list + modal)
5. Units (list + modal)
6. Tasks (list + modal)
7. Director Portal
8. Marketing Portal
9. Sales Portal
10. Messages

## 6) Visual parity checklist
- Full RTL layout
- Primary-colored sidebar with clear active state
- Surface cards + border tokens
- Lightweight tables with soft headers
- Status badges by state
- Floating AI chat at bottom-left
- Light/dark mode parity

## 7) Execution note
- Runtime frontend source is `public/index.html` (served by `server.js` fallback).
- Base frames: desktop `1440x1024`, mobile `390x844`.
- Keep screen/component naming aligned with source code IDs.
