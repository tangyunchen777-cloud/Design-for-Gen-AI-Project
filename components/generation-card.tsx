import Link from "next/link";
import type { Generation } from "@/lib/generations";
import { VoteControls } from "@/components/vote-controls";

export function GenerationCard({ generation, signedIn, rank, loginHref = "/login?next=%2Ffeed" }: { generation: Generation; signedIn: boolean; rank?: number; loginHref?: string }) {
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(generation.created_at));
  const hasDirection = generation.scene !== "Uploaded image with no additional direction.";
  const vibe = generation.style === "witty" ? "bg-lime-200 text-teal-950" : generation.style === "deadpan" ? "bg-sky-100 text-sky-950" : "bg-rose-100 text-rose-950";
  return <article className="flex h-full flex-col rounded-3xl border border-stone-200 bg-white p-6 shadow-[4px_4px_0_#e7e5e4] transition hover:-translate-y-1 hover:shadow-[7px_7px_0_#d6d3d1]">
    {rank !== undefined && <p className="mb-4 text-sm font-bold text-teal-800" aria-label={`Collection rank ${rank}`}>#{rank} in this collection</p>}
    {generation.image_url && <>
      {/* Supabase serves the original public upload; its dimensions vary by user. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={generation.image_url} alt={hasDirection ? `User-uploaded photo: ${generation.scene}` : "User-uploaded photo submitted for an AI caption"} className="mb-6 aspect-[4/3] w-full rounded-2xl bg-stone-100 object-cover" />
    </>}
    <div className="flex items-center justify-between gap-3 text-xs font-medium uppercase tracking-wider text-stone-500"><span className={`-rotate-2 rounded-full px-3 py-1 font-bold ${vibe}`}>{generation.style} vibe</span><span>{date}</span></div>
    <blockquote className="mt-6 text-2xl font-semibold leading-snug tracking-tight">“{generation.caption}”</blockquote>
    {hasDirection && <p className="mt-5 text-sm leading-6 text-stone-600"><span className="font-medium text-stone-900">{generation.image_url ? "Creator’s direction:" : "The scene:"}</span> {generation.scene}</p>}
    <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-stone-200 pt-6">
      {signedIn ? <VoteControls generationId={generation.id} upvotes={generation.upvotes} downvotes={generation.downvotes} myVote={generation.my_vote} /> : <Link href={loginHref} className="text-sm font-medium text-teal-800 hover:underline">Sign in to vote →</Link>}
      <p className="text-right text-xs text-stone-400">Laugh score<br /><span className="text-lg font-semibold text-stone-700">{generation.score}</span></p>
    </div>
  </article>;
}
