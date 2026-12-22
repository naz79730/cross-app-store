// REST API of the electronics accessories store (Supabase Edge Function "api").
import { createClient } from "npm:@supabase/supabase-js@2";

const PARTNER_API = Deno.env.get("PARTNER_API_URL") ??
  "https://lfzlxithtkpqsariqdev.supabase.co/functions/v1/api";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const toProduct = (row: any) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  price: Number(row.price),
  category: row.category,
  updatedAt: row.updated_at,
});

// Returns the cleaned product, or a message describing what is wrong.
function validate(body: any): { value?: Record<string, unknown>; error?: string } {
  if (!body || typeof body !== "object") return { error: "A JSON object is required" };
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  if (!name || name.length > 100) return { error: "name is required (at most 100 characters)" };
  if (typeof body.price !== "number" || !(body.price >= 0 && body.price < 1e8)) {
    return { error: "price must be a number, 0 or more" };
  }
  if (description.length > 500) return { error: "description is too long (500 characters)" };
  if (category.length > 50) return { error: "category is too long (50 characters)" };
  return { value: { name, description, category, price: body.price, updated_at: new Date().toISOString() } };
}

// Reads the partner's products through their REST API. Never fails the whole request.
async function external() {
  try {
    const response = await fetch(`${PARTNER_API}/products`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Partner answered ${response.status}`);
    const items = await response.json();
    if (!Array.isArray(items)) throw new Error("Unexpected answer");
    return json({ available: true, source: PARTNER_API, items });
  } catch (error) {
    console.error("External API unavailable:", error);
    return json({ available: false, source: PARTNER_API, items: [] });
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const path = new URL(req.url).pathname.replace(/^.*?\/api(?=\/|$)/, "").replace(/\/$/, "");
  if (path === "/external" && req.method === "GET") return external();

  const match = path.match(/^\/products(?:\/(\d{1,15}))?$/);
  if (!match) return json({ error: "Not found" }, 404);
  const id = match[1] ? Number(match[1]) : null;
  const table = () => db.from("products");

  let body: unknown = null;
  if (req.method === "POST" || req.method === "PUT") body = await req.json().catch(() => null);

  if (req.method === "GET" && id === null) {
    const { data, error } = await table().select("*").order("id");
    return error ? json({ error: "Database error" }, 500) : json(data.map(toProduct));
  }
  if (req.method === "POST" && id === null) {
    const { value, error: invalid } = validate(body);
    if (invalid) return json({ error: invalid }, 400);
    const { data, error } = await table().insert(value!).select().single();
    return error ? json({ error: "Database error" }, 500) : json(toProduct(data), 201);
  }
  if (id !== null && req.method === "GET") {
    const { data, error } = await table().select("*").eq("id", id).maybeSingle();
    if (error) return json({ error: "Database error" }, 500);
    return data ? json(toProduct(data)) : json({ error: "Product not found" }, 404);
  }
  if (id !== null && req.method === "PUT") {
    const { value, error: invalid } = validate(body);
    if (invalid) return json({ error: invalid }, 400);
    const { data, error } = await table().update(value!).eq("id", id).select().maybeSingle();
    if (error) return json({ error: "Database error" }, 500);
    return data ? json(toProduct(data)) : json({ error: "Product not found" }, 404);
  }
  if (id !== null && req.method === "DELETE") {
    const { data, error } = await table().delete().eq("id", id).select();
    if (error) return json({ error: "Database error" }, 500);
    return data.length
      ? new Response(null, { status: 204, headers: cors })
      : json({ error: "Product not found" }, 404);
  }
  return json({ error: "Method not allowed" }, 405);
});
