"use client";

import React, { useState, useRef } from "react";
import { useAudioEngine } from "./src/hooks/useAudioEngine";
import { audioBufferToWav } from "./src/hooks/lib/audioUtils";

interface Track {
  id: string;
  url: string | null;
  label: string;
  volume: number;
  pan: number;
}

export default function GraveFacil() {
  const { 
    getAudioContext, startMetronome, stopMetronome, 
    stopAllSources, playStartCue, createSmoothCompressor, renderFinalMix, activeSourcesRef 
  } = useAudioEngine();
  
  const [bpm, setBpm] = useState(120);
  const [metroVol, setMetroVol] = useState(0.5);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [isCountingIn, setIsCountingIn] = useState(false);
  
  const [tracks, setTracks] = useState<Track[]>([
    { id: "1", url: null, label: "Camada 1", volume: 1, pan: 0 }
  ]);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleStop = () => {
    if (mediaRecorderRef.current && isRecording) mediaRecorderRef.current.stop();
    stopMetronome();
    stopAllSources();
    setIsRecording(false);
    setIsPlayingAll(false);
    setIsCountingIn(false);
  };

  const playAllTracks = async () => {
    const ctx = getAudioContext();
    if (ctx.state === "suspended") await ctx.resume();
    stopAllSources();
    setIsPlayingAll(true);

    const startTime = ctx.currentTime + 0.1;
    const tracksToPlay = tracks.filter(t => t.url !== null);
    let finishedCount = 0;

    if (tracksToPlay.length === 0) { setIsPlayingAll(false); return; }

    for (const track of tracksToPlay) {
      const res = await fetch(track.url!);
      const arrayBuf = await res.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arrayBuf);
      const source = ctx.createBufferSource();
      const gainNode = ctx.createGain();
      const pannerNode = ctx.createStereoPanner();

      source.buffer = audioBuf;
      gainNode.gain.value = track.volume;
      pannerNode.pan.value = track.pan;

      source.connect(gainNode).connect(pannerNode).connect(ctx.destination);
      source.onended = () => {
        finishedCount++;
        if (finishedCount === tracksToPlay.length) setIsPlayingAll(false);
      };
      source.start(startTime);
      activeSourcesRef.current.push(source);
    }
  };

  const startSession = async () => {
    const ctx = getAudioContext();
    if (ctx.state === "suspended") await ctx.resume();
    setIsCountingIn(true);
    startMetronome(bpm, metroVol);

    const secondsPerBeat = 60 / bpm;
    setTimeout(async () => {
      setIsCountingIn(false);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // --- APLICAÇÃO DO COMPRESSOR NO INPUT ---
        const sourceInput = ctx.createMediaStreamSource(stream);
        const compressor = createSmoothCompressor(ctx);
        sourceInput.connect(compressor);
        compressor.connect(ctx.destination); // Monitoramento sem trêmolo

        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        chunksRef.current = [];

        recorder.onstart = () => {
          setIsRecording(true);
          playStartCue(ctx.currentTime);
          playAllTracks(); 
        };

        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: "audio/ogg; codecs=opus" });
          const url = URL.createObjectURL(blob);
          setTracks(prev => prev.map(t => t.id === prev.length.toString() && !t.url ? { ...t, url } : t));
          handleStop();
          stream.getTracks().forEach(track => track.stop());
        };

        recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
        recorder.start();
      } catch (e) { handleStop(); }
    }, secondsPerBeat * 4 * 1000);
  };

  const handleDownloadMix = async () => {
    const buffer = await renderFinalMix(tracks);
    if (buffer) {
      const blob = audioBufferToWav(buffer);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mix_grave_facil.wav";
      a.click();
    }
  };

  return (
    <main className="min-h-screen bg-black text-white p-6 flex flex-col items-center">
      <header className="w-full max-w-xl flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black text-yellow-400 uppercase tracking-tighter">Grave Fácil</h1>
        {tracks.some(t => t.url) && (
          <button onClick={handleDownloadMix} className="bg-yellow-400 text-black px-4 py-2 rounded-xl text-xs font-bold">
            BAIXAR MIX FINAL
          </button>
        )}
      </header>

      {/* Mixer */}
      <section className="w-full max-w-xl space-y-4 mb-20">
        {tracks.map((track, idx) => (
          <div key={track.id} className="bg-zinc-900 border-2 border-zinc-800 p-6 rounded-[2rem] shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <span className="font-black text-xs uppercase text-zinc-500 tracking-widest">{track.label}</span>
              <div className="flex gap-4 items-center">
                {track.url && (
                  <a href={track.url} download={`${track.label}.ogg`} className="text-[10px] font-bold text-zinc-400 underline uppercase">Down</a>
                )}
                <button onClick={() => setTracks(tracks.filter(t => t.id !== track.id))} className="text-[10px] font-bold text-red-600 uppercase">Excluir</button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-600 uppercase">Vol: {Math.round(track.volume * 100)}%</label>
                <input type="range" min="0" max="1" step="0.01" value={track.volume} onChange={(e) => setTracks(tracks.map(t => t.id === track.id ? {...t, volume: parseFloat(e.target.value)} : t))} className="w-full h-1 accent-yellow-400" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-600 uppercase">Pan: {track.pan === 0 ? 'C' : track.pan < 0 ? 'L' : 'R'}</label>
                <input type="range" min="-1" max="1" step="0.1" value={track.pan} onChange={(e) => setTracks(tracks.map(t => t.id === track.id ? {...t, pan: parseFloat(e.target.value)} : t))} className="w-full h-1 accent-white" />
              </div>
            </div>

            {idx === tracks.length - 1 && !track.url && (
              <button
                onClick={() => (isRecording || isCountingIn) ? handleStop() : startSession()}
                className={`w-full py-10 rounded-2xl text-2xl font-black uppercase transition-all ${
                  isCountingIn ? 'bg-orange-500 text-white animate-pulse' :
                  isRecording ? 'bg-white text-black animate-pulse' : 'bg-yellow-400 text-black'
                }`}
              >
                {isCountingIn ? "CONTAGEM..." : isRecording ? "PARAR ■" : "GRAVAR ●"}
              </button>
            )}
          </div>
        ))}

        {tracks.every(t => t.url) && tracks.length < 4 && (
          <button 
            onClick={() => setTracks([...tracks, { id: (tracks.length + 1).toString(), url: null, label: `Camada ${tracks.length + 1}`, volume: 1, pan: 0 }])}
            className="w-full py-6 border-4 border-dashed border-zinc-800 rounded-3xl text-zinc-600 font-bold uppercase hover:border-yellow-400 hover:text-yellow-400 transition-all"
          >
            + Próxima Camada
          </button>
        )}
      </section>

      {/* Footer Fixo de Transporte */}
      <footer className="fixed bottom-0 left-0 w-full bg-zinc-950 p-4 border-t border-zinc-800 flex justify-center gap-6">
        <button onClick={isPlayingAll ? handleStop : playAllTracks} className="text-xs font-black uppercase tracking-widest text-emerald-500">
          {isPlayingAll ? "Parar Playback" : "Ouvir Mixagem"}
        </button>
        <div className="h-4 w-px bg-zinc-800"></div>
        <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-zinc-600">BPM:</span>
            <input type="number" value={bpm} onChange={(e) => setBpm(parseInt(e.target.value))} className="bg-transparent border-b border-zinc-700 w-12 text-center text-xs font-bold outline-none" />
        </div>
      </footer>
    </main>
  );
}