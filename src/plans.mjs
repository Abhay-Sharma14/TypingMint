// Shared by the static pages, browser and Worker.
export const PILOT_BATCH_LIMIT=2;
export const PILOT_INVITE_LIMIT=25;
export const pilotAllowance=`${PILOT_BATCH_LIMIT} batches &amp; ${PILOT_INVITE_LIMIT} candidate invitations`;

export const PRO_MONTHLY_INVITE_LIMIT=1000;
export const proAllowance=PRO_MONTHLY_INVITE_LIMIT.toLocaleString('en-US')+' invitations/month';
// Links, CSV, presets and configured thresholds are available in both plans.
export const proUpgradeSummary=`unlimited batches, up to ${proAllowance}, and priority support/onboarding`;
export function utcMonthWindow(now=Date.now()){
 const date=new Date(now),year=date.getUTCFullYear(),month=date.getUTCMonth();
 return [Date.UTC(year,month,1),Date.UTC(year,month+1,1)];
}
