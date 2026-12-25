import {codeAPI} from './dev-api.mjs';
import {certificateBadge} from './badge.mjs';
import {monetizationAPI} from './monetize-api.mjs';
import {practiceAccountAPI} from './practice-account-api.mjs';
import {certificateAPI} from './certificate-api.mjs';
export default {async fetch(request,env){const url=new URL(request.url);
// Fail closed for sandbox commerce on the public production domain. Keep staging testable.
if(['typingmint.com','www.typingmint.com'].includes(url.hostname)&&env.CERTIFICATE_MODE==='test')env={...env,CERTIFICATE_MODE:'disabled'};
if(url.pathname.startsWith('/api/code/'))return codeAPI(request,env);
if(url.pathname.startsWith('/api/badge/'))return certificateBadge(request,env);if(url.pathname.startsWith('/api/growth/'))return monetizationAPI(request,env);if(url.pathname.startsWith('/api/account/'))return practiceAccountAPI(request,env);if(url.pathname.startsWith('/api/certificates/'))return certificateAPI(request,env);if(url.pathname==='/api/country'){if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});const raw=request.cf?.country;const country=typeof raw==='string'&&/^[A-Z]{2}$/.test(raw)&&!['XX','T1'].includes(raw)?raw:null;return Response.json({country},{headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}})}const route=/^\/(challenge|invite|verify)\/[^/]+\/?$/.exec(url.pathname);if(route){url.pathname={challenge:'/typing-challenge/',invite:'/assessment/',verify:'/verify/'}[route[1]];return env.ASSETS.fetch(new Request(url,request));}return env.ASSETS.fetch(request)}};
