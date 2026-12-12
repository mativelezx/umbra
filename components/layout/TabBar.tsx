import { WorkspaceNav } from './WorkspaceNav';

export function TabBar() {
  return (
    <nav aria-label="Navegación móvil" className="workspace-tabbar">
      <WorkspaceNav mobile />
    </nav>
  );
}
