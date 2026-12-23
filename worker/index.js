// lee-yz.com Worker (포트폴리오). 프롬삐 블로그는 promppi/ 폴더의 별도 Worker(promppi.com)
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.lee-yz.com") {
      url.hostname = "lee-yz.com";
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
