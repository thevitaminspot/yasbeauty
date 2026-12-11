import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { isAuthEnabled } from "@/lib/auth-config";

type ProxyHandler = (
  req: NextRequest,
  event: NextFetchEvent,
) => Response | Promise<Response>;

let clerkHandler: ProxyHandler | null = null;

function isDevBypass(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.ALLOW_DEV_ADMIN_BYPASS !== "false"
  );
}

async function getClerkHandler(): Promise<ProxyHandler> {
  if (clerkHandler) return clerkHandler;

  const { clerkMiddleware, createRouteMatcher } = await import(
    "@clerk/nextjs/server"
  );

  const isAdminApi = createRouteMatcher(["/api/admin(.*)", "/api/mail(.*)"]);
  const isProtectedPage = createRouteMatcher([
    "/admin(.*)",
    "/mail(.*)",
    "/account(.*)",
  ]);

  clerkHandler = clerkMiddleware(async (auth, req) => {
    if (isAdminApi(req)) {
      const { userId } = await auth();
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      return;
    }

    if (isProtectedPage(req)) {
      await auth.protect();
    }
  }) as ProxyHandler;

  return clerkHandler;
}

export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  if (!isAuthEnabled()) {
    if (
      (req.nextUrl.pathname.startsWith("/api/admin") ||
        req.nextUrl.pathname.startsWith("/api/mail")) &&
      !isDevBypass()
    ) {
      return NextResponse.json(
        { error: "Admin authentication is not configured." },
        { status: 403 },
      );
    }
    return NextResponse.next();
  }

  const handler = await getClerkHandler();
  return handler(req, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
