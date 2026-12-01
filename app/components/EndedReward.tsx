import Link from "next/link";
export default function EndedReward({ amount, rules }: { amount: string; rules: string }) {
  return <main className="min-h-screen bg-white px-5 py-12 text-[#111111]"><div className="mx-auto max-w-3xl">
    <p className="text-sm font-bold uppercase tracking-widest">Campaign ended</p>
    <h1 className="mt-5 text-4xl font-black">{amount} Reward has ended</h1>
    <p className="mt-6 text-lg leading-8">This campaign ended on November 30, 2026 at 11:59 p.m. Pacific Time. New reward claims are no longer accepted.</p>
    <p className="mt-4 leading-7">Claims submitted during the campaign remain subject to the Official Rules and eligibility review. For questions about an existing claim, contact hello@neonadri.net.</p>
    <div className="mt-8 flex flex-wrap gap-4"><Link href="/write" className="rounded-lg border border-black px-5 py-3 font-bold">Post a Meetup</Link><Link href="/dashboard" className="rounded-lg border px-5 py-3">My Dashboard</Link><Link href={rules} className="rounded-lg border px-5 py-3">Official Rules</Link></div>
  </div></main>;
}
