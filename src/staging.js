// Pure staging rules, shared by actual 3D presentation and tests.
// Semantic state remains the single source of truth; these do not author story effects.
export const LETTER_POSITION=Object.freeze({x:-.32,y:.852,z:.025});
export function deriveStaging(state){
  const node=state.node,owner=state.custody?.letter;
  const envelope=node==='letter_entry'||((node==='thomas_confides'||node==='thomas_terms')&&owner==='tray');
  return {envelope,openLetter:node==='letter_read',thomas:!['letter_refused','hale_library','library_payoff'].includes(node),canInspect:node==='letter_entry'};
}
// A single hand may select the prop from nearby, or use the ray and menu fallback.
// The tolerance is a box around a 31 × 19 cm sheet with extra tracking margin.
export function isNearLetter(point){
  return Boolean(point&&Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z)&&
    Math.abs(point.x-LETTER_POSITION.x)<=.22&&Math.abs(point.y-LETTER_POSITION.y)<=.115&&Math.abs(point.z-LETTER_POSITION.z)<=.17);
}
