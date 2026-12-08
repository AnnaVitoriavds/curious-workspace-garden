import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { actionSchema, messageSchema } from "./connections";
const idSchema = z.object({ matchId: z.string().uuid() });
export const loadConnections = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const [
      actions,
      matches,
      members,
      notifications,
      legacy,
      profile,
      opportunities,
      settings,
      usage,
      admin,
      unread,
    ] = await Promise.all([
      sb
        .from("connection_actions")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(150),
      sb
        .from("professional_matches")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      sb.from("match_members").select("*").eq("user_id", context.userId).limit(100),
      sb
        .from("connection_notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      sb
        .from("professional_interests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      sb
        .from("profiles")
        .select("id,name,title,skills,is_public,avatar_path")
        .eq("id", context.userId)
        .maybeSingle(),
      sb
        .from("opportunities")
        .select("id,title,category,status,skills")
        .eq("owner_id", context.userId)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(100),
      sb.from("match_settings").select("super_daily_limit").single(),
      sb
        .from("super_match_usage")
        .select("id", { count: "exact", head: true })
        .gte("created_at", new Date().toISOString().slice(0, 10) + "T00:00:00Z"),
      sb.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      sb
        .from("connection_notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null),
    ]);
    for (const r of [
      actions,
      matches,
      members,
      notifications,
      legacy,
      profile,
      opportunities,
      settings,
      usage,
      admin,
      unread,
    ])
      if (r.error) throw new Error("Não foi possível carregar suas conexões.");
    const ids = [
      ...new Set([
        ...(actions.data ?? []).flatMap((a) => [a.actor_id, a.target_id]),
        ...(matches.data ?? []).flatMap((m) => [m.user_a, m.user_b]),
        ...(notifications.data ?? []).map((n) => n.actor_id),
        ...(legacy.data ?? []).flatMap((a) => [a.user_id, a.target_id]),
      ]),
    ].filter((id) => id !== context.userId);
    const opIds = [
      ...new Set(
        [
          ...(actions.data ?? []).map((a) => a.opportunity_id),
          ...(matches.data ?? []).map((m) => m.opportunity_id),
        ].filter((id): id is string => id !== null),
      ),
    ];
    const [people, contexts] = await Promise.all([
      ids.length
        ? sb
            .from("profiles")
            .select("id,name,title,skills,bio,location,hourly_rate,available,avatar_path,service_intent")
            .in("id", ids)
        : Promise.resolve({ data: [], error: null }),
      opIds.length
        ? sb.from("opportunities").select("id,title,category,skills,owner_id").in("id", opIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (people.error || contexts.error)
      throw new Error("Não foi possível carregar os perfis das conexões.");
    return {
      actions: actions.data ?? [],
      matches: matches.data ?? [],
      members: members.data ?? [],
      notifications: notifications.data ?? [],
      legacy: legacy.data ?? [],
      profile: profile.data,
      opportunities: opportunities.data ?? [],
      people: people.data ?? [],
      contexts: contexts.data ?? [],
      superLimit: settings.data?.super_daily_limit ?? 0,
      superUsed: usage.count ?? 0,
      isAdmin: admin.data ?? false,
      unread: unread.count ?? 0,
    };
  });
export const performConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(actionSchema)
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("connect_professional", {
      _target: data.targetId,
      _mode: data.mode,
      _action: data.action,
      ...(data.opportunityId ? { _opportunity: data.opportunityId } : {}),
    });
    if (error) throw new Error(error.message);
    return z
      .object({
        actionId: z.string().uuid(),
        matchId: z.string().uuid().nullable(),
        newMatch: z.boolean(),
      })
      .parse(result);
  });
export const undoPass = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ actionId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("undo_connection_pass", {
      _action_id: data.actionId,
    });
    if (error) throw new Error("Não foi possível recuperar o perfil.");
    return { ok: true };
  });
export const loadChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ matchId: z.string().uuid(), before: z.number().int().positive().optional() }),
  )
  .handler(async ({ data, context }) => {
    const { data: match, error } = await context.supabase
      .from("professional_matches")
      .select("*")
      .eq("id", data.matchId)
      .maybeSingle();
    if (error || !match) throw new Error("Conversa não encontrada ou não autorizada.");
    let query = context.supabase
      .from("connection_messages")
      .select("*")
      .eq("match_id", data.matchId)
      .order("seq", { ascending: false })
      .limit(50);
    if (data.before) query = query.lt("seq", data.before);
    const [messages, members] = await Promise.all([
      query,
      context.supabase.from("match_members").select("*").eq("match_id", data.matchId),
    ]);
    if (messages.error || members.error) throw new Error("Não foi possível carregar as mensagens.");
    return {
      match,
      messages: (messages.data ?? []).reverse(),
      members: members.data ?? [],
      hasMore: (messages.data ?? []).length === 50,
    };
  });
export const sendMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(messageSchema)
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("send_protected_message", {
      _match: data.matchId,
      _content: data.content,
      _client_key: data.clientKey,
    });
    if (error) throw new Error(error.message);
    const r = (result ?? {}) as { blocked?: boolean; id?: string; reason?: string; level?: string; incidentId?: string };
    if (r.blocked)
      return { blocked: true as const, reason: r.reason ?? "", level: r.level ?? "", incidentId: r.incidentId ?? "" };
    return { blocked: false as const, id: r.id ?? "" };
  });
export const setMatchState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    idSchema.extend({
      archived: z.boolean().optional(),
      readSeq: z.number().int().min(0).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("set_connection_state", {
      _match: data.matchId,
      ...(data.archived !== undefined ? { _archived: data.archived } : {}),
      ...(data.readSeq !== undefined ? { _read_seq: data.readSeq } : {}),
    });
    if (error) throw new Error("Não foi possível atualizar a conversa.");
    return { ok: true };
  });
export const closeMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("close_connection", { _match: data.matchId });
    if (error) throw new Error("Não foi possível encerrar a conexão.");
    return { ok: true };
  });
export const configureMatches = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ limit: z.number().int().min(0).max(100) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("update_match_settings", { _limit: data.limit });
    if (error) throw new Error("Apenas administradores podem alterar esse limite.");
    return { ok: true };
  });
