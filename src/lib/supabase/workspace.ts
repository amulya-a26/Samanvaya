import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { supabaseAdmin } from "./admin";

const COOKIE_NAME = "samanvaya_workspace";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getOrCreateWorkspace() {
  const cookieStore = await cookies();
  const existingToken = cookieStore.get(COOKIE_NAME)?.value;

  if (existingToken && /^[a-f0-9]{64}$/.test(existingToken)) {
    const { data, error } = await supabaseAdmin
      .from("workspaces")
      .select("id")
      .eq("token_hash", hashToken(existingToken))
      .maybeSingle();

    if (error) {
      throw new Error(`Workspace lookup failed: ${error.message}`);
    }

    if (data?.id) {
      return { workspaceId: data.id, created: false };
    }
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);

  const { data, error } = await supabaseAdmin
    .from("workspaces")
    .insert({ token_hash: tokenHash })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(
      `Workspace creation failed: ${error?.message ?? "No workspace returned"}`
    );
  }

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });

  return { workspaceId: data.id, created: true };
}
