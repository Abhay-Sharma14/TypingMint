export const ENGLISH_TOPICS={everyday:'Everyday Prose',technology:'Technology',business:'Business',literature:'Literature',punctuation:'Punctuation'};
export const ENGLISH_DURATIONS=[0,60,180];
export const paragraphs={
everyday:[
'On a quiet morning, the neighbourhood begins to wake. A shopkeeper opens the front door, a cyclist passes the bakery, and the scent of fresh bread drifts along the pavement. Small routines give each day a familiar rhythm, even when the rest of the world feels uncertain.',
'A visit to the local library can turn an ordinary afternoon into an adventure. Shelves are filled with stories, practical advice, and ideas from distant places. Find a comfortable chair, open a book, and spend a few minutes discovering something you did not know before.',
'A good meal does not need an elaborate recipe. Fresh vegetables, a little patience, and a few simple ingredients can make something wonderful. When friends gather around the table, the conversation often becomes just as memorable as the food itself.',
'The park is especially peaceful after a light shower. Drops of water cling to the leaves, birds return to the branches, and the paths begin to dry. Walking slowly through the garden offers a welcome break from the noise and hurry of the day.'
],
technology:[
'Reliable software begins with a clear understanding of the problem. Developers write small components, test important behaviour, and review their changes before release. A useful application should make complicated tasks feel simple while keeping information safe and accessible.',
'Modern devices exchange information through networks. When a request reaches a service, the service checks the details, performs the necessary work, and returns a response. Clear contracts help independent systems communicate without knowing every detail of one another.',
'A thoughtful digital interface helps people find the information they need. Consistent labels, readable text, and predictable controls reduce confusion. Good accessibility is part of quality, not an optional improvement reserved for a later release.',
'Data backups protect valuable information when hardware fails or mistakes happen. A team should test its recovery process regularly, because a backup is only useful if it can be restored. Careful monitoring also helps identify problems before they affect customers.'
],
business:[
'A productive meeting begins with a clear purpose and a realistic agenda. Participants should share relevant information, ask useful questions, and agree on the next steps. A short written summary helps everyone understand their responsibilities after the discussion ends.',
'Customer feedback gives a business an opportunity to improve. Listen carefully to recurring concerns, identify the underlying causes, and measure the results of each change. A dependable service builds trust through consistent actions rather than ambitious promises.',
'A well planned budget allows a team to balance present expenses with future goals. Review the available resources, prioritise essential work, and keep a record of important decisions. Regular reviews make it easier to adapt when circumstances change.',
'Professional communication is most effective when it is concise and considerate. Use accurate details, explain the purpose of a request, and provide a reasonable deadline. A clear message reduces unnecessary follow-up and helps colleagues make informed decisions.'
],
literature:[
'Beyond the old stone bridge, a narrow path wound through the trees. The evening light rested on the river like a sheet of gold. Mira paused to listen to the water, wondering how a place could feel so familiar and yet hold so many secrets.',
'The little bookshop stood at the end of a winding street, its windows glowing against the rain. Inside, a wooden clock marked the passing hours. Every shelf seemed to whisper a different story, waiting patiently for someone to turn the first page.',
'As the train approached the coast, the hills gave way to open fields and silver stretches of sea. The passengers gathered their belongings, but one young traveller kept watching the horizon. For the first time in months, there was nowhere else to be.',
'Winter arrived quietly that year. Frost covered the rooftops, and the garden lay beneath a thin white blanket. In the kitchen, a kettle began to sing. The warmth of the room made the distant wind seem like part of a gentle and familiar song.'
],
punctuation:[
'Before you leave, check three things: your keys, your notebook, and your phone. Is everything ready? If not, take another minute. "There is no need to rush," Maya said. A careful start often saves time; a hurried one can create avoidable mistakes.',
'The report was due on Friday (not Thursday), so the team had time to review it. Alex asked, "Should we include the latest figures?" Yes, but verify them first! Keep the introduction brief; put the supporting details in the final section.',
'Please bring the following items: a pen, two sheets of paper, and a valid ID. Do not forget your appointment at 9:30 a.m. If the time changes, call the office. A friendly reminder, sent early, can prevent a last-minute misunderstanding.',
'What makes a good question? It is clear, specific, and open to an honest answer. For example: "Which approach works best, and why?" Avoid unnecessary assumptions (even familiar ones); the simplest explanation may be the most useful.'
]};
export function practiceParagraph(topic,index=0){const pool=paragraphs[topic]||paragraphs.everyday;return pool[((index%pool.length)+pool.length)%pool.length]}
export function extendParagraph(topic,target,index,typed,buffer=240){while(target.length-typed<buffer){target+=(target?' ':'')+practiceParagraph(topic,index++);}return {target,index}}
export function correctWords(target,typed){const words=target.matchAll(/\S+/g);let count=0;for(const match of words){const end=match.index+match[0].length;if(end>typed.length)break;if(typed.slice(match.index,end)===match[0]&&(end===target.length||typed.length>end&&/\s/.test(typed[end])))count++;}return count}
export function englishCountdown(seconds){const n=Math.max(0,Math.ceil(seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
