import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api, connectSocket } from './api.js';
import Board from './Board.jsx';
import { Sprints, Activity, Members } from './Panels.jsx';
import GitHub from './GitHub.jsx';
import Icon from './Icon.jsx';
import Dialog from './Dialog.jsx';
import ThemePicker from './ThemePicker.jsx';

const RANK = { viewer: 0, member: 1, admin: 2, owner: 3 };
const NAV = [
  ['board', 'Board', 'board'],
  ['sprints', 'Sprints', 'sprint'],
  ['activity', 'Activity', 'activity'],
  ['members', 'Members', 'users'],
  ['github', 'GitHub', 'github'],
];
const initials = (name = '?') => name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export default function Workspace({ user, onLogout }) {
  const [workspaces, setWorkspaces] = useState([]);
  const [wid, setWid] = useState(null);
  const [role, setRole] = useState('viewer');
  const [projects, setProjects] = useState([]);
  const [pid, setPid] = useState(null);
  const [members, setMembers] = useState([]);
  const [tab, setTab] = useState('board');
  const [connected, setConnected] = useState(false);
  const [err, setErr] = useState('');
  const [dialog, setDialog] = useState(null); // 'workspace' | 'project' | null
  const socketRef = useRef(null);
  const [socket, setSocket] = useState(null);

  const can = (min) => RANK[role] >= RANK[min];

  useEffect(() => {
    api('/workspaces').then((w) => { setWorkspaces(w); if (w[0]) setWid(w[0].id); });
    const s = connectSocket();
    socketRef.current = s;
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    setSocket(s);
    return () => s.close();
  }, []);

  const loadProjects = useCallback(async (keep) => {
    if (!wid) return;
    const p = await api(`/workspaces/${wid}/projects`);
    setProjects(p);
    setPid((cur) => (keep && p.some((x) => x.id === cur) ? cur : p[0]?.id ?? null));
  }, [wid]);

  const loadMembers = useCallback(() => wid && api(`/workspaces/${wid}/members`).then(setMembers), [wid]);

  useEffect(() => {
    if (!wid || !socket) return;
    setRole(workspaces.find((w) => w.id === wid)?.role || 'viewer');
    const join = () => socket.emit('workspace:join', wid);
    join();
    socket.on('connect', join);
    loadProjects(false);
    loadMembers();
    const onProject = () => loadProjects(true);
    socket.on('project:created', onProject);
    socket.on('members:changed', loadMembers);
    return () => {
      socket.off('connect', join);
      socket.off('project:created', onProject);
      socket.off('members:changed', loadMembers);
    };
  }, [wid, socket, workspaces, loadProjects, loadMembers]);

  async function createWorkspace({ name }) {
    setDialog(null);
    try {
      const w = await api('/workspaces', { method: 'POST', body: { name } });
      setWorkspaces((l) => [...l, w]);
      setWid(w.id);
    } catch (e) { setErr(e.message); }
  }

  async function createProject({ name, key }) {
    setDialog(null);
    try {
      const p = await api(`/workspaces/${wid}/projects`, { method: 'POST', body: { name, key } });
      await loadProjects(false);
      setPid(p.id);
      setTab('board');
    } catch (e) { setErr(e.message); }
  }

  const project = projects.find((p) => p.id === pid);
  const workspace = workspaces.find((w) => w.id === wid);
  const ctx = { wid, pid, project, role, can, members, socket, user, setErr };
  const current = NAV.find(([t]) => t === tab);
  const projectTab = tab === 'board' || tab === 'sprints';

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">D</span><span>DevBoard</span></div>

        <div className="side-label">Workspace</div>
        <div className="ws-switch">
          <select value={wid || ''} onChange={(e) => setWid(Number(e.target.value))}>
            {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <button className="icon-btn" title="New workspace" onClick={() => setDialog('workspace')}><Icon name="plus" /></button>
        </div>

        {wid && (
          <>
            <div className="side-label row between">
              <span>Projects</span>
              {can('admin') && (
                <button className="icon-btn sm" title="New project" onClick={() => setDialog('project')}><Icon name="plus" size={14} /></button>
              )}
            </div>
            <div className="proj-list">
              {projects.map((p) => (
                <button key={p.id} className={`proj ${p.id === pid ? 'active' : ''}`}
                  onClick={() => { setPid(p.id); if (!projectTab) setTab('board'); }}>
                  <span className="proj-key">{p.key}</span>
                  <span className="proj-name">{p.name}</span>
                </button>
              ))}
              {projects.length === 0 && <div className="muted small side-empty">No projects yet</div>}
            </div>

            <div className="side-label">Navigate</div>
            <nav className="side-nav">
              {NAV.map(([t, label, icon]) => (
                <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
                  <Icon name={icon} /> {label}
                </button>
              ))}
            </nav>
          </>
        )}

        <div className="side-foot">
          <div className="me">
            <span className="avatar-initial">{initials(user.name)}</span>
            <div className="me-text">
              <div className="me-name">{user.name}</div>
              <div className="muted small">{role}</div>
            </div>
          </div>
          <div className="row between">
            <span className={`live ${connected ? 'on' : ''}`}><i />{connected ? 'Live' : 'Offline'}</span>
            <ThemePicker label={false} />
            <button className="ghost sm" onClick={onLogout}><Icon name="logout" size={14} /> Log out</button>
          </div>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <div>
            <h1>{current?.[1] || 'Board'}</h1>
            <p className="muted">
              {projectTab && project ? <><span className="proj-key">{project.key}</span> {project.name}</> : workspace?.name}
            </p>
          </div>
        </header>

        {err && <div className="alert" onClick={() => setErr('')}><span>{err}</span><Icon name="x" size={14} /></div>}

        <main>
          {!wid ? (
            <div className="empty">
              <h3>Welcome to DevBoard</h3>
              <p>Create a workspace to start planning with your team.</p>
              <button className="primary" onClick={() => setDialog('workspace')}>Create workspace</button>
            </div>
          ) : (
            <>
              {tab === 'members' && <Members {...ctx} />}
              {tab === 'activity' && <Activity {...ctx} />}
              {tab === 'github' && <GitHub {...ctx} projects={projects} />}
              {projectTab && (!pid ? (
                <div className="empty">
                  <h3>No projects yet</h3>
                  <p>{can('admin') ? 'Create your first project to begin.' : 'Ask an admin to create a project.'}</p>
                  {can('admin') && <button className="primary" onClick={() => setDialog('project')}>Create project</button>}
                </div>
              ) : tab === 'board' ? <Board {...ctx} /> : <Sprints {...ctx} />)}
            </>
          )}
        </main>
      </div>

      {dialog === 'workspace' && (
        <Dialog title="New workspace" submitLabel="Create workspace" onClose={() => setDialog(null)} onSubmit={createWorkspace}
          fields={[{ name: 'name', label: 'Workspace name', placeholder: 'e.g. Acme Engineering' }]} />
      )}
      {dialog === 'project' && (
        <Dialog title="New project" submitLabel="Create project" onClose={() => setDialog(null)} onSubmit={createProject}
          fields={[
            { name: 'name', label: 'Project name', placeholder: 'e.g. Website redesign' },
            { name: 'key', label: 'Key (2-6 letters)', placeholder: 'WEB', maxLength: 6, upper: true },
          ]} />
      )}
    </div>
  );
}
