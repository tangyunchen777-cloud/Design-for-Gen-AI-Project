"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { voteForGeneration, type VoteState } from "@/app/studio/actions";

function VoteButton({ value, count, active }: { value: -1 | 1; count: number; active: boolean }) {
  const { pending, data } = useFormStatus();
  const saving = pending && data?.get("vote") === String(value);
  const label = value === 1 ? (active ? "Upvoted" : "Upvote") : (active ? "Downvoted" : "Downvote");
  return <button type="submit" name="vote" value={value} disabled={pending} aria-pressed={active}
    aria-label={`${label}: ${count}${active ? ". Click to remove your vote" : ""}`}
    className={`rounded-full border px-3 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${active ? (value === 1 ? "border-teal-900 bg-teal-900 text-white" : "border-rose-800 bg-rose-800 text-white") : "border-stone-300 bg-white hover:border-teal-700"} disabled:cursor-wait disabled:opacity-60`}>
    {value === 1 ? "▲" : "▼"} {saving ? "Saving…" : label} · {count}
  </button>;
}

function VoteFeedback({ state, myVote }: { state: VoteState; myVote: -1 | 1 | null }) {
  const { pending } = useFormStatus();
  const selection = myVote === 1 ? "You upvoted this caption." : myVote === -1 ? "You downvoted this caption." : "Choose your vote.";
  return <>
    <p role="status" aria-live="polite" aria-atomic="true" className="mt-2 text-xs text-stone-600">
      {pending ? "Saving your vote…" : state.error ? "Vote not saved. Please try again." : state.success || selection}
    </p>
    {!pending && state.error && <p role="alert" className="mt-2 text-xs text-red-700">{state.error}</p>}
    {myVote !== null && <p className="mt-1 text-xs text-stone-500">Click your selected vote again to undo.</p>}
  </>;
}

export function VoteControls({ generationId, upvotes, downvotes, myVote }: {
  generationId: string;
  upvotes: number;
  downvotes: number;
  myVote: -1 | 1 | null;
}) {
  const [state, submitVote] = useActionState(voteForGeneration.bind(null, generationId), {} as VoteState);
  return <form action={submitVote}>
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Rate this caption">
      <VoteButton value={1} count={upvotes} active={myVote === 1} />
      <VoteButton value={-1} count={downvotes} active={myVote === -1} />
    </div>
    <VoteFeedback state={state} myVote={myVote} />
  </form>;
}
