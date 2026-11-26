import handler from "vinext/server/fetch-handler";

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    const legacy = /^\/(index|about|contact|product|products|projects)\.html$/.exec(url.pathname);
    if (legacy && ["GET","HEAD"].includes(request.method)) {
      const page = legacy[1], params = url.searchParams;
      let target = params.get("lang") === "en" ? "/en/" : "/";
      params.delete("lang");
      if (page === "product") {
        target += "products/" + encodeURIComponent(params.get("id") || "creamy-senbei-sofa") + "/";
        params.delete("id");
      } else if (page !== "index") {
        target += page + "/";
      }
      return new Response(null,{status:308,headers:{Location:target + (params.size ? "?" + params : "")}});
    }
    return handler.fetch(request, env, ctx);
  },
};
