import React, { useEffect, useState, useCallback } from 'react';

/**
 * Container cô lập nạp trực tiếp game world25d (Word_Farm_25D.html) qua Sandboxed Iframe,
 * đồng bộ sự kiện postMessage hai chiều, resize WebGL và trả focus bàn phím.
 */
export default function World25DContainer({
  iframeRef,
  reloadKey,
  loadingText,
  onWorldReady,
  onWorldStateChange
}) {
  const [isBooting, setIsBooting] = useState(true);

  useEffect(() => {
    setIsBooting(true);
  }, [reloadKey]);

  const focusIframe = useCallback(() => {
    setTimeout(() => {
      try {
        iframeRef.current?.focus();
        iframeRef.current?.contentWindow?.focus();
      } catch (_) {}
    }, 60);
  }, [iframeRef]);

  useEffect(() => {
    const handleMessage = (event) => {
      const data = event?.data;
      if (!data || data.source !== 'word-farm-25d') return;

      if (data.type === 'WORDFARM_READY') {
        setIsBooting(false);
        if (onWorldStateChange && data.payload) {
          onWorldStateChange(data.payload);
        }
        if (onWorldReady) {
          onWorldReady();
        }
        focusIframe();
      } else if (data.type === 'WORDFARM_STATE' && data.payload) {
        setIsBooting(false);
        if (onWorldStateChange) {
          onWorldStateChange(data.payload);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [focusIframe, onWorldReady, onWorldStateChange]);

  const handleIframeLoad = () => {
    focusIframe();
    // Fallback if ready message arrives slightly before/after load
    setTimeout(() => {
      setIsBooting(false);
    }, 900);
  };

  return (
    <>
      {isBooting && <div className="iframe-boot-indicator">⏳ {loadingText}</div>}
      <iframe
        key={reloadKey}
        ref={iframeRef}
        id="gameIframe"
        title="Word Farm 2.5D Interactive World (world25d)"
        src="/Word_Farm_25D.html"
        allowFullScreen
        allow="autoplay; fullscreen; clipboard-write"
        onLoad={handleIframeLoad}
      />
    </>
  );
}
