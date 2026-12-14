import { NextResponse } from 'next/server'

export async function GET() {
  return new NextResponse(
    '<!doctype html><html><body><p>Blocked frame test</p></body></html>',
    {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "frame-ancestors 'none'",
      },
    }
  )
}
