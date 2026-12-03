import React, { useRef, useState, useCallback } from 'react';
import { PORTAL_CONTENT } from './data/portalContent';
import TopNavbar from './components/TopNavbar';
import GamePortalLayout from './components/GamePortalLayout';
import GameCanvasFrame from './components/GameCanvasFrame';
import GameTitleSection from './components/GameTitleSection';
import StickySidebar from './components/StickySidebar';
import MiniGamesHubSection from './components/MiniGamesHubSection';
import FeaturedSystemsGrid from './components/FeaturedSystemsGrid';
import ModelGalleryGrid from './components/ModelGalleryGrid';
import GuideAccordion from './components/GuideAccordion';
import PortalFooter from './components/PortalFooter';

const INITIAL_WORLD_STATE = {
  gold: 320,
  level: 1,
  exp: 0,
  expMax: 100,
  wordsLearned: 0,
  activeDirKey: 'south',
  lightingMode: 'day',
  cameraPreset: 'hd2d',
  controllingRanger: false,
  sheathedTool: false
};

export default function App() {
  const iframeRef = useRef(null);
  const pendingCommandRef = useRef(null);

  const [lang, setLang] = useState('vi');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSection, setActiveSection] = useState('sec-game');
  const [worldState, setWorldState] = useState(INITIAL_WORLD_STATE);

  const t = PORTAL_CONTENT[lang] || PORTAL_CONTENT.vi;

  const navigateToSection = useCallback((sectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Execute action on window.WordFarm25D inside iframe (direct call + postMessage fallback)
  const executeCommandInIframe = useCallback((action, payload) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return false;

    try {
      const api = win.WordFarm25D;
      if (api && typeof api[action] === 'function') {
        api[action](payload);
        win.focus();
        iframeRef.current?.focus();
        return true;
      }
      // PostMessage fallback per Spec Section 5.1
      win.postMessage({ type: 'WORDFARM_CMD', action, payload }, '*');
      if (action === 'teleport' && payload) {
        win.postMessage({ type: 'TELEPORT', target: payload }, '*');
      }
      win.focus();
      return true;
    } catch (_) {
      win.postMessage({ type: 'WORDFARM_CMD', action, payload }, '*');
      return true;
    }
  }, []);

  // Dispatch action from Navbar / StickySidebar / Featured / Gallery into world25d
  // Auto-launches the game container if the user is still on the Splash screen!
  const dispatchToWorld25D = useCallback(
    (action, payload, scrollToGame = false) => {
      if (scrollToGame) {
        navigateToSection('sec-game');
      }

      if (!isPlaying) {
        pendingCommandRef.current = { action, payload };
        setIsPlaying(true);
        return;
      }

      const ok = executeCommandInIframe(action, payload);
      if (!ok) {
        pendingCommandRef.current = { action, payload };
      }
    },
    [executeCommandInIframe, isPlaying, navigateToSection]
  );

  const handleWorldReady = useCallback(() => {
    if (pendingCommandRef.current) {
      const { action, payload } = pendingCommandRef.current;
      pendingCommandRef.current = null;
      setTimeout(() => {
        executeCommandInIframe(action, payload);
      }, 120);
    }
  }, [executeCommandInIframe]);

  const handleWorldStateChange = useCallback((nextState) => {
    setWorldState((prev) => ({ ...prev, ...nextState }));
  }, []);

  const handleSelectGalleryItem = useCallback(
    (item) => {
      if (item.dirKey) {
        dispatchToWorld25D('faceDirection', item.dirKey, true);
      } else if (item.teleport) {
        dispatchToWorld25D('teleport', item.teleport, true);
      }
    },
    [dispatchToWorld25D]
  );

  return (
    <div className="portal-root">
      <TopNavbar
        t={t.nav}
        lang={lang}
        onChangeLang={setLang}
        onQuickAction={dispatchToWorld25D}
        lightingMode={worldState.lightingMode}
        activeSection={activeSection}
        onNavigateSection={navigateToSection}
      />

      <GamePortalLayout
        mainColumn={
          <>
            <GameCanvasFrame
              iframeRef={iframeRef}
              isPlaying={isPlaying}
              onStartPlay={() => setIsPlaying(true)}
              onStopPlay={() => setIsPlaying(false)}
              onWorldReady={handleWorldReady}
              onWorldStateChange={handleWorldStateChange}
              splashText={t.splash}
              canvasText={t.canvas}
            />
            <GameTitleSection
              t={t.titleSection}
              isPlaying={isPlaying}
              worldState={worldState}
            />
          </>
        }
        sideColumn={
          <StickySidebar
            t={t.sidebar}
            onDispatchAction={(action, payload) =>
              dispatchToWorld25D(action, payload, false)
            }
          />
        }
      />

      <MiniGamesHubSection
        t={t.minigames}
        onOpenMiniGame={(gameKey) => dispatchToWorld25D('openMiniGame', gameKey, true)}
      />

      <FeaturedSystemsGrid t={t.featured} onDispatchAction={dispatchToWorld25D} />

      <div className="container">
        <ModelGalleryGrid
          t={t.gallery}
          activeDirKey={worldState.activeDirKey}
          onSelectGalleryItem={handleSelectGalleryItem}
        />
        <GuideAccordion t={t.guide} />
      </div>

      <PortalFooter t={t.footer} onScrollTop={navigateToSection} />
    </div>
  );
}
