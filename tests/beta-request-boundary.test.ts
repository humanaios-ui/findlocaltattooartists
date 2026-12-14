import { describe, expect, it } from "vitest";
import { betaOrigin, marketplaceRequestMode, verifyHostedBeta } from "../staging/s1-e3/request-boundary";

describe("beta request boundary", () => {
  const signup = new Request(betaOrigin + "/artist/signup");
  const alternate = new Request("https://public.invalid/artist/signup");

  it("keeps hosted beta, the local harness, and the standard app separate", () => {
    expect(marketplaceRequestMode(signup, undefined, undefined)).toBe("closed");
    expect(marketplaceRequestMode(signup, "1", undefined)).toBe("local");
    expect(marketplaceRequestMode(signup, undefined, "1")).toBe("hosted");
    expect(marketplaceRequestMode(signup, "1", "1")).toBe("closed");
    expect(marketplaceRequestMode(alternate, undefined, "1")).toBe("closed");
    expect(marketplaceRequestMode(alternate, undefined, undefined)).toBe("standard");
  });

  it("requires a valid Access assertion for the exact hosted beta origin", async () => {
    const key = await crypto.subtle.generateKey({
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    }, true, ["sign", "verify"]);
    const issuer = "https://test.cloudflareaccess.com";
    const audience = "beta";
    const env = {
      FLTA_BETA_ACCESS_ISSUER: issuer,
      FLTA_BETA_ACCESS_AUD: audience,
      FLTA_BETA_ACCESS_EMAILS: '["one@example.invalid","two@example.invalid"]',
    };
    const claims = { iss: issuer, aud: [audience], exp: Math.floor(Date.now() / 1000) + 600, sub: "fixture", email: "one@example.invalid" };
    const jwk = { ...await crypto.subtle.exportKey("jwk", key.publicKey), kid: "fixture" };
    const certs = async () => Response.json({ keys: [jwk] });
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    async function request(payload: typeof claims, origin = betaOrigin) {
      const data = encode({ alg: "RS256", kid: jwk.kid }) + "." + encode(payload);
      const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key.privateKey, new TextEncoder().encode(data));
      return new Request(origin + "/artist/signup", {
        headers: { "cf-access-jwt-assertion": data + "." + Buffer.from(signature).toString("base64url") },
      });
    }
    expect(await verifyHostedBeta(await request(claims), env, certs)).toBe(true);
    expect(await verifyHostedBeta(signup, env, certs)).toBe(false);
    expect(await verifyHostedBeta(await request({ ...claims, aud: ["other"] }), env, certs)).toBe(false);
    expect(await verifyHostedBeta(await request({ ...claims, exp: 0 }), env, certs)).toBe(false);
    expect(await verifyHostedBeta(await request({ ...claims, email: "third@example.invalid" }), env, certs)).toBe(false);
    expect(await verifyHostedBeta(await request(claims, new URL(alternate.url).origin), env, certs)).toBe(false);
  });
});
