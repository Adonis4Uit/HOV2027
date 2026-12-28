"use client";
/**
 * Voice and camera at the live table: straight from one device to the other (WebRTC), only when both want it, never recorded.
 * The camera (N100, 28/12/2026) is a second choice: a place for the picture is agreed together with the voice, so it can be opened and closed without a new call.
 * Some mobile networks do not let it through: then one goes on writing.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveMsg } from "./live";

export type VoiceState = "off" | "wait" | "asked" | "link" | "on" | "bad" | "mic";
type Sig = { sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit };
export const canTalk = () => typeof RTCPeerConnection !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
const touch = () => matchMedia("(pointer:coarse)").matches;
const SIZE = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } };

export function useVoice(lead: boolean, send: (m: LiveMsg) => void, ear: React.RefObject<((m: LiveMsg) => void) | null>) {
  const [s, setS] = useState<VoiceState>("off"), [mute, setMute] = useState(false), pc = useRef<RTCPeerConnection | null>(null), mic = useRef<MediaStream | null>(null), snd = useRef<HTMLAudioElement | null>(null), me = useRef(false), you = useRef(false), wait = useRef<RTCIceCandidateInit[]>([]), slow = useRef(0);
  const film = useRef<MediaStreamTrack | null>(null), eye = useRef<RTCRtpSender | null>(null), side = useRef<"user" | "environment">("user"), pick = useRef(0);
  /** My picture, the picture of the other person, whether hers is open, whether the camera refused, more than one camera, my picture as in a mirror. */
  const [near, setNear] = useState<MediaStream | null>(null), [far, setFar] = useState<MediaStream | null>(null), [seen, setSeen] = useState(false), [camBad, setCamBad] = useState(false), [many, setMany] = useState(false), [mirror, setMirror] = useState(true);
  const drop = useCallback(() => { window.clearTimeout(slow.current); pc.current?.close(); pc.current = null; eye.current = null; wait.current = []; setFar(null); if (snd.current) { snd.current.srcObject = null; snd.current = null; } }, []);
  const show = useCallback(async () => {
    const x = eye.current; if (!x) return; await x.replaceTrack(film.current).catch(() => undefined); if (!film.current) return;
    // A small square does not need more: the phone stays cool and the data are few.
    try { const p = x.getParameters(); if (p.encodings?.length) { p.encodings[0]!.maxBitrate = 600_000; await x.setParameters(p); } } catch { /* the browser decides */ }
  }, []);
  const open = useCallback((offer: boolean) => {
    drop(); const p = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] }); pc.current = p; setS("link");
    if (offer) { const a = mic.current?.getAudioTracks()[0]; p.addTransceiver(a ?? "audio", { direction: "sendrecv", ...(mic.current ? { streams: [mic.current] } : {}) }); eye.current = p.addTransceiver("video", { direction: "sendrecv" }).sender; void show(); }
    p.onicecandidate = (e) => { if (e.candidate) send({ k: "rtc", d: { ice: e.candidate.toJSON() } satisfies Sig }); };
    p.ontrack = (e) => { if (e.track.kind === "video") { setFar(new MediaStream([e.track])); return; } const a = snd.current ?? new Audio(); snd.current = a; a.autoplay = true; a.srcObject = new MediaStream([e.track]); void a.play().catch(() => undefined); };
    p.onconnectionstatechange = () => { if (p.connectionState === "connected") { window.clearTimeout(slow.current); setS("on"); send({ k: "cam", on: !!film.current }); } if (p.connectionState === "failed") setS("bad"); };
    slow.current = window.setTimeout(() => { if (p.connectionState !== "connected") setS("bad"); }, 20_000);
    return p;
  }, [drop, send, show]);
  const call = useCallback(async () => { const p = open(true), o = await p.createOffer(); await p.setLocalDescription(o); send({ k: "rtc", d: { sdp: o } satisfies Sig }); }, [open, send]);
  const dark = useCallback((tell = true) => { film.current?.stop(); film.current = null; setNear(null); void show(); if (tell) send({ k: "cam", on: false }); }, [send, show]);
  /** Opens my camera (or the other one of the same device). */
  const light = useCallback(async (next = false) => {
    setCamBad(false); let v: MediaTrackConstraints = SIZE;
    if (touch()) { if (next) side.current = side.current === "user" ? "environment" : "user"; v = { ...SIZE, facingMode: side.current }; }
    else if (next) { const l = (await navigator.mediaDevices.enumerateDevices()).filter((x) => x.kind === "videoinput"); pick.current = (pick.current + 1) % Math.max(1, l.length); if (l[pick.current]?.deviceId) v = { ...SIZE, deviceId: { exact: l[pick.current]!.deviceId } }; }
    // A phone does not open the second camera while the first is on.
    film.current?.stop(); film.current = null;
    try {
      const x = (await navigator.mediaDevices.getUserMedia({ video: v })).getVideoTracks()[0]!; film.current = x; x.onended = () => { if (film.current === x) dark(); };
      setMirror(!touch() || x.getSettings().facingMode !== "environment"); setNear(new MediaStream([x])); await show(); send({ k: "cam", on: true });
      void navigator.mediaDevices.enumerateDevices().then((l) => setMany(l.filter((y) => y.kind === "videoinput").length > 1), () => undefined); return true;
    } catch { setNear(null); await show(); send({ k: "cam", on: false }); setCamBad(true); return false; }
  }, [dark, send, show]);
  const stop = useCallback((tell = true) => { drop(); mic.current?.getTracks().forEach((x) => x.stop()); mic.current = null; if (film.current) dark(tell); me.current = false; setMute(false); setCamBad(false); setSeen(false); setS(you.current ? "asked" : "off"); if (tell) send({ k: "voice", on: false }); }, [drop, dark, send]);
  const start = useCallback(async (cam = false) => {
    try { mic.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { setS("mic"); return; }
    if (cam) await light(); me.current = true; setS("wait"); send({ k: "voice", on: true }); if (you.current && lead) await call();
  }, [call, lead, light, send]);
  useEffect(() => {
    ear.current = (m) => {
      if (m.k === "cam") setSeen(m.on);
      if (m.k === "voice") {
        const was = you.current; you.current = m.on;
        if (!m.on) { drop(); setSeen(false); setS(me.current ? "wait" : "off"); return; }
        if (!me.current) { setS("asked"); return; }
        if (!m.echo) send({ k: "voice", on: true, echo: true }); if (lead && (!was || !pc.current)) void call();
      }
      if (m.k === "rtc" && me.current) void (async () => {
        const d = m.d as Sig;
        try {
          if (d.sdp?.type === "offer") {
            const p = open(false); await p.setRemoteDescription(d.sdp);
            for (const x of p.getTransceivers()) { x.direction = "sendrecv"; if (x.receiver.track.kind === "video") { eye.current = x.sender; await show(); } else await x.sender.replaceTrack(mic.current?.getAudioTracks()[0] ?? null); }
            for (const x of wait.current.splice(0)) await p.addIceCandidate(x); const a = await p.createAnswer(); await p.setLocalDescription(a); send({ k: "rtc", d: { sdp: a } satisfies Sig });
          }
          else if (d.sdp && pc.current) { await pc.current.setRemoteDescription(d.sdp); for (const x of wait.current.splice(0)) await pc.current.addIceCandidate(x); }
          else if (d.ice) { if (pc.current?.remoteDescription) await pc.current.addIceCandidate(d.ice); else wait.current.push(d.ice); }
        } catch { setS("bad"); }
      })();
    };
    return () => { ear.current = null; };
  }, [ear, lead, call, open, drop, send, show]);
  useEffect(() => () => { drop(); mic.current?.getTracks().forEach((x) => x.stop()); film.current?.stop(); film.current = null; }, [drop]);
  const hush = useCallback(() => { const on = !mute; mic.current?.getAudioTracks().forEach((x) => { x.enabled = !on; }); setMute(on); }, [mute]);
  return { s, mute, start, stop, hush, near, far: seen ? far : null, camBad, many, mirror, light, dark };
}
