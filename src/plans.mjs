// Shared by the static pages, browser and Worker.
export const PILOT_BATCH_LIMIT=2;
export const PILOT_INVITE_LIMIT=25;
export const pilotAllowance=`${PILOT_BATCH_LIMIT} batches &amp; ${PILOT_INVITE_LIMIT} candidate invitations`;

export const PRO_MONTHLY_INVITE_LIMIT=1000;
export const proAllowance='1,000 invitations/month';
export function utcMonthWindow(now=Date.now()){
 const date=new Date(now),year=date.getUTCFullYear(),month=date.getUTCMonth();
 return [Date.UTC(year,month,1),Date.UTC(year,month+1,1)];
}
