// Browsers must preflight cross origin requests bearing this header.
export function guardWrite(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  if (request.headers.get('x-palomite-request') !== 'workspace' ||
      (site && site !== 'same-origin') ||
      (origin && origin !== new URL(request.url).origin)) {
    return Response.json({error:'Reopen the workspace before saving.'},{status:403});
  }
}
