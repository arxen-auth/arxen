import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { once } from 'node:events'

export type StudioAuth = {
  plugins: Array<{ name: string }>
  database?: { arxenPrismaClient?: Record<string, any> }
  organization?: any
  accessControl?: any
  governance?: any
}
export type StudioServer = { server: Server; host: string; port: number; panels: string[]; close: () => Promise<void> }

const json = (res: ServerResponse, status: number, value: unknown) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(value, (_key, item) => item instanceof Date ? item.toISOString() : item))
}
const body = async (req: IncomingMessage): Promise<any> => {
  let value = ''
  for await (const chunk of req) value += chunk
  return value ? JSON.parse(value) : {}
}
const html = (panels: string[]) => `<!doctype html><html><head><meta charset="utf-8"><title>Arxen Studio</title><style>body{font:14px system-ui;margin:0;color:#172033;background:#f8fafc}header{padding:18px 28px;background:#172033;color:white}main{padding:24px;max-width:1200px;margin:auto}nav button{margin:0 8px 12px 0;padding:8px 12px;border:1px solid #cbd5e1;background:white;border-radius:6px;cursor:pointer}section{background:white;border:1px solid #e2e8f0;border-radius:8px;padding:18px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:8px;border-bottom:1px solid #e2e8f0}input,select,button,textarea{padding:7px;margin:3px}textarea{width:100%;min-height:90px;box-sizing:border-box}pre{white-space:pre-wrap}.mutate{margin:18px 0;padding:12px;background:#f8fafc;border-radius:6px}</style></head><body><header><strong>Arxen Studio</strong> <small>local administration</small></header><main><nav>${panels.map(p => `<button data-panel="${p}">${p}</button>`).join('')}</nav><section id="content">Select a panel.</section></main><script>const panels=${JSON.stringify(panels)},content=document.querySelector('#content'),write={Organizations:'/api/organizations',Members:'/api/members',Hierarchy:'/api/hierarchy','Schema':'/api/schema','Access Profiles':'/api/access-profiles','Feature Flags':'/api/feature-flags',Webhooks:'/api/webhooks'};async function load(p){const r=await fetch('/api/'+p.toLowerCase().replaceAll(' ','-')),d=await r.json();content.innerHTML='<h2>'+p+'</h2>'+(write[p]?'<form class="mutate"><strong>Create or update</strong><textarea placeholder="JSON input"></textarea><button>Save</button><small class="result"></small></form>':'')+render(d);const f=content.querySelector('form');if(f)f.onsubmit=async e=>{e.preventDefault();try{const r=await fetch(write[p],{method:'POST',headers:{'content-type':'application/json'},body:f.querySelector('textarea').value});if(!r.ok)throw Error((await r.json()).error);f.querySelector('.result').textContent=' Saved.';load(p)}catch(x){f.querySelector('.result').textContent=' '+x.message}}}function render(d){if(!Array.isArray(d))return '<pre>'+esc(JSON.stringify(d,null,2))+'</pre>';if(!d.length)return '<p>No records.</p>';const keys=Object.keys(d[0]);return '<table><thead><tr>'+keys.map(k=>'<th>'+esc(k)+'</th>').join('')+'</tr></thead><tbody>'+d.map(x=>'<tr>'+keys.map(k=>'<td>'+esc(typeof x[k]==='object'?JSON.stringify(x[k]):x[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}function esc(x){return String(x??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>load(b.dataset.panel));</script></body></html>`

export function panelNames(auth: StudioAuth): string[] {
  const names = new Set(auth.plugins.map(plugin => plugin.name))
  const panels = ['Users']
  if (names.has('organization')) panels.push('Organizations', 'Members')
  if (names.has('organization') && auth.organization?.hierarchy) panels.push('Hierarchy')
  if (names.has('accessControl')) panels.push('Schema', 'Access Profiles')
  if (names.has('governance')) panels.push('Audit Log', 'Feature Flags', 'Webhooks')
  return panels
}

