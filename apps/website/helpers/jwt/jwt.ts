import { TimeSpan } from "oslo";
import { createJWT, validateJWT } from "oslo/jwt";
import { SESSION_SECONDS } from "@/constants/auth";
import { requireEnv } from "@/lib/env";

const secret = () => new TextEncoder().encode(requireEnv("JWT_SECRET"));

export const signJwt = (payload: object) =>
  createJWT("HS256", secret(), { ...payload }, { expiresIn: new TimeSpan(SESSION_SECONDS, "s") });

export const verifyJwt = (token: string) => validateJWT("HS256", secret(), token);
