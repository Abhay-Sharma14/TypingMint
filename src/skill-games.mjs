export const GAME_RULES=Object.freeze({race:{duration:60,goal:15,pace:30},meteor:{duration:60,lives:3,initialWindow:5000,minWindow:1800}});
export function meteorWindow(score){return Math.max(GAME_RULES.meteor.minWindow,GAME_RULES.meteor.initialWindow-Math.floor(score/3)*400)}
export function raceProgress(score){return Math.min(100,Math.max(0,score/GAME_RULES.race.goal*100))}
export function ghostProgress(elapsed){return Math.min(100,Math.max(0,elapsed/GAME_RULES.race.pace*100))}
export function wordMatches(typed,target){return typeof typed==='string'&&typed.trim()===target}
export function isPersonalBest(mode,value,previous){return Number.isFinite(value)&&value>=0&&(previous==null||(mode==='race'?value<previous:value>previous))}
