"use client";

import { useEffect, useState } from "react";
import { Wand2, Loader2, AlertCircle } from "lucide-react";
import type { CandidateProfile } from "@/lib/candidate-profile";
import ProfileResult from "./ProfileResult";

type Status = "idle" | "loading" | "error" | "done";

interface Props {
  initialText?: string;
}

export default function ProfileBuilder({ initialText = "" }: Props) {
  const [text, setText] = useState(initialText);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [profile, setProfile] = useState<CandidateProfile | null>(null);

  useEffect(() => {
    if (initialText) {
      setText(initialText);
      setStatus("idle");
      setError("");
      setProfile(null);
    }
  }, [initialText]);

  const handleBuild = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setStatus("loading");
    setError("");
    setProfile(null);

    try {
      const res = await fetch("/api/build-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setStatus("error");
        return;
      }
      setProfile(data as CandidateProfile);
      setStatus("done");
    } catch {
      setError("Network error — please try again.");
      setStatus("error");
    }
  };

  const handleReset = () => {
    setStatus("idle");
    setError("");
    setProfile(null);
    setText("");
  };

  if (status === "done" && profile) {
    return <ProfileResult profile={profile} onReset={handleReset} />;
  }

  return (
    <div className="w-full flex flex-col gap-5">
      <div className="glass rounded-2xl p-1">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste raw CV text here…"
          rows={16}
          className="w-full bg-transparent rounded-xl p-4 text-sm text-slate-300 placeholder:text-slate-600 resize-none outline-none scrollbar-thin font-mono"
          disabled={status === "loading"}
        />
      </div>

      {status === "error" && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        onClick={handleBuild}
        disabled={!text.trim() || status === "loading"}
        className="
          flex items-center justify-center gap-2.5
          px-6 py-3.5 rounded-2xl font-semibold text-sm
          bg-green-500 text-black
          hover:bg-green-400 active:bg-green-600
          disabled:opacity-40 disabled:cursor-not-allowed
          transition-all duration-150
          cursor-pointer
        "
      >
        {status === "loading" ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Building profile…
          </>
        ) : (
          <>
            <Wand2 className="w-4 h-4" />
            Build Profile
          </>
        )}
      </button>
    </div>
  );
}
