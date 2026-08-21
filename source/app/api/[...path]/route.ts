import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const DEFAULT_BACKEND_ORIGIN = 'http://127.0.0.1:3121';

function getBackendApiBase(): string {
  const explicitApiBase = process.env.API_PROXY_TARGET?.trim();
  if (explicitApiBase) {
    return explicitApiBase.replace(/\/+$/, '');
  }

  const backendOrigin = process.env.BACKEND_ORIGIN?.trim() || DEFAULT_BACKEND_ORIGIN;
  return `${backendOrigin.replace(/\/+$/, '')}/api`;
}

function buildTargetUrl(req: NextRequest, path: string[]): string {
  const targetBase = getBackendApiBase();
  const joinedPath = path.map(encodeURIComponent).join('/');
  const search = req.nextUrl.search || '';
  return `${targetBase}/${joinedPath}${search}`;
}

function copyRequestHeaders(req: NextRequest): Headers {
  const headers = new Headers(req.headers);
  headers.delete('host');
  headers.delete('content-length');
  // Node fetch rejects streamed multipart bodies when Expect: 100-continue is forwarded.
  headers.delete('expect');
  headers.delete('Expect');
  headers.set('x-tenant-host', req.headers.get('x-tenant-host') || req.headers.get('host') || req.nextUrl.host);
  return headers;
}

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  const { path } = await ctx.params;
  const targetUrl = buildTargetUrl(req, path);
  const method = req.method.toUpperCase();
  const headers = copyRequestHeaders(req);
  const hasBody = method !== 'GET' && method !== 'HEAD';

  try {
    const contentType = req.headers.get('content-type') || '';
    const isMultipart = contentType.includes('multipart/form-data');
    const init: RequestInit & { duplex?: 'half' } = {
      method,
      headers,
      redirect: 'manual',
      ...(method === 'GET' ? {} : { cache: 'no-store' as RequestCache }),
    };
    if (hasBody) {
      if (isMultipart) {
        const buffer = await req.arrayBuffer();
        init.body = buffer;
      } else if (req.body) {
        init.body = req.body;
        init.duplex = 'half';
      }
    }

    const upstream = await fetch(targetUrl, init);

    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.delete('content-encoding');
    responseHeaders.delete('content-length');

    return new NextResponse(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('API proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Upstream API unavailable' },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx);
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx);
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx);
}

export async function OPTIONS(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx);
}

export async function HEAD(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx);
}
