export const catalogCapacity = 100;
export const catalogSources = {track:'tracks',class:'classes',car:'cars'};
export const pollFormats = {
  general:{label:'General Community Poll', questions:['general']},
  track:{label:'Track Vote', questions:['track']},
  class:{label:'Racing Class Vote', questions:['class']},
  car:{label:'Specific Car Vote', questions:['car']},
  'track-class':{label:'Combined Track + Class Vote', questions:['track','class']},
  'track-car':{label:'Combined Track + Car Vote', questions:['track','car']},
};
export const defaultQuestion = {
  track:'Which track should we race next?',
  class:'Which racing class should we use?',
  car:'Which car should we use?',
  general:'',
};
