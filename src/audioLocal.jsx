import React, { useEffect, useRef, useState } from 'react';

let storage;

function openStorage() {
  storage ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('compas-de-calle-audio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('marchas');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return storage;
}

async function recording(title, file) {
  const db = await openStorage();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('marchas', file ? 'readwrite' : 'readonly');
    const tracks = transaction.objectStore('marchas');
    const request = file ? tracks.put(file, title) : tracks.get(title);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export function useAudio(title, running, preview, muted) {
  const element = useRef(null);
  const imported = useRef(new Map());
  const [track, setTrack] = useState(null);
  const [revision, refresh] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const [temporary, setTemporary] = useState(null);
  const selected = track?.title === title ? track : null;

  useEffect(() => {
    if (!title) return;
    let active = true;
    let url;
    setError('');
    async function load() {
      const file = imported.current.get(title) ?? await recording(title).catch(() => undefined);
      if (!active) return;
      if (file) url = URL.createObjectURL(file);
      setTrack({ title, url });
    }
    load();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [title, revision]);

  function play() {
    const player = element.current;
    setError('');
    player.play().catch(failure => {
      if (failure.name !== 'AbortError') setError('No se pudo reproducir. Prueba otro archivo o pulsa Escuchar.');
    });
  }

  useEffect(() => {
    if (selected?.url && (running || preview) && !muted) play();
    else element.current.pause();
  }, [selected, running, preview, muted]);

  async function add(file) {
    imported.current.set(title, file);
    try {
      await recording(title, file);
      imported.current.delete(title);
    } catch {
      setTemporary(title);
    }
    refresh(value => value + 1);
  }

  return {
    add, play, error: error || (temporary === title ? 'La grabación está disponible durante esta visita.' : ''), playing, available: Boolean(selected?.url),
    audio: <audio ref={element} src={selected?.url} preload="metadata"
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => setPlaying(false)} />,
  };
}
