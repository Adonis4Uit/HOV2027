"use client";
/** The voice at the live table: straight from one device to the other (WebRTC), only when both want it, never recorded. Some mobile networks do not let it through: then one goes on writing. */
import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveMsg } from "./live";

export type VoiceState = "off" | "wait" | "asked" | "link" | "on" | "bad" | "mic";
type Sig = { sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit };
export const canTalk = () => typeof RTCPeerConnection !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

export function useVoice(lead: boolean, send: (m: LiveMsg) => void, ear: React.RefObject<((m: LiveMsg) => void) | null>) {
  const [s, setS] = useState<VoiceState>("off"), [mute, setMute] = useState(false), pc = useRef<RTCPeerConnection | null>(null), mic = useRef<MediaStream | null>(null), snd = useRef<HTMLAudioElement | null>(null), me = useRef(false), you = useRef(false), wait = useRef<RTCIceCandidateInit[]>([]), slow = useRef(0);
  const drop = useCallback(() => { window.clearTimeout(slow.current); pc.current?.close(); pc.current = null; wait.current = []; if (snd.current) { snd.current.srcObject = null; snd.current = null; } }, []);
  const open = useCallback(() => {
    drop(); const p = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] }); pc.current = p; setS("link");
    mic.current?.getTracks().forEach((x) => p.addTrack(x, mic.current!));
    p.onicecandidate = (e) => { if (e.candidate) send({ k: "rtc", d: { ice: e.candidate.toJSON() } satisfies Sig }); };
    p.ontrack = (e) => { const a = snd.current ?? new Audio(); snd.current = a; a.autoplay = true; a.srcObject = e.streams[0] ?? new MediaStream([e.track]); void a.play().catch(() => undefined); };
    p.onconnectionstatechange = () => { if (p.connectionState === "connected") { window.clearTimeout(slow.current); setS("on"); } if (p.connectionState === "failed") setS("bad"); };
    slow.current = window.setTimeout(() => { if (p.connectionState !== "connected") setS("bad"); }, 20_000);
    return p;
  }, [drop, send]);
  const call = useCallback(async () => { const p = open(), o = await p.createOffer(); await p.setLocalDescription(o); send({ k: "rtc", d: { sdp: o } satisfies Sig }); }, [open, send]);
  const stop = useCallback((tell = true) => { drop(); mic.current?.getTracks().forEach((x) => x.stop()); mic.current = null; me.current = false; setMute(false); setS(you.current ? "asked" : "off"); if (tell) send({ k: "voice", on: false }); }, [drop, send]);
  const start = useCallback(async () => {
    try { mic.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { setS("mic"); return; }
    me.current = true; setS("wait"); send({ k: "voice", on: true }); if (you.current && lead) await call();
  }, [call, lead, send]);
  useEffect(() => {
    ear.current = (m) => {
      if (m.k === "voice") {
        const was = you.current; you.current = m.on;
        if (!m.on) { drop(); setS(me.current ? "wait" : "off"); return; }
        if (!me.current) { setS("asked"); return; }
        if (!m.echo) send({ k: "voice", on: true, echo: true }); if (lead && (!was || !pc.current)) void call();
      }
      if (m.k === "rtc" && me.current) void (async () => {
        const d = m.d as Sig;
        try {
          if (d.sdp?.type === "offer") { const p = open(); await p.setRemoteDescription(d.sdp); for (const x of wait.current.splice(0)) await p.addIceCandidate(x); const a = await p.createAnswer(); await p.setLocalDescription(a); send({ k: "rtc", d: { sdp: a } satisfies Sig }); }
          else if (d.sdp && pc.current) { await pc.current.setRemoteDescription(d.sdp); for (const x of wait.current.splice(0)) await pc.current.addIceCandidate(x); }
          else if (d.ice) { if (pc.current?.remoteDescription) await pc.current.addIceCandidate(d.ice); else wait.current.push(d.ice); }
        } catch { setS("bad"); }
      })();
    };
    return () => { ear.current = null; };
  }, [ear, lead, call, open, drop, send]);
  useEffect(() => () => { drop(); mic.current?.getTracks().forEach((x) => x.stop()); }, [drop]);
  const hush = useCallback(() => { const on = !mute; mic.current?.getAudioTracks().forEach((x) => { x.enabled = !on; }); setMute(on); }, [mute]);
  return { s, mute, start, stop, hush };
}
