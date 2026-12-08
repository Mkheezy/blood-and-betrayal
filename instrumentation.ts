import type { Instrumentation } from "next";
// Vercel and other runtimes collect stderr. Exclude query strings, cookies and document contents.
export const onRequestError: Instrumentation.onRequestError = (
  error,
  _request,
  context,
) => {
  console.error(
    JSON.stringify({
      event: "exhibition_request_error",
      digest:
        error instanceof Error && "digest" in error
          ? String(error.digest)
          : undefined,
      route: context.routePath,
      kind: context.routeType,
    }),
  );
};
