/**
 * BikkuFinder relay — Deno-native HTTP server (Deno.serve).
 *
 * Fetches BIC Camera's search results page on the caller's behalf and
 * returns it decoded to proper text. BIC Camera serves this page as
 * Shift_JIS (Windows-31J), not UTF-8 — Deno's TextDecoder implements the
 * full WHATWG encoding spec, so "shift_jis" is decoded natively; no extra
 * library needed here (unlike Cloudflare Workers, whose built-in
 * TextDecoder is UTF-8 only).
 *
 * GET /?q={keyword}
 */

const BIC_SEARCH_URL = "https://www.biccamera.com/bc/category/";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

async function handleSearch(request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q");

  if (!q || !q.trim()) {
    return new Response(
      JSON.stringify({ error: "Missing required query parameter: q" }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() } },
    );
  }

  const targetUrl = `${BIC_SEARCH_URL}?q=${encodeURIComponent(q)}`;

  let bicResponse;
  try {
    bicResponse = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Failed to reach biccamera.com", detail: String(err) }),
      { status: 502, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() } },
    );
  }

  const buffer = await bicResponse.arrayBuffer();
  const html = new TextDecoder("shift_jis").decode(buffer);

  return new Response(html, {
    status: bicResponse.status,
    headers: { "Content-Type": "text/html; charset=utf-8", ...corsHeaders() },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders() });
  }

  if (request.method === "GET") {
    return handleSearch(request);
  }

  return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() },
  });
});
