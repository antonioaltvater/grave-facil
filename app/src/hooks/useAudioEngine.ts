"use client";
import { useRef, useCallback } from "react";

export const useAudioEngine = () => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const metronomeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass({ latencyHint: "interactive" });
    }
    return audioContextRef.current;
  }, []);

  const stopAllSources = useCallback(() => {
    activeSourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    activeSourcesRef.current = [];
  }, []);

  const playClick = (time: number, isDownbeat: boolean, volume: number) => {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isDownbeat ? 1000 : 800, time);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.1);
  };

  const playStartCue = (time: number) => {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle"; 
    osc.frequency.setValueAtTime(1500, time);
    osc.frequency.exponentialRampToValueAtTime(400, time + 0.15);
    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.2);
  };

  const startMetronome = (bpm: number, volume: number) => {
    const ctx = getAudioContext();
    const secondsPerBeat = 60.0 / bpm;
    let nextBeatTime = ctx.currentTime + 0.1;
    let beatInMeasure = 0;

    const schedule = () => {
      while (nextBeatTime < ctx.currentTime + 0.2) {
        playClick(nextBeatTime, beatInMeasure === 0, volume);
        nextBeatTime += secondsPerBeat;
        beatInMeasure = (beatInMeasure + 1) % 4;
      }
      metronomeIntervalRef.current = setTimeout(schedule, 100);
    };
    schedule();
  };

  const stopMetronome = () => {
    if (metronomeIntervalRef.current) {
      clearTimeout(metronomeIntervalRef.current);
      metronomeIntervalRef.current = null;
    }
  };

  // Renderização Offline para Mixagem Final
  const renderFinalMix = async (tracks: any[]) => {
    const ctx = getAudioContext();
    const validTracks = tracks.filter(t => t.url);
    
    if (validTracks.length === 0) return null;

    // Carregar buffers
    const buffers = await Promise.all(validTracks.map(async (t) => {
      const res = await fetch(t.url);
      const arrayBuf = await res.arrayBuffer();
      return await ctx.decodeAudioData(arrayBuf);
    }));

    const maxDuration = Math.max(...buffers.map(b => b.duration));
    const offlineCtx = new OfflineAudioContext(2, maxDuration * 44100, 44100);

    buffers.forEach((buffer, i) => {
      const trackInfo = validTracks[i];
      const source = offlineCtx.createBufferSource();
      const gain = offlineCtx.createGain();
      const panner = offlineCtx.createStereoPanner();

      source.buffer = buffer;
      gain.gain.value = trackInfo.volume ?? 1;
      panner.pan.value = trackInfo.pan ?? 0;

      source.connect(gain).connect(panner).connect(offlineCtx.destination);
      source.start(0);
    });

    return await offlineCtx.startRendering();
  };

  const createSmoothCompressor = (ctx: AudioContext) => {
  const compressor = ctx.createDynamicsCompressor();
  
  // Quando o som passa desse limite (em decibéis), o compressor atua
  compressor.threshold.setValueAtTime(-24, ctx.currentTime);
  
  // Suaviza a curva de compressão (o "joelho")
  compressor.knee.setValueAtTime(40, ctx.currentTime);
  
  // Proporção de compressão (12:1 é uma compressão firme)
  compressor.ratio.setValueAtTime(12, ctx.currentTime);
  
  // ATAQUE: O quão rápido ele abaixa o volume (3ms - quase instantâneo)
  compressor.attack.setValueAtTime(0.003, ctx.currentTime);
  
  // RELEASE: O segredo para parar o trêmolo. 
  // Ele demora 250ms para voltar ao volume normal, suavizando a transição.
  compressor.release.setValueAtTime(0.25, ctx.currentTime);

  return compressor;
};

  return { 
    getAudioContext, 
    startMetronome, 
    stopMetronome, 
    stopAllSources, 
    playStartCue, 
    renderFinalMix,
    activeSourcesRef,
    createSmoothCompressor 
  };
};