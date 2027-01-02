import { consentBackend } from "@/lib/consent-backend";

const handle = (request: Request) => consentBackend().handler(request);

export { handle as GET, handle as OPTIONS, handle as PATCH, handle as POST, handle as PUT };
