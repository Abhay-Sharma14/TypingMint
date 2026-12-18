export async function certificateBadge(request,env){
 const id=/^\/api\/badge\/([a-f0-9]{32})\/?$/.exec(new URL(request.url).pathname)?.[1];
 if(!id||request.method!=='GET'||!env.CERT_DB)return new Response('Not found',{status:404});
 const row=await env.CERT_DB.prepare("SELECT wpm,accuracy FROM certificate_attempts WHERE certificate_id=? AND environment='live' AND status='issued'").bind(id).first();
 if(!row||!Number.isFinite(row.wpm)||!Number.isFinite(row.accuracy))return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="340" height="30" role="img" aria-label="TypingMint Verified"><rect width="340" height="30" rx="7" fill="#047857"/><path d="M10 7l8-3 8 3v8c0 5-8 10-8 10s-8-5-8-10z" fill="#a7f3d0"/><path d="m14 14 3 3 6-7" stroke="#047857" stroke-width="2" fill="none"/><text x="35" y="20" fill="#fff" font-family="Arial,sans-serif" font-size="13">TypingMint Verified | '+row.wpm+' WPM • '+row.accuracy+'% Acc</text></svg>';
 return new Response(svg,{headers:{'Content-Type':'image/svg+xml','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}});
}
