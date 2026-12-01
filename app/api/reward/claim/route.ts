import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";
import { buildPostPath } from "../../../../lib/postUrl";

import { launchRewardEnded } from "../../../../lib/launchRewardStatus";

const LAUNCH_REWARD_CLAIM_EMAIL = "hello@neonadri.net";

function buildRewardClaimMailto({
  username,
  postUrl,
  claimId,
}: {
  username: string;
  postUrl: string;
  claimId: number;
}) {
  const subject = "Neonadri $10 Launch Reward Claim";
  const body = [
    "Hi Neonadri,",
    "",
    "I posted my first meetup and would like to claim my $10 Launch Reward.",
    "",
    `Claim ID: ${claimId}`,
    `Username: ${username}`,
    `Post URL: ${postUrl}`,
    "",
    "Optional - We'd love to hear what you think about Neonadri.",
    "What did you like, find confusing, or think we could improve?",
    "",
    "Feedback:",
  ].join("\n");

  return `mailto:${LAUNCH_REWARD_CLAIM_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function POST(req: Request) {
  if (launchRewardEnded()) return NextResponse.json({ error: "The $10 Launch Reward ended on November 30, 2026.", reason: "ended" }, { status: 410 });
  try {
    const supabase = await createClient();
    const body = await req.json();
    const postId = Number(body?.postId);

    if (!Number.isFinite(postId)) {
      return NextResponse.json({ error: "Missing meetup." }, { status: 400 });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: claimRows, error: claimError } = await supabase.rpc(
      "reserve_launch_reward_claim",
      {
        input_post_id: postId,
        input_claim_email: user.email || null,
      }
    );

    const claim = Array.isArray(claimRows) ? claimRows[0] : claimRows;

    if (claimError || !claim) {
      console.error("Launch reward claim failed", claimError);
      return NextResponse.json(
        { error: "Could not claim this Launch Reward right now." },
        { status: 500 }
      );
    }

    if (!claim.accepted) {
      const status = claim.reason === "full" ? 409 : 400;
      const error =
        claim.reason === "full"
          ? "All 100 Launch Reward spots are currently claimed. You can still post meetups, but this $10 Launch Reward is no longer accepting new campaign participants."
          : "This meetup is not eligible for a Launch Reward claim.";

      return NextResponse.json(
        {
          error,
          reason: claim.reason,
          activeClaimCount: claim.active_claim_count,
          maxClaims: claim.max_claims,
          isFull: claim.reason === "full",
        },
        { status }
      );
    }

    let claimPostId = postId;

    if (claim.reason === "already_reserved" && claim.claim_id) {
      const { data: existingClaim } = await supabase
        .from("launch_reward_claims")
        .select("post_id")
        .eq("id", Number(claim.claim_id))
        .eq("user_id", user.id)
        .maybeSingle();

      if (existingClaim?.post_id) {
        claimPostId = Number(existingClaim.post_id);
      }
    }

    const [{ data: post }, { data: profile }] = await Promise.all([
      supabase
        .from("posts")
        .select("id, meeting_purpose, place_name, location")
        .eq("id", claimPostId)
        .single(),
      supabase
        .from("profiles")
        .select("display_name, username")
        .eq("id", user.id)
        .single(),
    ]);

    const origin = (process.env.APP_BASE_URL || new URL(req.url).origin).replace(/\/+$/, "");
    const postPath = post
      ? buildPostPath(post.id, post.meeting_purpose, post.place_name || post.location)
      : `/posts/${claimPostId}`;
    const username =
      profile?.display_name?.trim() ||
      (profile?.username?.trim() ? `@${profile.username.trim()}` : "") ||
      user.email ||
      "Unknown";

    const mailto = buildRewardClaimMailto({
      username,
      postUrl: `${origin}${postPath}`,
      claimId: Number(claim.claim_id),
    });

    return NextResponse.json(
      {
        accepted: true,
        reason: claim.reason,
        mailto,
        activeClaimCount: claim.active_claim_count,
        maxClaims: claim.max_claims,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Launch reward claim route unexpected error", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}