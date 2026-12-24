import { offlinePage } from './offline-page.mjs';

// The same components as /interior, for a visit without connection.
await offlinePage({
  target: process.argv[2],
  title: 'Umbra por dentro · Perfil ficticio',
  noscript: 'Activá JavaScript para recorrer el ejemplo de Umbra en tu dispositivo.',
  styles: ['(workspace)/export/print'],
  // The report is drawn in a local frame before it is saved as a PDF.
  allow: "img-src data: blob:; frame-src 'self' about:",
  entry: `import { createRoot } from 'react-dom/client';
    import { MotionProvider } from '@/components/motion/MotionProvider';
    import { ExampleWorkspace } from '@/components/demo/ExampleWorkspace';
    createRoot(document.getElementById('example')).render(<MotionProvider><ExampleWorkspace /></MotionProvider>);`,
});
