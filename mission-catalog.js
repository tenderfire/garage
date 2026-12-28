// The menu, cloud sync and portable backups all use the same mission IDs.
export const stories=[
 {id:'camp',label:'Разбить лагерь',gear:'rooftent',fallback:'taiga-4x4',load:()=>import('./mission-camp.js').then(m=>m.createCampMission)},
 {id:'lights',label:'Осветить поляну',gear:'lighttower',fallback:'shaman-8x8',load:()=>import('./mission-lights.js').then(m=>m.createLightsMission)},
 {id:'snow',label:'Расчистить дорогу',gear:'snowblower',fallback:'toros-4x4',load:()=>import('./mission-snow.js').then(m=>m.createSnowMission)},
 {id:'boat',label:'Спустить лодку на воду',gear:'boattow',fallback:'taiga-4x4',load:()=>import('./mission-boat.js').then(m=>m.createBoatMission)},
 {id:'haul',label:'Доставить тыквы',gear:'bogtipper',fallback:'tundra-6x6',load:()=>import('./mission-haul.js').then(m=>m.createHaulMission)},
 {id:'expedition',label:'Подготовить машину к экспедиции',fallback:'luxury-suv',load:()=>import('./mission-expedition.js?v=53-natural').then(m=>m.createExpeditionMission)},
 {id:'repair',label:'Спасти машину в мастерской',fallback:'retro-city-car',load:()=>import('./mission-rescue.js?v=53-natural').then(m=>m.createRescueMission)},
 {id:'quarry',label:'Погрузить и отвезти щебень',fallback:'tipper-dump-truck',load:()=>import('./mission-work.js?v=53-natural').then(m=>m.createWorkMission)},
 {id:'tow',label:'Забрать сломанную машину',fallback:'flatbed-tow-truck',load:()=>import('./mission-work.js?v=53-natural').then(m=>m.createTowMission)}
];

const storyIds=new Set(stories.map(story=>story.id));
export const isStoryId=id=>storyIds.has(id);
