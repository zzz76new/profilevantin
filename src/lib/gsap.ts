'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { Flip } from 'gsap/Flip';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { CustomEase } from 'gsap/CustomEase';

let registered = false;

export function ensureGsapRegistered() {
  if (typeof window === 'undefined' || registered) return gsap;

  gsap.registerPlugin(
    ScrollTrigger,
    SplitText,
    ScrambleTextPlugin,
    DrawSVGPlugin,
    Flip,
    ScrollToPlugin,
    CustomEase
  );

  CustomEase.create('appleOut', '0.22, 1, 0.36, 1');
  CustomEase.create('opticalSnap', '0.16, 1, 0.3, 1');

  gsap.defaults({
    ease: 'appleOut',
    duration: 0.65,
  });

  registered = true;
  return gsap;
}

export {
  gsap,
  ScrollTrigger,
  SplitText,
  ScrambleTextPlugin,
  DrawSVGPlugin,
  Flip,
  ScrollToPlugin,
  CustomEase,
};
