import { offlinePage } from './offline-page.mjs';

// A self-contained version of /recorrido for offline presentations.
// Includes the rule-based interview and the separate scripted case.
await offlinePage({
  target: process.argv[2],
  title: 'Umbra · Tu recorrido',
  noscript: 'Este ejemplo necesita JavaScript para recorrer las elecciones sin conexión.',
  entry: `import { createRoot } from 'react-dom/client';
    import { ExamplePathProvider } from '@/components/layout/WorkspaceLink';
    import { PortraitStudy } from '@/components/portrait/PortraitStudy';
    createRoot(document.getElementById('example')).render(<ExamplePathProvider value="/"><PortraitStudy /></ExamplePathProvider>);`,
});
