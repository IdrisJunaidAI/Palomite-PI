declare namespace Cloudflare {
  interface Env {
    PALOMITE_OWNER_EMAIL?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
