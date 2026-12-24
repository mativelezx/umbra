import { offlinePage } from './offline-page.mjs';

// Every page a visitor can open, in one file and with the same links between
// them: the landing, the guide, the interview, the questionnaire, the account
// forms and Ana's account. A private route opens the same section of hers.
await offlinePage({
  target: process.argv[2],
  title: 'Umbra',
  noscript: 'Activá JavaScript para recorrer Umbra en tu dispositivo.',
  styles: ['(workspace)/export/print'],
  photos: ['/landing/jung-1909.jpg'],
  allow: "img-src data: blob:; frame-src 'self' about:",
  entry: `import { useLayoutEffect } from 'react';
    import { createRoot } from 'react-dom/client';
    import { usePathname } from 'next/navigation';
    import { MotionProvider } from '@/components/motion/MotionProvider';
    import Landing from '@/app/page';
    import Login from '@/app/(auth)/login/page';
    import Register from '@/app/(auth)/register/page';
    import Forgot from '@/app/(auth)/forgot-password/page';
    import Consent from '@/app/consent/page';
    import Onboarding from '@/app/onboarding/page';
    import Privacy from '@/app/privacy/page';
    import Terms from '@/app/terms/page';
    import { Guide } from '@/components/guide/Guide';
    import { PortraitStudy } from '@/components/portrait/PortraitStudy';
    import { OnDeviceQuestionnaire } from '@/components/assessment/OnDeviceQuestionnaire';
    import { ExampleWorkspace } from '@/components/demo/ExampleWorkspace';

    const pages = {
      '/': Landing, '/guia': Guide, '/recorrido': PortraitStudy, '/cuestionario': OnDeviceQuestionnaire, '/interior': ExampleWorkspace,
      '/login': Login, '/register': Register, '/forgot-password': Forgot, '/consent': Consent, '/onboarding': Onboarding,
      '/privacy': Privacy, '/terms': Terms,
    };
    function show(path) {
      __umbraPath = path;
      dispatchEvent(new Event('umbra:page'));
    }
    window.umbraGo = (href, replace) => {
      let [path, hash = ''] = href.split('#');
      path = path.split('?')[0].replace(/(.)\\/$/, '$1');
      if (!pages[path]) [path, hash] = ['/interior', path.slice(1)];
      const stay = path === __umbraPath;
      history[replace ? 'replaceState' : 'pushState']({ page: path }, '', hash ? '#' + hash : location.href.split('#')[0]);
      if (stay) dispatchEvent(new Event('hashchange')); else show(path);
    };
    document.addEventListener('click', event => {
      const link = event.target.closest?.('a[href^="/"]');
      if (!link || event.defaultPrevented) return;
      event.preventDefault();
      window.umbraGo(link.getAttribute('href'));
    });
    // An entry without a page is a jump to a section of the one on screen.
    addEventListener('popstate', event => {
      if (!event.state?.page) history.replaceState({ page: __umbraPath }, '');
      else if (event.state.page !== __umbraPath) show(event.state.page);
    });
    __umbraPath = history.state?.page ?? (/^#(dashboard|plan|chat|export|settings)/.test(location.hash) ? '/interior' : '/');
    history.replaceState({ page: __umbraPath }, '');

    function App() {
      const path = usePathname();
      const Page = pages[path];
      useLayoutEffect(() => { if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' }); }, [path]);
      return <div className="relative z-10 min-h-screen"><Page key={path} /></div>;
    }
    createRoot(document.getElementById('example')).render(<MotionProvider><App /></MotionProvider>);`,
});
