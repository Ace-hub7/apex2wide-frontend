import React from 'react';

const silhouettes = {
  all: 'M9 5h11l-5 8H4zm14 0h11l-5 8H18zM4 16h11l-5 8H0zm14 0h11l-5 8H13z',
  gt3: 'M3 5h28v2H3z M4 4h2v6H4zm24 0h2v6h-2z M2 23l1-8 5-3 4-5h10l4 5 5 3 1 8h-5l-4-4H11l-4 4zm8-11h14l-3-3h-8zm-6 3 2 4 6-2zm26 0-8 2 6 2z',
  porsche_cup: 'M5 5h24v2H5z M5 4h2v5H5zm22 0h2v5h-2z M2 23v-7l3-4 4-2 3-4h10l3 4 4 2 3 4v7zm8-12h14l-3-3h-8zm0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm14 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-11 5h8l-1-2h-6z',
  prototype: 'M15 4h4v2h-4z M2 23v-8l3-4h6l3-5h6l3 5h6l3 4v8h-6l-2-5H10l-2 5zm10-11h10l-2-4h-6zM4 16v5h2v-5zm24 0v5h2v-5z',
  other: 'M2 25 9 4h2L4 25zm9-20 5 1-2 5-5-1zm10 3 5 1-2 5-5-1zm-7 3 5 2-2 5-5-2zm10 3 5-2-2 5-5 2z',
};

const blueAccents = {
  all: 'M23 5h11l-5 8H18zM4 16h11l-5 8H0z',
  gt3: 'M3 23h28v2H3z',
  porsche_cup: 'M12 23h10l-1-2h-8z',
  prototype: 'M10 23h14l-1-2H11z',
  other: 'm7 15 5 1 5 2 5 1 5-2-1 2-5 2-5-1-5-2-5-1z',
};

export function PitWallClassIcon({ category, width = 28, height = 23 }) {
  const key = Object.hasOwn(silhouettes, category) ? category : 'other';
  return <svg viewBox="-1 0 36 29" width={width} height={height} aria-hidden="true" focusable="false">
    <path className="pit-wall-silver" fillRule="evenodd" d={silhouettes[key]}/>
    <path className="pit-wall-blue" d={blueAccents[key]}/>
  </svg>;
}