export async function startStudio(auth: StudioAuth, options: { host?: string; port?: number } = {}): Promise<StudioServer> {
  const host = options.host ?? '127.0.0.1'
  const requestedPort = options.port ?? 4741
  const panels = panelNames(auth)
  const db = auth.database?.arxenPrismaClient ?? {}
  const read = async (name: string): Promise<unknown> => {
    switch (name) {
      case 'users': return db.user?.findMany?.({ orderBy: { createdAt: 'desc' } }) ?? []
      case 'organizations': return db.organization?.findMany?.({ orderBy: { createdAt: 'desc' } }) ?? []
      case 'members': return db.membership?.findMany?.({ orderBy: { createdAt: 'desc' }, include: { organization: true } }) ?? []
      case 'hierarchy': return db.hierarchyNode?.findMany?.({ orderBy: { createdAt: 'asc' } }) ?? []
      case 'schema': return auth.accessControl?.schema?.pull?.() ?? { resources: [] }
      case 'access-profiles': return auth.accessControl?.profiles?.list?.({}) ?? []
      case 'audit-log': return auth.governance?.auditLog?.list?.() ?? []
      case 'feature-flags': return db.featureFlag?.findMany?.({ orderBy: { key: 'asc' } }) ?? []
      case 'webhooks': return auth.governance?.webhooks?.list?.() ?? []
      default: return undefined
    }
  }
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://studio.local')
      if (req.method === 'GET' && url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(html(panels)); return }
      if (req.method === 'GET' && url.pathname === '/api/panels') return json(res, 200, panels)
      if (req.method === 'GET' && url.pathname.startsWith('/api/')) {
        const key = url.pathname.slice(5)
        const permitted = panels.some(panel => panel.toLowerCase().replaceAll(' ', '-') === key)
        if (!permitted) return json(res, 404, { error: 'Panel is not installed.' })
        return json(res, 200, await read(key))
      }
      // Direct plugin writes keep Studio on exactly the same public surface as application code.
      if (req.method === 'POST' && url.pathname === '/api/feature-flags') { const input = await body(req); return json(res, 200, await auth.governance?.flags?.set(input.key, input.enabled, input.rolloutRules)) }
      if (req.method === 'POST' && url.pathname === '/api/webhooks') return json(res, 200, await auth.governance?.webhooks?.create(await body(req)))
      if (req.method === 'DELETE' && url.pathname.startsWith('/api/webhooks/')) { await auth.governance?.webhooks?.remove(url.pathname.slice('/api/webhooks/'.length)); return json(res, 204, null) }
      if (req.method === 'POST' && url.pathname === '/api/access-profiles') { const input = await body(req); const action = input.action ?? 'create'; if (action === 'updateGrants') return json(res, 200, await auth.accessControl?.profiles?.updateGrants(input)); if (action === 'clone') return json(res, 200, await auth.accessControl?.profiles?.clone(input)); if (action === 'delete') return json(res, 200, await auth.accessControl?.profiles?.delete(input)); return json(res, 200, await auth.accessControl?.profiles?.create(input)) }
      if (req.method === 'POST' && url.pathname === '/api/organizations') return json(res, 200, await auth.organization?.create(await body(req)))
      if (req.method === 'POST' && url.pathname === '/api/members') return json(res, 200, await auth.organization?.invite(await body(req)))
      if (req.method === 'POST' && url.pathname === '/api/schema') { const input = await body(req); const resource = await auth.accessControl?.resources?.register(input); for (const name of input.actions ?? []) await auth.accessControl?.resources?.registerAction({ resourceId: resource.id, name }); return json(res, 200, resource) }
      if (req.method === 'POST' && url.pathname === '/api/hierarchy') { const input = await body(req); if (input.action === 'move') return json(res, 200, await auth.organization?.hierarchy?.moveNode(input)); if (input.action === 'rename') return json(res, 200, await auth.organization?.hierarchy?.renameNode(input)); if (input.action === 'delete') return json(res, 200, await auth.organization?.hierarchy?.deleteNode(input)); if (input.action === 'placeMembership') return json(res, 200, await auth.organization?.hierarchy?.setMembershipNode(input)); return json(res, 200, await auth.organization?.hierarchy?.createNode(input)) }
      if (req.method === 'POST' && url.pathname === '/api/hierarchy/nodes') return json(res, 200, await auth.organization?.hierarchy?.createNode(await body(req)))
      if (req.method === 'POST' && url.pathname === '/api/hierarchy/memberships') return json(res, 200, await auth.organization?.hierarchy?.setMembershipNode(await body(req)))
      return json(res, 404, { error: 'Not found.' })
    } catch (error) { return json(res, 400, { error: error instanceof Error ? error.message : String(error) }) }
  })
  let port = requestedPort
  for (;;) {
    server.listen(port, host)
    try { await once(server, 'listening'); break } catch (error: any) { if (error?.code !== 'EADDRINUSE') throw error; port += 1 }
  }
  return { server, host, port, panels, close: async () => { server.close(); await once(server, 'close') } }
}
