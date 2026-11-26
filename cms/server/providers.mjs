async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    redirect: "error",
    signal: AbortSignal.timeout(5500),
  });
  if (!response.ok) throw new Error("Provider reading unavailable");
  return response.json();
}
function authorization(key, secret) {
  return "Basic " + btoa(key + ":" + secret);
}
function measured(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export async function providerReadings(env, previous = {}, now = Date.now()) {
  const result = {};
  async function read(id, enabled, get) {
    if (!enabled) return;
    try {
      result[id] = await get();
    } catch {
      result[id] = {
        ...previous[id],
        source: previous[id]?.readAt ? "Last successful provider reading" : "Provider unavailable",
      };
    }
  }
  await Promise.all([
    read(
      "cloudinary",
      env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
      async () => {
        const data = await fetchJson(
          "https://api.cloudinary.com/v1_1/" + encodeURIComponent(env.CLOUDINARY_CLOUD_NAME) + "/usage",
          {
            headers: { Authorization: authorization(env.CLOUDINARY_API_KEY, env.CLOUDINARY_API_SECRET) },
          },
        );
        if (!measured(data.credits?.usage)) throw new Error("No credit reading");
        return {
          source: "Cloudinary Admin API",
          used: data.credits.usage,
          allowance: measured(data.credits.limit) ? data.credits.limit : null,
          readAt: now,
          period: data.last_updated || null,
        };
      },
    ),
    read(
      "mongodb",
      env.ATLAS_CLIENT_ID &&
        env.ATLAS_CLIENT_SECRET &&
        env.ATLAS_GROUP_ID &&
        env.ATLAS_PROCESS_ID &&
        env.ATLAS_DATABASE,
      async () => {
        const token = await fetchJson("https://cloud.mongodb.com/api/oauth/token", {
          method: "POST",
          headers: {
            Authorization: authorization(env.ATLAS_CLIENT_ID, env.ATLAS_CLIENT_SECRET),
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: "grant_type=client_credentials",
        });
        if (!token.access_token) throw new Error("No access token");
        const path = [
          env.ATLAS_GROUP_ID,
          "processes",
          env.ATLAS_PROCESS_ID,
          "databases",
          env.ATLAS_DATABASE,
          "measurements",
        ]
          .map(encodeURIComponent)
          .join("/");
        const data = await fetchJson(
          "https://cloud.mongodb.com/api/atlas/v2/groups/" +
            path +
            "?granularity=PT5M&period=PT1H&m=DATABASE_STORAGE_SIZE",
          {
            headers: {
              Authorization: "Bearer " + token.access_token,
              Accept: "application/vnd.atlas.2024-08-05+json",
            },
          },
        );
        const last = data.measurements
          ?.find((m) => m.name === "DATABASE_STORAGE_SIZE")
          ?.dataPoints?.filter((p) => measured(p.value))
          .at(-1);
        if (!last) throw new Error("No storage reading");
        return {
          source: "MongoDB Atlas",
          used: last.value,
          allowance: null,
          readAt: Date.parse(last.timestamp) || now,
          period: "1 hour",
        };
      },
    ),
  ]);
  return result;
}
