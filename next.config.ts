import type { NextConfig } from "next";

const config: NextConfig = {
  // libsql ships native bindings, so it must not be bundled.
  serverExternalPackages: ["@libsql/client"],
  // The demo stores are read from disk at request time.
  outputFileTracingIncludes: { "/api/scan": ["./fixtures/**"] },
};

export default config;
