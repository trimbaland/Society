// The stories told in this house. A save's mode names the story it belongs to; `slice` is the library excerpt of the first.
import {CONTENT_VERSION,LETTER_QUOTE,PEOPLE,FACTS,PROMISES,NODES,ENDINGS,SCRIPT,CHAPTERS,SLICE_STOP} from './content.js';
import {VALUATION} from './valuation.js';
import {ENTERTAINMENT} from './entertainment.js';
const leadInvitation=(chapter,knows)=>({1:'Learn why you were invited.',
  2:knows('E02_LETTER')?'Find a record that can corroborate the letter.':'Listen and look for the disputed correspondence.',
  3:'Understand the testament and the account.',
  4:'Choose whose confidence you are willing to keep.',
  5:'Make a decision based on what you actually know.'}[chapter]);
export const INVITATION={id:'story',version:CONTENT_VERSION,name:'The Invitation',season:'Summer, 1924',tagline:'An invitation is rarely a kindness.',player:'arthur',start:'arrival',custody:{letter:'tray'},
  about:'A weekend in an English country house. A dying patriarch, an unsettled inheritance, and a guest who has yet to decide where his loyalties lie.',
  letter:{node:'letter_read',quote:LETTER_QUOTE,note:'This copy has no visible signature. It is an allegation, not proof.'},
  resume:'Continue the weekend',PEOPLE,FACTS,PROMISES,NODES,ENDINGS,SCRIPT,CHAPTERS,lead:leadInvitation};
export const STORIES={story:INVITATION,valuation:VALUATION,entertainment:ENTERTAINMENT};
export const PACKS={...STORIES,slice:{...INVITATION,id:'slice',start:'letter_entry',stop:SLICE_STOP}};
// Scene names are unique across stories, so a scene alone is enough to find its story.
export const packWith=node=>Object.values(STORIES).find(p=>Object.hasOwn(p.NODES,node));
