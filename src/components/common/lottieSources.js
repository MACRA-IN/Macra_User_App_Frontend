/**
 * Lazy Lottie sources.
 *
 * The banner animations are large JSON files (about 3 MB together, half of it embedded images).
 * A static require() puts them in the startup bundle: on web they were ~90% of the shared chunk every
 * page downloads before first paint, and on native they were evaluated at app launch. Loading them with
 * import() moves them to an async chunk (web) and defers evaluation until a banner is on screen (native).
 * The poster image is shown until the animation is ready, so the layout does not change.
 */
import { useEffect, useState } from 'react';

const pick = (module) => module?.default ?? module;

export const LOTTIE_SOURCES = {
  yourHealth: () => import('../../../assets/macra-yourhealth-lottie.json').then(pick),
  perfectBowl: () => import('../../../assets/macra-perfectbowl-lottie.json').then(pick),
  eatBetter: () => import('../../../assets/macra-eatbetter-lottie.json').then(pick),
};

const cache = new Map();

/** Resolves an animation given as data or as a loader function. Returns null until it is loaded. */
export function useLottieSource(source) {
  const isLoader = typeof source === 'function';
  const [data, setData] = useState(() => (isLoader ? cache.get(source) ?? null : source ?? null));

  useEffect(() => {
    if (!isLoader) {
      setData(source ?? null);
      return undefined;
    }
    if (cache.has(source)) {
      setData(cache.get(source));
      return undefined;
    }
    let active = true;
    source()
      .then((loaded) => {
        cache.set(source, loaded);
        if (active) setData(loaded);
      })
      .catch(() => {
        if (active) setData(null);
      });
    return () => {
      active = false;
    };
  }, [source, isLoader]);

  return data;
}
