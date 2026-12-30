// The visitors: people who may turn up at the house in any story. A pack adds one with `lovell:VISITORS.lovell` in its
// PEOPLE, and stages them by the same id. Name, face, colour, habit and want are the same in every story; what they know,
// what they hide and whether they are guilty is for each story to decide.
export const VISITORS=Object.freeze({
  dunmore:{name:'Mr Dunmore',role:'The art dealer',colour:'Mustard',habit:'Straightens other people’s picture frames.',want:'To own the thing nobody knows is valuable.'},
  lovell:{name:'Hugh Lovell',role:'The barrister',colour:'Peacock blue',habit:'Plays the piano while he works out who is lying.',want:'To win a case he believes in, not only the ones he is paid for.'},
  carr:{name:'Dr Helen Carr',role:'The physician',colour:'Raspberry',habit:'Watches people’s hands, not their faces.',want:'To be believed the first time.'},
  varenin:{name:'Count Nikolai Varenin',role:'The émigré',colour:'Scarlet',habit:'Tells the story of his escape differently each time.',want:'A country, or a rich enough substitute.'},
  marlowe:{name:'Kitty Marlowe',role:'The columnist',colour:'Tangerine',habit:'Repeats your words slightly wrong, to see if you correct her.',want:'A story with her own name at the top.'},
  pike:{name:'Mrs Pike',role:'The cook',colour:'Sky blue',habit:'Knows who sent their plate back untouched.',want:'To retire to Whitby with her savings intact.'}
});
