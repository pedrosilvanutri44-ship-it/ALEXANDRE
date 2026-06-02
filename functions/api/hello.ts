export const onRequest = async (context) => {
  return new Response(JSON.stringify({
    message: "Olá da API Cloudflare!",
    timestamp: new Date().toISOString(),
    env: context.env.NODE_VERSION
  }), {
    headers: { "Content-Type": "application/json" }
  });
};
